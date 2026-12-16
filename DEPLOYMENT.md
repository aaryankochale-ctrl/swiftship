# SwiftShip Production Deployment Checklist

For complete step-by-step AWS instructions, see [AWS_RDS_EC2_SETUP.md](./AWS_RDS_EC2_SETUP.md).

## Architecture
- **Frontend:** Vite + React SPA on **Vercel** (`https://swiftship-6xuk.vercel.app/`)
- **Backend API:** Django 5 + DRF + Gunicorn + Nginx behind HTTPS on **AWS EC2**
- **Database:** MySQL 8 on **AWS RDS** (`courier_db`)
- **Identity:** Google Identity Services + Simple JWT (rotating HttpOnly refresh cookies + in-memory access tokens)

## Production Security Settings (`backend/swiftship_backend/settings.py`)
When `DJANGO_DEBUG=False`:
- `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')`
- `SESSION_COOKIE_SECURE = True` & `CSRF_COOKIE_SECURE = True`
- `JWT_COOKIE_SECURE = True` & `JWT_COOKIE_SAMESITE = 'None'` (required for cross-origin Vercel -> EC2 cookies over HTTPS)
- `CORS_ALLOW_CREDENTIALS = True` restricted strictly to `CORS_ALLOWED_ORIGINS` (never wildcard `*`)
- `.env` and `backend/.env` are excluded from Git via `.gitignore`

## Verification Before Going Live
1. `python manage.py check --deploy` passes cleanly on EC2 (HTTPS enabled).
2. `python manage.py migrate` applied cleanly on AWS RDS `courier_db`.
3. `GET https://api.yourdomain.com/api/health/` returns `200 OK`.
4. `GET https://api.yourdomain.com/api/health/database/` (with Bearer JWT) returns `{"status": "ok", "database": "connected", "vendor": "mysql"}`.
5. Google OAuth Client in Google Cloud Console lists both `http://localhost:3000` and `https://swiftship-6xuk.vercel.app` under **Authorized JavaScript origins**.
6. Vercel environment variables include `VITE_API_BASE_URL`, `VITE_USE_BACKEND=true`, and `VITE_GOOGLE_CLIENT_ID`.
