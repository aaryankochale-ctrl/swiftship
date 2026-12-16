from unittest.mock import patch
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .google_verifier import GoogleVerificationError, VerifiedGoogleProfile
from .models import User


@override_settings(GOOGLE_CLIENT_ID='test-google-client-id.apps.googleusercontent.com')
class AuthenticationFlowTests(APITestCase):
    def _mock_profile(self, **overrides) -> VerifiedGoogleProfile:
        defaults = {
            'sub': 'google-sub-123456',
            'email': 'coordinator@swiftship.in',
            'email_verified': True,
            'name': 'Aaryan Kochale',
            'given_name': 'Aaryan',
            'family_name': 'Kochale',
            'picture': 'https://example.com/avatar.png',
            'locale': 'en',
        }
        defaults.update(overrides)
        return VerifiedGoogleProfile(**defaults)

    def test_health_endpoints_auth_boundary(self):
        health_url = reverse('health')
        db_health_url = reverse('health-database')

        res = self.client.get(health_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['status'], 'ok')

        res_unauth = self.client.get(db_health_url)
        self.assertEqual(res_unauth.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch('accounts.views.verify_google_id_token')
    def test_google_id_token_creates_user_and_issues_jwt_and_cookie(self, mock_verify):
        mock_verify.return_value = self._mock_profile()
        res = self.client.post(
            reverse('auth-google'),
            {'id_token': 'mock-google-id-token', 'remember_me': True},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)
        self.assertEqual(res.data['user']['email'], 'coordinator@swiftship.in')
        self.assertEqual(res.data['user']['authProvider'], 'google')
        self.assertTrue(res.data['user']['emailVerified'])
        self.assertIn('swiftship_refresh', res.cookies)
        self.assertTrue(res.cookies['swiftship_refresh']['httponly'])

        user = User.objects.get(email='coordinator@swiftship.in')
        self.assertEqual(user.google_sub, 'google-sub-123456')

        # Subsequent sign-in with same sub logs into existing user without duplicating
        res_repeat = self.client.post(
            reverse('auth-google'),
            {'id_token': 'mock-google-id-token'},
            format='json',
        )
        self.assertEqual(res_repeat.status_code, status.HTTP_200_OK)
        self.assertEqual(User.objects.filter(google_sub='google-sub-123456').count(), 1)

    @patch('accounts.views.verify_google_access_token')
    def test_google_access_token_flow_succeeds(self, mock_verify_access):
        mock_verify_access.return_value = self._mock_profile(
            sub='google-sub-access-999',
            email='fleet@swiftship.in',
            name='Fleet Lead',
        )
        res = self.client.post(
            reverse('auth-google'),
            {'access_token': 'mock-oauth2-access-token'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['user']['email'], 'fleet@swiftship.in')

    @patch('accounts.views.verify_google_id_token')
    def test_invalid_expired_or_unverified_google_token_rejected(self, mock_verify):
        for reason in (
            'Invalid or expired Google ID token.',
            'Google token audience mismatch.',
            'Google account email is not verified.',
        ):
            mock_verify.side_effect = GoogleVerificationError(reason)
            res = self.client.post(
                reverse('auth-google'),
                {'id_token': 'bad-token'},
                format='json',
            )
            self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
            self.assertEqual(res.data['detail'], reason)

    @patch('accounts.views.verify_google_id_token')
    def test_unverified_local_email_cannot_be_hijacked_by_google(self, mock_verify):
        User.objects.create_user(
            email='victim@swiftship.in',
            password='StrongPassword!123',
            full_name='Victim User',
            auth_provider=User.AUTH_LOCAL,
            email_verified=False,
        )
        mock_verify.return_value = self._mock_profile(
            sub='attacker-sub-1',
            email='victim@swiftship.in',
        )
        res = self.client.post(
            reverse('auth-google'),
            {'id_token': 'mock-token'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_409_CONFLICT)

    @patch('accounts.views.verify_google_id_token')
    def test_different_google_sub_same_email_rejected(self, mock_verify):
        User.objects.create_user(
            email='locked@swiftship.in',
            google_sub='original-sub',
            auth_provider=User.AUTH_GOOGLE,
            email_verified=True,
        )
        mock_verify.return_value = self._mock_profile(
            sub='different-sub',
            email='locked@swiftship.in',
        )
        res = self.client.post(
            reverse('auth-google'),
            {'id_token': 'mock-token'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_409_CONFLICT)

    def test_local_register_login_me_refresh_rotation_and_logout_blacklist(self):
        # Register
        reg_res = self.client.post(
            reverse('auth-register'),
            {
                'fullName': 'Rishit Kotian',
                'email': 'rishit@swiftship.in',
                'phone': '+91 98200 11223',
                'password': 'SwiftShipPassword#2026',
                'confirmPassword': 'SwiftShipPassword#2026',
            },
            format='json',
        )
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)

        # Wrong password rejected
        bad_login = self.client.post(
            reverse('auth-login'),
            {'email': 'rishit@swiftship.in', 'password': 'WrongPassword1'},
            format='json',
        )
        self.assertEqual(bad_login.status_code, status.HTTP_401_UNAUTHORIZED)

        # Valid login
        login_res = self.client.post(
            reverse('auth-login'),
            {'email': 'rishit@swiftship.in', 'password': 'SwiftShipPassword#2026'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access = login_res.data['access']
        refresh_1 = login_res.data['refresh']

        # Unauthenticated /me rejected
        self.assertEqual(self.client.get(reverse('auth-me')).status_code, status.HTTP_401_UNAUTHORIZED)

        # Authenticated /me & /health/database
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        me_res = self.client.get(reverse('auth-me'))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['email'], 'rishit@swiftship.in')

        db_res = self.client.get(reverse('health-database'))
        self.assertEqual(db_res.status_code, status.HTTP_200_OK)
        self.assertEqual(db_res.data['database'], 'connected')

        # Token refresh rotates refresh token
        refresh_res = self.client.post(
            reverse('token-refresh'),
            {'refresh': refresh_1},
            format='json',
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        refresh_2 = refresh_res.data['refresh']
        self.assertNotEqual(refresh_1, refresh_2)

        # Reusing old blacklisted refresh token fails
        reuse_res = self.client.post(
            reverse('token-refresh'),
            {'refresh': refresh_1},
            format='json',
        )
        self.assertEqual(reuse_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Logout blacklists active refresh token
        logout_res = self.client.post(
            reverse('auth-logout'),
            {'refresh': refresh_2},
            format='json',
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        after_logout_refresh = self.client.post(
            reverse('token-refresh'),
            {'refresh': refresh_2},
            format='json',
        )
        self.assertEqual(after_logout_refresh.status_code, status.HTTP_401_UNAUTHORIZED)
