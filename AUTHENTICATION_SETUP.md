# SwiftShip Authentication Setup (Google OAuth 2.0 + Simple JWT)

See also [AUTH.md](./AUTH.md) for beginner-friendly Google Cloud Console screenshots & instructions.

## 1. Authentication Flow Implemented

SwiftShip uses **Google Identity Services (OAuth 2.0 Popup)** on the React frontend paired with **server-side verification + Simple JWT** on the Django REST backend:

1. User clicks **Continue with Google** (`src/components/auth/GoogleSignInButton.tsx`).
2. Google opens the account chooser (`oauth2.initTokenClient`, `prompt: 'select_account'`) and returns an OAuth `access_token` (or ID token when supported).
3. When `VITE_USE_BACKEND=true` (or a remote EC2 `VITE_API_BASE_URL` is configured), the frontend sends `{ access_token, remember_me }` to `POST /api/auth/google/`.
4. Django (`backend/accounts/google_verifier.py`) verifies the token directly with Google (`id_token.verify_oauth2_token` or Google's `tokeninfo` + `userinfo` endpoints), validates `aud`/`iss`/expiry/`email_verified`, and keys the MySQL `users` row by Google's immutable `sub`.
   - Unverified local accounts with the same email return `409 Conflict` rather than being silently overwritten.
   - Emails linked to a different `google_sub` return `409 Conflict`.
5. Django issues:
   - Short-lived JWT **Access Token** (`Authorization: Bearer <token>`, stored strictly in JS memory, never in `localStorage`).
   - Long-lived **Refresh Token** stored in an `HttpOnly`, `SameSite` cookie (`swiftship_refresh`, `path=/api/auth/`).
6. Refreshing (`POST /api/auth/token/refresh/`) rotates the refresh token and blacklists the old token. Signing out (`POST /api/auth/logout/`) blacklists the refresh token and clears the cookie.

## 2. Environment Variables Required

### Root `.env` (Frontend / Vite)
```dotenv
VITE_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID.apps.googleusercontent.com
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_BACKEND=true
```

### `backend/.env` (Django + MySQL)
Copy `backend/.env.example` to `backend/.env`:
```dotenv
DJANGO_SECRET_KEY=CHANGE_ME
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1

DB_ENGINE=django.db.backends.mysql
DB_NAME=courier_db
DB_USER=admin
DB_PASSWORD=CHANGE_ME
DB_HOST=localhost
DB_PORT=3306

GOOGLE_CLIENT_ID=YOUR_CLIENT_ID.apps.googleusercontent.com
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,https://swiftship-6xuk.vercel.app
```

## 3. Google Cloud Console Origins

In **Google Auth Platform -> Clients -> Authorized JavaScript origins**, register every origin serving the frontend:
- Local Vite dev: `http://localhost:3000` (and `http://localhost:5173` if used)
- Production Vercel: `https://swiftship-6xuk.vercel.app`

*(No server-side OAuth redirect URI is required for the popup Token Client flow unless you later add a redirect-based flow.)*
