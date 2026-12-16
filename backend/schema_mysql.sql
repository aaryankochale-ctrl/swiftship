-- SwiftShip Courier Management System - MySQL (AWS RDS) Reference Schema
-- Matches Django models in `accounts` and `courier_api` (database: courier_db)

CREATE DATABASE IF NOT EXISTS courier_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE courier_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  password VARCHAR(128) NOT NULL,
  last_login DATETIME(6) NULL,
  is_superuser TINYINT(1) NOT NULL DEFAULT 0,
  email VARCHAR(254) NOT NULL UNIQUE,
  google_sub VARCHAR(255) NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL DEFAULT '',
  phone VARCHAR(20) NOT NULL DEFAULT '',
  role VARCHAR(60) NOT NULL DEFAULT 'Logistics Coordinator',
  branch VARCHAR(120) NOT NULL DEFAULT 'Mumbai Central Hub (BR-01)',
  avatar_url VARCHAR(500) NOT NULL DEFAULT '',
  auth_provider VARCHAR(20) NOT NULL DEFAULT 'local',
  email_verified TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_staff TINYINT(1) NOT NULL DEFAULT 0,
  date_joined DATETIME(6) NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  customer_id VARCHAR(32) PRIMARY KEY,
  customer_name VARCHAR(100) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  address VARCHAR(255) NOT NULL,
  owner_id BIGINT NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_customers_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS employees (
  employee_id VARCHAR(32) PRIMARY KEY,
  employee_name VARCHAR(100) NOT NULL,
  designation VARCHAR(80) NOT NULL,
  salary DECIMAL(12,2) NOT NULL,
  joining_date DATE NOT NULL,
  CONSTRAINT unique_employee_name UNIQUE (employee_name)
);

CREATE TABLE IF NOT EXISTS branches (
  branch_id VARCHAR(32) PRIMARY KEY,
  branch_name VARCHAR(100) NOT NULL,
  city VARCHAR(60) NOT NULL,
  state VARCHAR(60) NOT NULL,
  pincode VARCHAR(12) NOT NULL
);

CREATE TABLE IF NOT EXISTS couriers (
  courier_id VARCHAR(32) PRIMARY KEY,
  sender_id VARCHAR(32) NOT NULL,
  receiver_id VARCHAR(32) NOT NULL,
  booking_date DATE NOT NULL,
  weight DOUBLE NOT NULL,
  owner_id BIGINT NULL,
  created_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_couriers_sender FOREIGN KEY (sender_id) REFERENCES customers(customer_id) ON DELETE RESTRICT,
  CONSTRAINT fk_couriers_receiver FOREIGN KEY (receiver_id) REFERENCES customers(customer_id) ON DELETE RESTRICT,
  CONSTRAINT fk_couriers_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS shipments (
  shipment_id VARCHAR(32) PRIMARY KEY,
  courier_id VARCHAR(32) NOT NULL,
  source_city VARCHAR(60) NOT NULL,
  destination_city VARCHAR(60) NOT NULL,
  delivery_date DATE NOT NULL,
  CONSTRAINT fk_shipments_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  payment_id VARCHAR(32) PRIMARY KEY,
  courier_id VARCHAR(32) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_mode VARCHAR(30) NOT NULL DEFAULT 'Cash',
  CONSTRAINT fk_payments_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vehicles (
  vehicle_id VARCHAR(32) PRIMARY KEY,
  vehicle_number VARCHAR(25) NOT NULL UNIQUE,
  vehicle_type VARCHAR(50) NOT NULL,
  capacity DOUBLE NOT NULL,
  fuel_type VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_staff (
  staff_id VARCHAR(32) PRIMARY KEY,
  staff_name VARCHAR(100) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  branch_id VARCHAR(32) NOT NULL,
  availability VARCHAR(30) NOT NULL DEFAULT 'Available',
  CONSTRAINT fk_staff_branch FOREIGN KEY (branch_id) REFERENCES branches(branch_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS tracking (
  tracking_id VARCHAR(32) PRIMARY KEY,
  courier_id VARCHAR(32) NOT NULL,
  current_location VARCHAR(120) NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Order Placed',
  update_time DATETIME(6) NOT NULL,
  CONSTRAINT fk_tracking_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS deliveries (
  delivery_id VARCHAR(32) PRIMARY KEY,
  courier_id VARCHAR(32) NOT NULL,
  staff_id VARCHAR(32) NOT NULL,
  delivery_status VARCHAR(40) NOT NULL DEFAULT 'Scheduled',
  delivery_date DATE NOT NULL,
  CONSTRAINT fk_deliveries_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE,
  CONSTRAINT fk_deliveries_staff FOREIGN KEY (staff_id) REFERENCES delivery_staff(staff_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS complaints (
  complaint_id VARCHAR(32) PRIMARY KEY,
  customer_id VARCHAR(32) NOT NULL,
  courier_id VARCHAR(32) NOT NULL,
  complaint TEXT NOT NULL,
  complaint_date DATE NOT NULL,
  owner_id BIGINT NULL,
  CONSTRAINT fk_complaints_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE,
  CONSTRAINT fk_complaints_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE,
  CONSTRAINT fk_complaints_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  feedback_id VARCHAR(32) PRIMARY KEY,
  customer_id VARCHAR(32) NOT NULL,
  courier_id VARCHAR(32) NOT NULL,
  rating SMALLINT UNSIGNED NOT NULL,
  comments TEXT NOT NULL,
  owner_id BIGINT NULL,
  CONSTRAINT fk_feedback_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE,
  CONSTRAINT fk_feedback_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS routes (
  route_id VARCHAR(32) PRIMARY KEY,
  courier_id VARCHAR(32) NOT NULL,
  source_city VARCHAR(60) NOT NULL,
  destination_city VARCHAR(60) NOT NULL,
  distance DOUBLE NOT NULL,
  CONSTRAINT fk_routes_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS insurance (
  insurance_id VARCHAR(32) PRIMARY KEY,
  courier_id VARCHAR(32) NOT NULL,
  insurance_company VARCHAR(100) NOT NULL,
  insurance_amount DECIMAL(12,2) NOT NULL,
  insurance_status VARCHAR(30) NOT NULL DEFAULT 'Active',
  CONSTRAINT fk_insurance_courier FOREIGN KEY (courier_id) REFERENCES couriers(courier_id) ON DELETE CASCADE
);
