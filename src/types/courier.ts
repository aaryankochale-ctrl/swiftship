export interface Customer {
  id: string; // Customer ID e.g. CUST-1001
  name: string;
  phone: string;
  email: string;
  address: string;
}

export interface Employee {
  id: string; // Employee ID e.g. EMP-201
  name: string;
  designation: string;
  salary: number;
  joiningDate: string;
}

export interface Branch {
  id: string; // Branch ID e.g. BR-01
  name: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Courier {
  id: string; // Courier ID e.g. SWF-8001
  senderId: string;
  receiverId: string;
  bookingDate: string;
  weight: number; // kg
}

export interface Shipment {
  id: string; // Shipment ID e.g. SHP-5001
  courierId: string;
  sourceCity: string;
  destinationCity: string;
  deliveryDate: string;
}

export type PaymentMode =
  | 'UPI'
  | 'Credit Card'
  | 'Net Banking'
  | 'Cash on Delivery'
  | 'Corporate Account';

export interface Payment {
  id: string; // Payment ID e.g. PAY-9001
  courierId: string;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
}

export type VehicleType = 'Cargo Van' | 'Mini Truck' | 'Two-Wheeler' | 'Container Truck';
export type FuelType = 'Diesel' | 'Petrol' | 'CNG' | 'Electric';

export interface Vehicle {
  id: string; // Vehicle ID e.g. VEH-301
  vehicleNumber: string;
  vehicleType: VehicleType;
  capacity: number; // kg
  fuelType: FuelType;
}

export type StaffAvailability = 'Available' | 'On Delivery' | 'Off Duty';

export interface DeliveryStaff {
  id: string; // Staff ID e.g. STF-401
  name: string;
  phone: string;
  branchId: string;
  availability: StaffAvailability;
}

export type TrackingStage =
  | 'Booking Confirmed'
  | 'Picked Up'
  | 'In Transit'
  | 'Arrived at Destination'
  | 'Out for Delivery'
  | 'Delivered';

export interface TrackingRecord {
  id: string; // Tracking ID e.g. TRK-6001
  courierId: string;
  currentLocation: string;
  status: TrackingStage;
  updateTime: string;
}

export type DeliveryStatus =
  | 'Scheduled'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Attempt Failed'
  | 'Rescheduled';

export interface DeliveryRecord {
  id: string; // Delivery ID e.g. DLV-7001
  courierId: string;
  staffId: string;
  deliveryStatus: DeliveryStatus;
  deliveryDate: string;
}

export interface Complaint {
  id: string; // Complaint ID e.g. CMP-3001
  customerId: string;
  courierId: string;
  complaint: string;
  complaintDate: string;
}

export interface Feedback {
  id: string; // Feedback ID e.g. FBK-2001
  customerId: string;
  courierId: string;
  rating: number; // 1 to 5
  comments: string;
}

export interface RouteRecord {
  id: string; // Route ID e.g. RTE-101
  courierId: string;
  sourceCity: string;
  destinationCity: string;
  distance: number; // km
}

export type InsuranceStatus = 'Active' | 'Claimed' | 'Expired' | 'Pending Verification';

export interface InsuranceRecord {
  id: string; // Insurance ID e.g. INS-501
  courierId: string;
  insuranceCompany: string;
  insuranceAmount: number;
  insuranceStatus: InsuranceStatus;
}

export type TableKey =
  | 'customers'
  | 'employees'
  | 'branches'
  | 'couriers'
  | 'shipments'
  | 'payments'
  | 'vehicles'
  | 'deliveryStaff'
  | 'tracking'
  | 'deliveries'
  | 'complaints'
  | 'feedback'
  | 'routes'
  | 'insurance';

export interface DatabaseState {
  customers: Customer[];
  employees: Employee[];
  branches: Branch[];
  couriers: Courier[];
  shipments: Shipment[];
  payments: Payment[];
  vehicles: Vehicle[];
  deliveryStaff: DeliveryStaff[];
  tracking: TrackingRecord[];
  deliveries: DeliveryRecord[];
  complaints: Complaint[];
  feedback: Feedback[];
  routes: RouteRecord[];
  insurance: InsuranceRecord[];
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'courier' | 'delivery' | 'payment' | 'customer' | 'complaint' | 'system';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'success' | 'warning';
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  role: string;
  branch: string;
  avatarUrl: string;
}

export interface NotificationSettings {
  bookingAlerts: boolean;
  deliveryDelays: boolean;
  newComplaints: boolean;
  paymentReceipts: boolean;
  dailySummary: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  density: 'comfortable' | 'compact';
  sidebarCollapsedDefault: boolean;
  profile: UserProfile;
  notifications: NotificationSettings;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info';
}

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  branch?: string;
  googleSub?: string;
  avatarUrl?: string;
  authProvider?: 'local' | 'google';
  emailVerified?: boolean;
}

export interface AuthSession {
  isAuthenticated: boolean;
  user: AuthUser | null;
  rememberMe: boolean;
}

export const TRACKING_STAGES: TrackingStage[] = [
  'Booking Confirmed',
  'Picked Up',
  'In Transit',
  'Arrived at Destination',
  'Out for Delivery',
  'Delivered',
];
