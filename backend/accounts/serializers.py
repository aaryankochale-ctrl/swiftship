from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import User


class UserProfileSerializer(serializers.ModelSerializer):
    """Public/authenticated user representation matching SwiftShip frontend expectations."""

    name = serializers.CharField(source='full_name')
    avatarUrl = serializers.URLField(source='avatar_url')
    authProvider = serializers.CharField(source='auth_provider', read_only=True)
    emailVerified = serializers.BooleanField(source='email_verified', read_only=True)
    googleSub = serializers.CharField(source='google_sub', read_only=True)
    isStaff = serializers.BooleanField(source='is_staff', read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'name',
            'phone',
            'role',
            'branch',
            'avatarUrl',
            'authProvider',
            'emailVerified',
            'googleSub',
            'isStaff',
        ]
        read_only_fields = ['id', 'email', 'role', 'authProvider', 'emailVerified', 'googleSub', 'isStaff']


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Restrict profile updates to safe fields (prevents mass assignment of role/staff/email)."""

    name = serializers.CharField(source='full_name', required=False, max_length=120)

    class Meta:
        model = User
        fields = ['name', 'phone', 'branch']


class RegisterSerializer(serializers.Serializer):
    fullName = serializers.CharField(min_length=2, max_length=120)
    email = serializers.EmailField()
    phone = serializers.CharField(required=False, allow_blank=True, max_length=20)
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('An account with this email is already registered.')
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data: dict) -> User:
        return User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data['fullName'].strip(),
            phone=validated_data.get('phone', '').strip(),
            role='Logistics Coordinator',
            auth_provider=User.AUTH_LOCAL,
            email_verified=False,
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    rememberMe = serializers.BooleanField(required=False, default=True)


class GoogleAuthSerializer(serializers.Serializer):
    id_token = serializers.CharField(required=False, allow_blank=False)
    access_token = serializers.CharField(required=False, allow_blank=False)
    remember_me = serializers.BooleanField(required=False, default=True)

    def validate(self, attrs: dict) -> dict:
        if not attrs.get('id_token') and not attrs.get('access_token'):
            raise serializers.ValidationError(
                'Provide either id_token or access_token from Google Sign-In.'
            )
        return attrs
