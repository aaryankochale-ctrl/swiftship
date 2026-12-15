# AUTH.md — Google Authentication & Environment Setup Guide

> **Implementation Status Notice:** This guide documents the **Google Identity Services (ID Token) + Django REST Framework + Simple JWT + MySQL** authentication architecture designed for SwiftShip. In the current repository state, the React/Vite frontend runs on `http://localhost:3000` (deployed at `https://swiftship-6xuk.vercel.app`), while the Django backend, `AUTHENTICATION_SETUP.md`, and backend `.env` variables are pending backend/schema setup. Do not expect Google Login to work until the Django backend and frontend Google Sign-In button are wired and your credentials are added to `.env`.

---

## How the Authentication Flow Works

SwiftShip uses the **Google Identity Services (GIS) ID Token** flow (no server-side OAuth redirect callback URL is needed for the browser popup/One Tap flow):

1. The user clicks the **Sign in with Google** button on the SwiftShip frontend.
2. Google prompts the user and returns a signed **Google ID Token (JWT)** directly to the browser.
3. The frontend sends that ID token via `POST /api/auth/google/` to the Django REST Framework backend.
4. Django verifies the token signature, issuer, audience (`GOOGLE_CLIENT_ID`), expiration, and `email_verified` status using Google's official Python verification library (`google-auth`), then looks up or creates the user in MySQL using Google's stable `sub` ID.
5. Django issues application **JWT Access & Refresh tokens** (Simple JWT), which the frontend uses as `Authorization: Bearer <ACCESS_TOKEN>` for protected API requests.

---

## A. Google Cloud Console Setup

Follow these steps from scratch to obtain your Google OAuth Client ID:

1. **Open Google Cloud Console:**
   Go to [https://console.cloud.google.com/](https://console.cloud.google.com/).
2. **Sign In:**
   Sign in with the Google account that will own the OAuth configuration.
3. **Create or Select a Project:**
   - Click the project dropdown at the top-left (next to the Google Cloud logo).
   - Click **New Project**, enter a name such as `SwiftShip Courier System`, and click **Create**.
   - Make sure the new project is selected in the top dropdown.
4. **Open Google Auth Platform:**
   - In the left navigation menu (or top search bar), search for **Google Auth Platform** (or **APIs & Services → OAuth consent screen**).
   - Click **Get Started** if you have not configured auth for this project yet.
   - Official docs: [Google Auth Platform Overview](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).
5. **Configure the OAuth Consent Screen & Branding:**
   - **App name:** `SwiftShip`
   - **User support email:** Select your email address.
   - **App logo / Domain (optional for testing):** Add your deployed domain (`swiftship-6xuk.vercel.app`) when publishing.
   - **Developer contact information:** Enter your email address.
   - Click **Save and Continue** (or **Next**).
6. **Configure Audience & Authorized Test Users:**
   - Choose **External** (unless you only want users inside a single Google Workspace organization).
   - While the app status is **Testing**, only listed test users can sign in.
   - Under **Audience → Test users**, click **+ Add Users** and add every Gmail address you will use to test Google Login on localhost and staging.
   - *(When ready for any Google user to log in, click **Publish App** under Audience.)*
7. **Navigate to Clients:**
   - In the Google Auth Platform sidebar, click **Clients** (under **APIs & Services → Credentials** in older views).
8. **Create an OAuth 2.0 Client ID:**
   - Click **+ Create Client** (or **+ Create Credentials → OAuth client ID**).
9. **Select Application Type:**
   - Set **Application type** to **Web application**.
   - Give it a recognizable name, such as `SwiftShip Web Frontend`.
10. **Configure Authorized JavaScript Origins:**
    Add every frontend URL where the Google Sign-In button will load (no trailing slash `/`):
    - Local SwiftShip Vite dev server: `http://localhost:3000`
    - Alternate Vite default port (if used): `http://localhost:5173`
    - Localhost IP alias (important on Windows): `http://127.0.0.1:3000`
    - Production frontend: `https://swiftship-6xuk.vercel.app` *(replace if using a custom domain)*
11. **Authorized Redirect URIs (If Needed):**
    - Because SwiftShip's planned flow uses the **Google Identity Services ID-token popup/callback in JavaScript** and posts the token to `POST /api/auth/google/`, **redirect URIs are not used by the GIS ID-token flow**.
    - Leave **Authorized redirect URIs** empty unless you explicitly switch to a server-side Authorization Code redirect flow.
12. **Save the Configuration:**
    - Click **Create** / **Save**.
    - Copy the generated **Client ID** (looks like `1234567890-abcdefg.apps.googleusercontent.com`).
    - *(Google also displays a Client Secret—only copy it if you later enable a server-side authorization-code flow.)*

---

## B. Credentials Required

| Credential | Purpose | Where to Obtain | Required? |
| :--- | :--- | :--- | :--- |
| `GOOGLE_CLIENT_ID` | Identifies your SwiftShip app to Google and validates the `aud` claim on ID tokens | Google Cloud Console → Google Auth Platform → Clients | **Mandatory** (for Google Login) |
| `GOOGLE_CLIENT_SECRET` | Server-side OAuth secret; **not required** for GIS ID-token verification (`POST /api/auth/google/`), required only if switching to an auth-code redirect flow | Google Cloud Console → Google Auth Platform → Clients | **Optional** (flow-dependent) |
| `DJANGO_SECRET_KEY` | Cryptographic signing key for Django sessions, CSRF, and tokens | Generate securely locally via Python (`secrets.token_urlsafe(50)`) | **Mandatory** |
| `DB_NAME` | MySQL database name (e.g., `courier_db` or your cloud schema name) | Local MySQL server or cloud MySQL provider | **Mandatory** |
| `DB_USER` | MySQL username with access to `DB_NAME` | Local MySQL or cloud MySQL provider | **Mandatory** |
| `DB_PASSWORD` | Password for `DB_USER` | Local MySQL or cloud MySQL provider | **Mandatory** |
| `DB_HOST` | MySQL server hostname (`localhost` locally, or remote host) | Local MySQL or cloud MySQL provider | **Mandatory** |
| `DB_PORT` | MySQL TCP port (typically `3306`) | Local MySQL or cloud MySQL provider | **Mandatory** |

### Generating `DJANGO_SECRET_KEY` Safely
Run this command in your terminal (do **not** reuse example keys in production):

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

---

## C. Google OAuth Configuration Details

### 1. Authorized JavaScript Origins vs. Authorized Redirect URIs
- **Authorized JavaScript Origins:** The scheme + host + port of your **frontend web app** that renders the Google Sign-In button (e.g., `http://localhost:3000` or `https://swiftship-6xuk.vercel.app`). Never include paths (`/login`) or trailing slashes (`/`).
- **Authorized Redirect URIs:** Full backend or frontend URLs where Google sends an authorization `?code=...` in a traditional redirect flow. SwiftShip's planned GIS flow uses an in-page ID token (`POST /api/auth/google/`), so redirect URIs are not used by the code.

### 2. Localhost vs. Production Examples
> **Important:** The URLs below are examples and must match your actual running URLs.

| Environment | Frontend Origin (Add to Google Origins & `CORS_ALLOWED_ORIGINS`) | Backend API Base URL |
| :--- | :--- | :--- |
| **Development (SwiftShip default)** | `http://localhost:3000` | `http://localhost:8000` |
| **Development (Standard Vite alt)** | `http://localhost:5173` | `http://localhost:8000` |
| **Production (Example / Vercel)** | `https://your-domain.com` *(e.g., `https://swiftship-6xuk.vercel.app`)* | `https://api.your-domain.com` |

- **Frontend Origin vs. Backend API URL:** Your **Frontend Origin** is what you register under Google's **Authorized JavaScript origins** and Django's `CORS_ALLOWED_ORIGINS`. Your **Backend URL** (`http://localhost:8000` or `https://api.your-domain.com`) is where the frontend sends `POST /api/auth/google/` with the Google ID token.
- **Separate Credentials Recommended:** Use separate Google OAuth Clients (or separate `.env` files) for development and production so test settings never leak into production.

### 3. Fixing `origin_mismatch` and `redirect_uri_mismatch`
- **`origin_mismatch`:** The browser URL in your address bar does not match any entry in **Authorized JavaScript origins**. Check `http` vs `https`, `localhost` vs `127.0.0.1`, port (`3000` vs `5173`), and remove any trailing `/`. Changes in Google Cloud Console can take **5 minutes** to propagate.
- **`redirect_uri_mismatch`:** Only occurs if a redirect-based OAuth flow is triggered with a callback URL not listed in **Authorized redirect URIs**. Ensure you are using the GIS ID-token button flow (or register the exact callback URL if using auth-code redirects).

---

## D. Configure the `.env` File

### Where `.env` Lives
- **Backend `.env`:** Place in your Django backend root directory (alongside `manage.py`), **never** commit it to Git.
- **Frontend `.env` (for Vite):** Place in the project root (`c:\projects\swiftship-–-courier-management-system\.env`) using only public variables prefixed with `VITE_` (such as `VITE_GOOGLE_CLIENT_ID` and `VITE_API_BASE_URL`). Never put `DJANGO_SECRET_KEY`, `DB_PASSWORD`, or `GOOGLE_CLIENT_SECRET` in any `VITE_*` variable—Vite bundles `VITE_*` variables into public browser JavaScript.

> Note: Check [.gitignore](.gitignore) — `.env*` is already ignored while `!.env.example` remains tracked as a safe placeholder template.

### Example Backend `.env` Template
Copy [.env.example](.env.example) (once backend variables are added) to `.env` and replace every `CHANGE_ME` placeholder:

```dotenv
# Django
DJANGO_SECRET_KEY=CHANGE_ME
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1

# MySQL
DB_ENGINE=django.db.backends.mysql
DB_NAME=CHANGE_ME
DB_USER=CHANGE_ME
DB_PASSWORD=CHANGE_ME
DB_HOST=localhost
DB_PORT=3306

# Google OAuth
GOOGLE_CLIENT_ID=CHANGE_ME
GOOGLE_CLIENT_SECRET=CHANGE_ME_IF_REQUIRED_BY_FLOW

# JWT
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7

# CORS
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173

# Frontend
FRONTEND_URL=http://localhost:3000
```

### Example Frontend `.env` Variables (Public Only)
```dotenv
VITE_GOOGLE_CLIENT_ID=CHANGE_ME
VITE_API_BASE_URL=http://localhost:8000
```

### Formatting & Safety Rules
- **No spaces around `=`:** Write `DB_HOST=localhost`, not `DB_HOST = localhost`.
- **Avoid stray quotes:** Only wrap values in quotes if they contain spaces or `#` characters; never leave placeholder words like `CHANGE_ME` in production.
- **Keep `.env` out of GitHub:** Run `git status` before committing and confirm `.env` never appears as an untracked or modified file.
- **Separate Dev & Prod:** Use `DJANGO_DEBUG=False`, your production domain in `DJANGO_ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS`, and HTTPS URLs in production.
- **Restart After Edits:** Always stop and restart the Django server (`python manage.py runserver`) and Vite dev server (`npm run dev`) after modifying `.env` so new variables are loaded.

---

## E. Google Login Activation Checklist

- [ ] Google Cloud project created.
- [ ] Google Auth Platform configured.
- [ ] OAuth consent screen configured.
- [ ] Test users added if required (while app is in Testing mode).
- [ ] OAuth Client ID generated (Application type: **Web application**).
- [ ] Authorized JavaScript origins configured (`http://localhost:3000`, `https://swiftship-6xuk.vercel.app`, etc.).
- [ ] Redirect URIs configured if required by your chosen flow.
- [ ] `GOOGLE_CLIENT_ID` added to `.env` (and `VITE_GOOGLE_CLIENT_ID` to frontend `.env`).
- [ ] `GOOGLE_CLIENT_SECRET` added if required.
- [ ] MySQL credentials configured (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`).
- [ ] Django database connectivity verified (`GET /api/health/database/`).
- [ ] Google Login tested on localhost (`http://localhost:3000`).
- [ ] Google Login tested on production domain (`https://swiftship-6xuk.vercel.app`).
- [ ] Application JWT authentication verified (`POST /api/auth/google/`, `GET /api/auth/me/`, `POST /api/auth/token/refresh/`, `POST /api/auth/logout/`).

---

## F. Troubleshooting

| Issue / Error | Likely Cause | Fix |
| :--- | :--- | :--- |
| **Error 400: `redirect_uri_mismatch`** | Redirect URI sent to Google does not match Google Cloud Console | Verify exact scheme, host, port, and trailing slash; for GIS ID-token flow, ensure you are using the ID-token button rather than a redirect callback |
| **Error 400: `origin_mismatch`** | Frontend URL (e.g. `http://localhost:3000`) is missing from **Authorized JavaScript origins** | Add exact frontend origin without a trailing slash; wait ~5 minutes and hard-refresh |
| **Error 403: `access_denied`** | User cancelled consent, or app is in Testing mode and user is not listed | Add the user's Gmail under **Google Auth Platform → Audience → Test users** or publish the app |
| **Invalid Google Client ID** | Typo in `GOOGLE_CLIENT_ID` or mismatch between frontend and backend Client IDs | Ensure `VITE_GOOGLE_CLIENT_ID` (frontend) and `GOOGLE_CLIENT_ID` (backend) are the exact same `.apps.googleusercontent.com` ID |
| **OAuth consent screen not configured** | Client created before completing OAuth consent screen branding/audience | Complete **Google Auth Platform → Branding & Audience** in Google Cloud Console |
| **App in testing mode** | App not published to Production yet | Either add testers under **Test users** or submit/publish under **Audience** |
| **Invalid or expired Google ID token** | Token expired (>1 hour), wrong audience, unverified email, or system clock skew | Request a fresh token on sign-in, verify `GOOGLE_CLIENT_ID`, ensure the Google account email is verified, and check server NTP clock sync |
| **CORS errors in browser console** | `CORS_ALLOWED_ORIGINS` missing your frontend URL or missing `CORS_ALLOW_CREDENTIALS = True` (if using cookies) | Add `http://localhost:3000` (and production URL) to `CORS_ALLOWED_ORIGINS` in `.env` and restart Django |
| **Django database connection errors** | MySQL service stopped, wrong `DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`, or database `DB_NAME` not created | Start MySQL, create the database (`CREATE DATABASE ...`), verify user grants, and test via `python manage.py check --database default` |
| **JWT authentication failures (`401`)** | Missing `Authorization: Bearer <token>` header, expired access token, or blacklisted refresh token | Refresh via `POST /api/auth/token/refresh/`, re-authenticate if refresh token expired or was invalidated on logout |

### Useful Official Documentation
- [Google Identity Services (Web) Overview](https://developers.google.com/identity/gsi/web/guides/overview)
- [Verify Google ID Tokens on the Server](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
- [Django Database Settings (MySQL)](https://docs.djangoproject.com/en/stable/ref/databases/#mysql-notes)
- [Django REST Framework Authentication](https://www.django-rest-framework.org/api-guide/authentication/)

---

## G. Credentials I Need to Configure Manually

Before activating live Google Login and MySQL persistence, configure these values in your `.env` file(s):

1. **`GOOGLE_CLIENT_ID`** *(and `VITE_GOOGLE_CLIENT_ID` on frontend)*
   - **Where to obtain:** Google Cloud Console → Google Auth Platform → Clients → Web application Client ID
   - **Mandatory:** Yes (required for Google Sign-In and server-side token verification)
2. **`GOOGLE_CLIENT_SECRET`**
   - **Where to obtain:** Google Cloud Console → Google Auth Platform → Clients → Web application Client Secret
   - **Mandatory:** Optional (only required if you adopt a server-side authorization-code flow; not needed for GIS ID-token verification)
3. **`DJANGO_SECRET_KEY`**
   - **Where to obtain:** Generate locally with `python -c "import secrets; print(secrets.token_urlsafe(50))"`
   - **Mandatory:** Yes
4. **`DB_NAME`**
   - **Where to obtain:** Your local MySQL instance or cloud MySQL dashboard
   - **Mandatory:** Yes
5. **`DB_USER`**
   - **Where to obtain:** Your local MySQL instance or cloud MySQL dashboard
   - **Mandatory:** Yes
6. **`DB_PASSWORD`**
   - **Where to obtain:** Your local MySQL instance or cloud MySQL dashboard
   - **Mandatory:** Yes
7. **`DB_HOST`**
   - **Where to obtain:** `localhost` for local MySQL, or endpoint hostname from your cloud MySQL provider
   - **Mandatory:** Yes
8. **`DB_PORT`**
   - **Where to obtain:** `3306` (default MySQL port) or custom port from your database provider
   - **Mandatory:** Yes
