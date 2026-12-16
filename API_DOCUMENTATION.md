# SwiftShip Backend API Documentation

Base URL: `/api/` (authentication & health) and `/api/v1/` (14 courier operational tables & dashboard)

Authentication: `Authorization: Bearer <access_token>` (Simple JWT) for all protected routes.
Throttling: `20/min` on auth endpoints, `60/min` anon, `240/min` authenticated users.

---

## 1. Authentication & Health Endpoints (`/api/`)

| Method | Endpoint | Auth Required | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/google/` | Public (`AllowAny`) | Verify Google `id_token` or `access_token`, create/login user in `users`, issue JWT + HttpOnly refresh cookie |
| `POST` | `/api/auth/login/` | Public (`AllowAny`) | Email/password login issuing JWT + HttpOnly refresh cookie |
| `POST` | `/api/auth/register/` | Public (`AllowAny`) | Create verified-structure local account and issue JWT |
| `POST` | `/api/auth/token/refresh/` | Cookie or Body | Rotate refresh token, blacklist old token, return fresh `access` & `refresh` |
| `POST` | `/api/auth/token/verify/` | Public | Validate a JWT access token signature & expiry |
| `POST` | `/api/auth/logout/` | Cookie or Body | Blacklist active refresh token & clear `swiftship_refresh` cookie |
| `GET` / `PATCH` | `/api/auth/me/` | `IsAuthenticated` | Retrieve or update authenticated user's profile (`fullName`, `phone`, `branch`) |
| `GET` | `/api/health/` | Public (`AllowAny`) | Application liveness (`{"status": "ok", "service": "swiftship-api"}`) |
| `GET` | `/api/health/database/` | `IsAuthenticated` | Verify live MySQL RDS connectivity (`SELECT 1`) without exposing credentials |

### Example: `POST /api/auth/google/`
Request:
```json
{
  "access_token": "ya29.a0...",
  "remember_me": true
}
```
Response (`200 OK` or `201 Created`):
```json
{
  "access": "eyJhbGciOi...",
  "refresh": "eyJhbGciOi...",
  "user": {
    "id": 1,
    "email": "operator@swiftship.in",
    "fullName": "Aaryan Kochale",
    "phone": "",
    "role": "Logistics Coordinator",
    "branch": "Mumbai Central Hub (BR-01)",
    "avatarUrl": "https://lh3.googleusercontent.com/...",
    "authProvider": "google",
    "emailVerified": true
  }
}
```

---

## 2. Operational Courier Endpoints (`/api/v1/`)

All `/api/v1/` endpoints require `IsAuthenticated`.
Non-staff users can list/create/update/delete **only their own** operational records (`owner = request.user` or `courier.owner = request.user`), preventing cross-user IDOR access. Master tables (`branches`, `vehicles`, `delivery-staff`) are read-only for regular users and writable by staff; `employees` is strictly staff-only (`IsAdminUserStrict`).

All `ModelViewSet` endpoints support `?search=`, `?ordering=`, and page-based pagination (`PAGE_SIZE=25`).

| Resource | Endpoint Prefix | Related MySQL Table | Permissions |
|---|---|---|---|
| Dashboard Summary | `GET /api/v1/dashboard/summary/` | Aggregate KPIs | `IsAuthenticated` (scoped to user or global for staff) |
| Full State Bootstrap | `GET /api/v1/bootstrap/` | All 14 tables | `IsAuthenticated` (scoped to caller) |
| Advance Tracking | `POST /api/v1/couriers/{courier_id}/track/` | `tracking` | Owner or Staff |
| Customers | `/api/v1/customers/` | `customers` | Owner or Staff |
| Employees | `/api/v1/employees/` | `employees` | Staff Only (`IsAdminUserStrict`) |
| Branches | `/api/v1/branches/` | `branches` | Authenticated Read / Staff Write |
| Couriers | `/api/v1/couriers/` | `couriers` | Owner or Staff |
| Shipments | `/api/v1/shipments/` | `shipments` | Courier Owner or Staff |
| Payments | `/api/v1/payments/` | `payments` | Courier Owner or Staff |
| Vehicles | `/api/v1/vehicles/` | `vehicles` | Authenticated Read / Staff Write |
| Delivery Staff | `/api/v1/delivery-staff/` | `delivery_staff` | Authenticated Read / Staff Write |
| Tracking Milestones | `/api/v1/tracking/` | `tracking` | Courier Owner or Staff |
| Deliveries | `/api/v1/deliveries/` | `deliveries` | Courier Owner or Staff |
| Complaints | `/api/v1/complaints/` | `complaints` | Owner or Staff |
| Feedback | `/api/v1/feedback/` | `feedback` | Owner or Staff |
| Routes | `/api/v1/routes/` | `routes` | Courier Owner or Staff |
| Insurance | `/api/v1/insurance/` | `insurance` | Courier Owner or Staff |
