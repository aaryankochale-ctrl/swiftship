# SwiftShip — Data & Client API Reference (`api.md`)

SwiftShip is a client-side Courier Management System built with React, TypeScript, and Vite. All data, CRUD mutations, authentication sessions, and preferences are managed through [AppContext.tsx](src/context/AppContext.tsx) and persisted locally in browser storage (`localStorage` / `sessionStorage`)—there are no external REST/GraphQL backend endpoints.

---

## 1. Browser Storage Keys

| Key | Storage | Contents | Source |
| :--- | :--- | :--- | :--- |
| `swiftship_db_v1` | `localStorage` | All 14 relational tables (`DatabaseState`) | `AppContext.tsx` |
| `swiftship_activities_v1` | `localStorage` | Recent dispatch activity log (`ActivityItem[]`, max 15) | `AppContext.tsx` |
| `swiftship_notifications_v1` | `localStorage` | In-app notifications (`NotificationItem[]`) | `AppContext.tsx` |
| `swiftship_settings_v1` | `localStorage` | Theme, density, sidebar default, profile, alert rules (`AppSettings`) | `AppContext.tsx` |
| `swiftship_users_v1` | `localStorage` | Registered user accounts (`StoredAccount[]`) | `AppContext.tsx` |
| `swiftship_auth_v1` | `localStorage` or `sessionStorage` | Active `AuthSession` (`localStorage` if `rememberMe: true`, else `sessionStorage`) | `AppContext.tsx` |

---

## 2. Authentication & Session Inputs

### `login({ email, password, rememberMe })`
Defined in [AppContext.tsx](src/context/AppContext.tsx) and called from [LoginForm.tsx](src/components/auth/LoginForm.tsx).

| Field | Type | Validation / Behavior |
| :--- | :--- | :--- |
| `email` | `string` | Required, trimmed, lowercased, validated with `^[^\s@]+@[^\s@]+\.[^\s@]+$` |
| `password` | `string` | Required, minimum 6 characters in form; checked against stored password if email matches `swiftship_users_v1` |
| `rememberMe` | `boolean` | Stores session in `localStorage` when `true`, `sessionStorage` when `false` |

- **Default demo account** (`DEFAULT_DEMO_ACCOUNTS`): `rajeshwar.k@swiftship.in` / `SwiftShip@2026`.
- **Return:** `{ ok: boolean; error?: string }`

### `signup({ fullName, email, phone, password })`
Defined in [AppContext.tsx](src/context/AppContext.tsx) and called from [SignupForm.tsx](src/components/auth/SignupForm.tsx).

| Field | Type | Validation / Behavior |
| :--- | :--- | :--- |
| `fullName` | `string` | Required, minimum 2 characters (trimmed) |
| `email` | `string` | Required, valid email, must not already exist in `swiftship_users_v1` |
| `phone` | `string` | Required, 7–15 numeric digits |
| `password` | `string` | Required, minimum 8 characters (form also validates `confirmPassword === password` and `agreeTerms === true`) |

- **Stored `AuthUser` shape:** `{ name, email, phone, role }` (new signups receive `role: "Logistics Coordinator"`).

### `logout()`
Clears `swiftship_auth_v1` from both `localStorage` and `sessionStorage` and resets `auth` to `{ isAuthenticated: false, user: null, rememberMe: false }`.

---

## 3. Relational Database Tables (`DatabaseState`)

Defined in [src/types/courier.ts](src/types/courier.ts) and configured for CRUD forms in [src/pages/tableConfigs.tsx](src/pages/tableConfigs.tsx). Primary keys are auto-generated sequentially by `generateNextId()` in [src/utils/formatters.ts](src/utils/formatters.ts).

### 3.1 `customers` (Prefix `CUST-1001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `CUST-1001`) |
| `name` | `string` | Customer / company contact name |
| `phone` | `string` | Phone number |
| `email` | `string` | Email address |
| `address` | `string` | Full street address, city, pincode |

### 3.2 `employees` (Prefix `EMP-201`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `EMP-201`) |
| `name` | `string` | Employee full name |
| `designation` | `string` | Job role / title |
| `salary` | `number` | Monthly salary in INR (`min: 10000`) |
| `joiningDate` | `string` | ISO date (`YYYY-MM-DD`) |

### 3.3 `branches` (Prefix `BR-01`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `BR-01`) |
| `name` | `string` | Branch / hub name |
| `city` | `string` | City name |
| `state` | `string` | State name (defaults to `Maharashtra`) |
| `pincode` | `string` | Postal code |

### 3.4 `couriers` (Prefix `SWF-8001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key / Airway Bill ID (e.g. `SWF-8001`) |
| `senderId` | `string` | Foreign key → `customers.id` |
| `receiverId` | `string` | Foreign key → `customers.id` |
| `bookingDate` | `string` | ISO date (`YYYY-MM-DD`) |
| `weight` | `number` | Parcel weight in kg (`min: 0.1`) |

### 3.5 `shipments` (Prefix `SHP-5001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `SHP-5001`) |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `sourceCity` | `string` | Origin city |
| `destinationCity` | `string` | Destination city |
| `deliveryDate` | `string` | Estimated delivery ISO date (`YYYY-MM-DD`) |

### 3.6 `payments` (Prefix `PAY-9001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `PAY-9001`) |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `amount` | `number` | Freight amount in INR (`min: 50`) |
| `paymentDate` | `string` | ISO date (`YYYY-MM-DD`) |
| `paymentMode` | `PaymentMode` | `'UPI' \| 'Credit Card' \| 'Net Banking' \| 'Cash on Delivery' \| 'Corporate Account'` |

### 3.7 `vehicles` (Prefix `VEH-301`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `VEH-301`) |
| `vehicleNumber` | `string` | Registration plate (e.g. `MH-12-AB-4520`) |
| `vehicleType` | `VehicleType` | `'Cargo Van' \| 'Mini Truck' \| 'Two-Wheeler' \| 'Container Truck'` |
| `capacity` | `number` | Max payload in kg (`min: 20`) |
| `fuelType` | `FuelType` | `'Diesel' \| 'Petrol' \| 'CNG' \| 'Electric'` |

### 3.8 `deliveryStaff` (Prefix `STF-401`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `STF-401`) |
| `name` | `string` | Field executive name |
| `phone` | `string` | Contact phone |
| `branchId` | `string` | Foreign key → `branches.id` |
| `availability` | `StaffAvailability` | `'Available' \| 'On Delivery' \| 'Off Duty'` |

### 3.9 `tracking` (Prefix `TRK-6001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `TRK-6001`) |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `currentLocation` | `string` | Current hub or checkpoint description |
| `status` | `TrackingStage` | `'Booking Confirmed' \| 'Picked Up' \| 'In Transit' \| 'Arrived at Destination' \| 'Out for Delivery' \| 'Delivered'` |
| `updateTime` | `string` | Timestamp string (`YYYY-MM-DD HH:MM`) |

### 3.10 `deliveries` (Prefix `DLV-7001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `DLV-7001`) |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `staffId` | `string` | Foreign key → `deliveryStaff.id` |
| `deliveryStatus` | `DeliveryStatus` | `'Scheduled' \| 'Out for Delivery' \| 'Delivered' \| 'Attempt Failed' \| 'Rescheduled'` |
| `deliveryDate` | `string` | ISO date (`YYYY-MM-DD`) |

### 3.11 `complaints` (Prefix `CMP-3001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `CMP-3001`) |
| `customerId` | `string` | Foreign key → `customers.id` |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `complaint` | `string` | Ticket details |
| `complaintDate` | `string` | ISO date (`YYYY-MM-DD`) |

### 3.12 `feedback` (Prefix `FBK-2001`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `FBK-2001`) |
| `customerId` | `string` | Foreign key → `customers.id` |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `rating` | `number` | Integer rating `1` to `5` |
| `comments` | `string` | Customer review text |

### 3.13 `routes` (Prefix `RTE-101`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `RTE-101`) |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `sourceCity` | `string` | Origin city |
| `destinationCity` | `string` | Destination city |
| `distance` | `number` | Corridor distance in km (`min: 1`) |

### 3.14 `insurance` (Prefix `INS-501`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Primary key (e.g. `INS-501`) |
| `courierId` | `string` | Foreign key → `couriers.id` |
| `insuranceCompany` | `string` | Underwriter name |
| `insuranceAmount` | `number` | Insured sum in INR (`min: 5000`) |
| `insuranceStatus` | `InsuranceStatus` | `'Active' \| 'Claimed' \| 'Expired' \| 'Pending Verification'` |

---

## 4. Context Actions (`useApp()`)

Exposed by `AppProvider` in [src/context/AppContext.tsx](src/context/AppContext.tsx):

| Method | Parameters | Behavior |
| :--- | :--- | :--- |
| `addRecord` | `(table: TableKey, record, activityTitle?)` | Prepends record to `db[table]`, logs activity, triggers toast |
| `updateRecord` | `(table: TableKey, id: string, updated, activityTitle?)` | Replaces matching record by `id`, logs activity, triggers toast |
| `deleteRecord` | `(table: TableKey, id: string, activityTitle?)` | Filters record out of `db[table]`, logs activity, triggers toast |
| `updateSettings` | `(updater: (prev: AppSettings) => AppSettings)` | Updates `settings` and syncs `.dark` root class |
| `markNotificationRead` | `(id: string)` | Sets `read: true` on one notification |
| `markAllNotificationsRead` | `()` | Sets `read: true` on all notifications |
| `clearNotifications` | `()` | Clears `notifications` array |
| `addToast` | `(title, description?, variant?)` | Displays temporary toast (`3600ms`, max 4 stacked) |
| `dismissToast` | `(id: string)` | Dismisses toast early |
| `resetDatabase` | `()` | Restores `db`, `activities`, and `notifications` to `INITIAL_*` seed data |

---

## 5. Multi-Table Workflows & Auxiliary Payloads

### 5.1 Quick "Book New Courier" ([DashboardPage.tsx](src/pages/DashboardPage.tsx))
Takes `{ senderId, receiverId, sourceCity, destinationCity, weight, bookingDate }` and creates 4 linked records in one submission:
1. **`couriers`**: New `SWF-xxxx` record.
2. **`shipments`**: New `SHP-xxxx` record linked to `courierId`.
3. **`tracking`**: New `TRK-xxxx` record initialized at `Booking Confirmed`.
4. **`payments`**: New `PAY-xxxx` record with calculated fee (`max(450, round(weight * 320))`, mode `'UPI'`).

Then passes a `ReceiptPayload` to [PackingAndReceiptModal.tsx](src/components/courier/PackingAndReceiptModal.tsx):
```ts
interface ReceiptPayload {
  shipmentId: string;
  courierId: string;
  senderName: string;
  receiverName: string;
  sourceCity: string;
  destinationCity: string;
  amount: number;
  weight: number;
  bookingDate: string;
}
```

### 5.2 Tracking Stage Progression ([TrackingPage.tsx](src/pages/TrackingPage.tsx) & [SmartSortingCenter.tsx](src/components/dashboard/SmartSortingCenter.tsx))
- Updates the matching `tracking` record's `status`, `currentLocation`, and `updateTime`.
- When advancing to `'Out for Delivery'` or `'Delivered'`, also updates the linked `deliveries` record's `deliveryStatus` to match.

### 5.3 Settings (`AppSettings`) ([SettingsPage.tsx](src/pages/SettingsPage.tsx))
- **`profile`**: `{ name, email, phone, role, branch, avatarUrl }`
- **`notifications`**: `{ bookingAlerts, deliveryDelays, newComplaints, paymentReceipts, dailySummary }` (all `boolean`)
- **`theme`**: `'light' | 'dark'`
- **`density`**: `'comfortable' | 'compact'`
- **`sidebarCollapsedDefault`**: `boolean`

### 5.4 Client-Side Exports
- **CSV Export** (`exportToCSV` in [formatters.ts](src/utils/formatters.ts)): Used by `EntityManager`, `Topbar`, and `ReportsPage` (`summary`, `couriers`, `payments`, `deliveries`, `feedback`, `complaints`).
- **JSON Database Backup** (`SettingsPage.tsx`): Downloads full `DatabaseState` as `swiftship-database-backup.json`.
- **Thermal Dispatch Receipt** (`PackingAndReceiptModal.tsx`): Downloads `swiftship-receipt-<shipmentId>.txt` or opens browser print dialog.
