from django.conf import settings
from django.contrib.auth import authenticate
from django.db import connections, OperationalError
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .google_verifier import (
    GoogleVerificationError,
    verify_google_access_token,
    verify_google_id_token,
)
from .models import User
from .serializers import (
    GoogleAuthSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserProfileSerializer,
)


def _set_refresh_cookie(response: Response, refresh_token: str, remember_me: bool = True) -> None:
    max_age = int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds()) if remember_me else None
    response.set_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=True,
        secure=settings.JWT_COOKIE_SECURE,
        samesite=settings.JWT_COOKIE_SAMESITE,
        path='/api/auth/',
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        path='/api/auth/',
        samesite=settings.JWT_COOKIE_SAMESITE,
    )


def _issue_jwt_response(user: User, remember_me: bool = True, http_status: int = status.HTTP_200_OK) -> Response:
    refresh = RefreshToken.for_user(user)
    access_token = str(refresh.access_token)
    refresh_token = str(refresh)
    response = Response(
        {
            'access': access_token,
            'refresh': refresh_token,
            'user': UserProfileSerializer(user).data,
        },
        status=http_status,
    )
    _set_refresh_cookie(response, refresh_token, remember_me=remember_me)
    return response


class GoogleAuthView(APIView):
    """Verify Google ID token or OAuth2 access token and issue SwiftShip JWTs."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        id_token = serializer.validated_data.get('id_token')
        access_token = serializer.validated_data.get('access_token')
        remember_me = serializer.validated_data.get('remember_me', True)

        try:
            if id_token:
                profile = verify_google_id_token(id_token, settings.GOOGLE_CLIENT_ID)
            else:
                profile = verify_google_access_token(access_token, settings.GOOGLE_CLIENT_ID)
        except GoogleVerificationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_401_UNAUTHORIZED)

        display_name = (
            profile.name
            or f'{profile.given_name} {profile.family_name}'.strip()
            or profile.email.split('@')[0]
        )

        # 1. Lookup by stable Google `sub` identifier first
        user = User.objects.filter(google_sub=profile.sub).first()
        created = False

        if user is not None:
            changed_fields = []
            if profile.picture and user.avatar_url != profile.picture:
                user.avatar_url = profile.picture
                changed_fields.append('avatar_url')
            if display_name and not user.full_name:
                user.full_name = display_name
                changed_fields.append('full_name')
            if not user.email_verified:
                user.email_verified = True
                changed_fields.append('email_verified')
            if changed_fields:
                user.save(update_fields=changed_fields)
        else:
            # 2. Check existing account by verified email safely (prevent hijacking/conflicts)
            existing_by_email = User.objects.filter(email=profile.email).first()
            if existing_by_email is not None:
                if existing_by_email.google_sub and existing_by_email.google_sub != profile.sub:
                    return Response(
                        {'detail': 'This email is already linked to a different Google account.'},
                        status=status.HTTP_409_CONFLICT,
                    )
                if not existing_by_email.email_verified and existing_by_email.auth_provider == User.AUTH_LOCAL:
                    return Response(
                        {
                            'detail': (
                                'An unverified local account already exists for this email. '
                                'Sign in with your password or verify that account first.'
                            )
                        },
                        status=status.HTTP_409_CONFLICT,
                    )
                existing_by_email.google_sub = profile.sub
                existing_by_email.email_verified = True
                if profile.picture and not existing_by_email.avatar_url:
                    existing_by_email.avatar_url = profile.picture
                if display_name and not existing_by_email.full_name:
                    existing_by_email.full_name = display_name
                existing_by_email.save()
                user = existing_by_email
            else:
                user = User.objects.create_user(
                    email=profile.email,
                    password=None,
                    google_sub=profile.sub,
                    full_name=display_name,
                    avatar_url=profile.picture,
                    auth_provider=User.AUTH_GOOGLE,
                    email_verified=True,
                    role='Logistics Coordinator',
                )
                created = True

        if not user.is_active:
            return Response(
                {'detail': 'This user account is disabled.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        return _issue_jwt_response(
            user,
            remember_me=remember_me,
            http_status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class LoginView(APIView):
    """Email/password authentication issuing JWT tokens."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']
        remember_me = serializer.validated_data.get('rememberMe', True)

        user = authenticate(request, username=email, password=password)
        if user is None:
            return Response(
                {'detail': 'Invalid email or password.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if not user.is_active:
            return Response(
                {'detail': 'This user account is disabled.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        return _issue_jwt_response(user, remember_me=remember_me)


class RegisterView(APIView):
    """Create a local user account and issue JWT tokens."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return _issue_jwt_response(user, remember_me=True, http_status=status.HTTP_201_CREATED)


class CookieTokenRefreshView(APIView):
    """Refresh access token using HttpOnly refresh cookie or request body and rotate token."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    def post(self, request):
        raw_refresh = request.data.get('refresh') or request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            return Response(
                {'detail': 'Refresh token is missing.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            old_token = RefreshToken(raw_refresh)
            user_id = old_token.get('user_id')
            user = User.objects.filter(id=user_id, is_active=True).first()
            if user is None:
                return Response({'detail': 'User account not found.'}, status=status.HTTP_401_UNAUTHORIZED)

            # Blacklist old refresh token before rotating
            old_token.blacklist()
            new_refresh = RefreshToken.for_user(user)
            response = Response(
                {
                    'access': str(new_refresh.access_token),
                    'refresh': str(new_refresh),
                },
                status=status.HTTP_200_OK,
            )
            _set_refresh_cookie(response, str(new_refresh), remember_me=True)
            return response
        except TokenError:
            response = Response(
                {'detail': 'Refresh token is invalid or expired.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _clear_refresh_cookie(response)
            return response


class LogoutView(APIView):
    """Blacklist the active refresh token and clear the HttpOnly cookie."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        raw_refresh = request.data.get('refresh') or request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except TokenError:
                pass
        response = Response({'detail': 'Signed out successfully.'}, status=status.HTTP_200_OK)
        _clear_refresh_cookie(response)
        return response


class MeView(APIView):
    """Get or update the authenticated user's profile."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserProfileSerializer(request.user).data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserProfileSerializer(request.user).data, status=status.HTTP_200_OK)


class HealthCheckView(APIView):
    """Public application liveness endpoint."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({'status': 'ok', 'service': 'swiftship-api'}, status=status.HTTP_200_OK)


class DatabaseHealthCheckView(APIView):
    """Protected database connectivity verification without leaking credentials."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            conn = connections['default']
            with conn.cursor() as cursor:
                cursor.execute('SELECT 1')
                cursor.fetchone()
            return Response(
                {'status': 'ok', 'database': 'connected', 'vendor': conn.vendor},
                status=status.HTTP_200_OK,
            )
        except OperationalError:
            return Response(
                {'status': 'error', 'database': 'unavailable'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
