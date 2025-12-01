
export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  RECEPTIONIST = 'RECEPTIONIST'
}

export enum RoomCategory {
  STANDARD = 'Standard',
  DELUXE = 'Deluxe',
  EXECUTIVE = 'Executive',
  SUITE = 'Suite'
}

export enum RoomStatus {
  AVAILABLE = 'AVAILABLE',
  OCCUPIED = 'OCCUPIED',
  MAINTENANCE = 'MAINTENANCE',
  CLEANING = 'CLEANING'
}

export enum BookingStatus {
  CONFIRMED = 'CONFIRMED',
  CHECKED_IN = 'CHECKED_IN',
  CHECKED_OUT = 'CHECKED_OUT',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID'
}

export enum PaymentMethod {
  CASH = 'CASH',
  CREDIT_CARD = 'CREDIT_CARD',
  MOBILE_MONEY = 'MOBILE_MONEY',
  BANK_TRANSFER = 'BANK_TRANSFER',
  LATER = 'PAY_LATER'
}

export enum ExpenseCategory {
  UTILITIES = 'Utilities',
  MAINTENANCE = 'Maintenance',
  SUPPLIES = 'Supplies',
  SALARIES = 'Salaries',
  MARKETING = 'Marketing',
  OTHER = 'Other'
}

export interface User {
  id: string;
  name: string;
  username: string; // New
  password?: string; // New (Optional in interface to avoid leaking to UI, but required for auth)
  email: string;
  role: UserRole;
  avatar: string;
  isActive: boolean;
}

export interface Room {
  id: string;
  number: string;
  category: RoomCategory;
  pricePerNight: number;
  status: RoomStatus;
  features: string[];
}

export interface Guest {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  totalStays: number;
  lastStayDate: string;
  vipStatus: boolean;
}

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
}

export interface ServiceCharge {
  id: string;
  serviceName: string;
  amount: number;
  date: string;
}

export interface Booking {
  id: string;
  guestId: string;
  roomId: string | null; // Null if not assigned yet
  roomCategory: RoomCategory;
  checkInDate: string; // ISO Date string
  checkOutDate: string; // ISO Date string
  status: BookingStatus;
  totalAmount: number; // Base room charge
  charges: ServiceCharge[]; // Additional services
  guestName: string; // Denormalized for easier display
  identityType?: string; // e.g. Passport, Drivers License
  identityNumber?: string;
  
  // Payment Details
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  amountPaid: number; // Amount collected so far
  
  // Cloud Storage
  receiptUrl?: string; // URL to the stored PDF receipt
}

export interface ExpenseCategoryItem {
  id: string;
  name: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  description: string;
  amount: number;
  recordedBy: string; // User Name
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
}

export interface DashboardMetrics {
  arrivals: number;
  departures: number;
  occupancyRate: number;
  revenueToday: number;
}
