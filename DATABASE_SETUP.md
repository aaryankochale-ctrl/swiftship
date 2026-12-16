# SwiftShip MySQL Database Setup & Schema Mapping

## 1. Overview

SwiftShip uses **MySQL** (`courier_db`) via Django's official `django.db.backends.mysql` engine with `PyMySQL` and `cryptography`.
- `backend/schema_mysql.sql` holds the standalone SQL DDL matching every Django model column, primary key, unique constraint, foreign key, and default value.
- All Django models explicitly set `db_table` and `db_column` names to match `courier_db`.

## 2. Database Tables

| Django Model | MySQL Table | Primary Key | Key Constraints & Relationships |
|---|---|---|---|
| `accounts.User` | `users` | `id` | `email` (`UNIQUE`), `google_sub` (`UNIQUE`, nullable) |
| `courier_api.Customer` | `customers` | `customer_id` | `email` (`UNIQUE`), FK `owner_id` -> `users.id` |
| `courier_api.Employee` | `employees` | `employee_id` | `employee_name` (`UNIQUE` — enforces `unique_employee_name`) |
| `courier_api.Branch` | `branches` | `branch_id` | Hub city, state, pincode |
| `courier_api.Courier` | `couriers` | `courier_id` | FKs `sender_id`, `receiver_id` -> `customers.customer_id`, `weight` `NOT NULL`, FK `owner_id` -> `users.id` |
| `courier_api.Shipment` | `shipments` | `shipment_id` | FK `courier_id` -> `couriers.courier_id` |
| `courier_api.Payment` | `payments` | `payment_id` | FK `courier_id` -> `couriers.courier_id`, `payment_mode` `DEFAULT 'Cash'` |
| `courier_api.Vehicle` | `vehicles` | `vehicle_id` | `vehicle_number` (`UNIQUE`) |
| `courier_api.DeliveryStaff` | `delivery_staff` | `staff_id` | FK `branch_id` -> `branches.branch_id` |
| `courier_api.TrackingRecord` | `tracking` | `tracking_id` | FK `courier_id` -> `couriers.courier_id` |
| `courier_api.DeliveryRecord` | `deliveries` | `delivery_id` | FKs `courier_id` -> `couriers`, `staff_id` -> `delivery_staff` |
| `courier_api.Complaint` | `complaints` | `complaint_id` | FKs `customer_id`, `courier_id`, `owner_id` |
| `courier_api.Feedback` | `feedback` | `feedback_id` | FKs `customer_id`, `courier_id`, `owner_id`, `rating` (1–5) |
| `courier_api.RouteRecord` | `routes` | `route_id` | FK `courier_id` -> `couriers.courier_id` |
| `courier_api.InsuranceRecord` | `insurance` | `insurance_id` | FK `courier_id` -> `couriers.courier_id` |

## 3. Local MySQL Setup (Windows / Linux / macOS)

1. Install MySQL 8.x locally or connect to AWS RDS MySQL (see `AWS_RDS_EC2_SETUP.md`).
2. Create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS courier_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Copy `backend/.env.example` to `backend/.env` and set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`.
4. Run migrations and verify:
   ```powershell
   backend\.venv\Scripts\python.exe backend\manage.py check
   backend\.venv\Scripts\python.exe backend\manage.py migrate
   backend\.venv\Scripts\python.exe backend\manage.py seed_swiftship
   ```
5. Verify database health via authenticated request to `GET /api/health/database/` -> `{"status": "ok", "database": "connected", "vendor": "mysql"}`.

## 4. AWS RDS SSL Note

When enforcing SSL/TLS connections to AWS RDS, download the AWS RDS CA bundle (`global-bundle.pem`) onto your EC2 instance and set:
```dotenv
DB_SSL_CA=/home/ubuntu/certs/global-bundle.pem
```
`settings.py` automatically wires `OPTIONS['ssl'] = {'ca': DB_SSL_CA}` when `DB_SSL_CA` is set.
