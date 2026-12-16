"""Server-side Google OAuth 2.0 token verification helpers."""
from dataclasses import dataclass
import requests
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token


class GoogleVerificationError(Exception):
    """Raised when a Google ID token or access token fails validation."""


@dataclass(frozen=True)
class VerifiedGoogleProfile:
    sub: str
    email: str
    email_verified: bool
    name: str
    given_name: str
    family_name: str
    picture: str
    locale: str


def verify_google_id_token(token: str, expected_client_id: str) -> VerifiedGoogleProfile:
    """Verify a Google ID token using google-auth (signature, iss, aud, exp, email_verified)."""
    if not expected_client_id:
        raise GoogleVerificationError('Server GOOGLE_CLIENT_ID is not configured.')

    try:
        payload = google_id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            expected_client_id,
        )
    except Exception as exc:
        raise GoogleVerificationError('Invalid or expired Google ID token.') from exc

    issuer = payload.get('iss', '')
    if issuer not in ('accounts.google.com', 'https://accounts.google.com'):
        raise GoogleVerificationError('Untrusted Google token issuer.')

    if payload.get('aud') != expected_client_id:
        raise GoogleVerificationError('Google token audience mismatch.')

    sub = str(payload.get('sub') or '').strip()
    email = str(payload.get('email') or '').strip().lower()
    email_verified = bool(payload.get('email_verified'))

    if not sub or not email:
        raise GoogleVerificationError('Google token missing required identity claims.')
    if not email_verified:
        raise GoogleVerificationError('Google account email is not verified.')

    return VerifiedGoogleProfile(
        sub=sub,
        email=email,
        email_verified=email_verified,
        name=str(payload.get('name') or '').strip(),
        given_name=str(payload.get('given_name') or '').strip(),
        family_name=str(payload.get('family_name') or '').strip(),
        picture=str(payload.get('picture') or '').strip(),
        locale=str(payload.get('locale') or '').strip(),
    )


def verify_google_access_token(access_token: str, expected_client_id: str) -> VerifiedGoogleProfile:
    """Verify a Google OAuth2 access token via tokeninfo + userinfo endpoints."""
    if not expected_client_id:
        raise GoogleVerificationError('Server GOOGLE_CLIENT_ID is not configured.')

    try:
        info_resp = requests.get(
            'https://www.googleapis.com/oauth2/v3/tokeninfo',
            params={'access_token': access_token},
            timeout=6,
        )
    except requests.RequestException as exc:
        raise GoogleVerificationError('Unable to reach Google token verification service.') from exc

    if info_resp.status_code != 200:
        raise GoogleVerificationError('Invalid or expired Google access token.')

    token_info = info_resp.json()
    if token_info.get('aud') != expected_client_id and token_info.get('azp') != expected_client_id:
        raise GoogleVerificationError('Google access token was not issued for this application.')

    try:
        expires_in = int(token_info.get('expires_in', 0))
    except (TypeError, ValueError):
        expires_in = 0
    if expires_in <= 0:
        raise GoogleVerificationError('Google access token has expired.')

    try:
        user_resp = requests.get(
            'https://www.googleapis.com/oauth2/v3/userinfo',
            headers={'Authorization': f'Bearer {access_token}'},
            timeout=6,
        )
    except requests.RequestException as exc:
        raise GoogleVerificationError('Unable to fetch verified Google user profile.') from exc

    if user_resp.status_code != 200:
        raise GoogleVerificationError('Could not retrieve Google user profile.')

    profile = user_resp.json()
    sub = str(profile.get('sub') or '').strip()
    email = str(profile.get('email') or '').strip().lower()
    email_verified = bool(profile.get('email_verified'))

    if not sub or not email:
        raise GoogleVerificationError('Google profile missing required identity fields.')
    if not email_verified:
        raise GoogleVerificationError('Google account email is not verified.')

    return VerifiedGoogleProfile(
        sub=sub,
        email=email,
        email_verified=email_verified,
        name=str(profile.get('name') or '').strip(),
        given_name=str(profile.get('given_name') or '').strip(),
        family_name=str(profile.get('family_name') or '').strip(),
        picture=str(profile.get('picture') or '').strip(),
        locale=str(profile.get('locale') or '').strip(),
    )
