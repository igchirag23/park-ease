export type Role = 'USER' | 'ADMIN';
export type PortalMode = 'driver' | 'admin';
export type VehicleType = 'CAR' | 'BIKE' | 'EV';
export type ZoneType = 'MAIN' | 'STAFF' | 'VISITOR' | 'EV';
export type SlotCategory =
  | 'REGULAR'
  | 'COMPACT'
  | 'STAFF'
  | 'VISITOR'
  | 'EV_CHARGING'
  | 'ACCESSIBLE';
export type SlotStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'MAINTENANCE';
export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isBlocked: boolean;
  createdAt: string;
  updatedAt?: string;
  _count?: {
    vehicles: number;
    bookings: number;
  };
}

export interface Vehicle {
  id: string;
  userId: string;
  registrationNumber: string;
  vehicleType: VehicleType;
  brand: string;
  model: string;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface ParkingZone {
  id: string;
  code: string;
  name: string;
  description: string;
  location: string;
  zoneType: ZoneType;
  createdAt: string;
  stats?: {
    total: number;
    available: number;
    reserved: number;
    occupied: number;
    maintenance: number;
  };
}

export interface ParkingSlot {
  id: string;
  slotNumber: string;
  zoneId: string;
  wing: string;
  hourlyRate: number;
  vehicleType: VehicleType;
  slotCategory: SlotCategory;
  status: SlotStatus;
  distanceFromEntrance: number;
  zone?: {
    id: string;
    code: string;
    name: string;
    zoneType: ZoneType;
    location: string;
  };
  bookings?: Array<{
    id?: string;
    startTime: string;
    endTime: string;
    status: BookingStatus;
  }>;
}

export interface ParkingLog {
  id: string;
  bookingId?: string | null;
  slotId?: string | null;
  eventType: string;
  eventTime: string;
  notes?: string | null;
  booking?: {
    bookingCode: string;
    user?: { name: string };
    slot?: { slotNumber: string };
  } | null;
  slot?: {
    slotNumber: string;
  } | null;
}

export interface Booking {
  id: string;
  bookingCode: string;
  entryPin: string;
  userId: string;
  vehicleId: string;
  slotId: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  hourlyRate: number;
  totalAmount: number;
  paymentStatus: string;
  status: BookingStatus;
  qrCodeData: string;
  qrDataUrl?: string;
  notes?: string | null;
  createdAt: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  user?: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  vehicle?: Vehicle;
  slot?: ParkingSlot;
  logs?: ParkingLog[];
}

export interface FacilityTelemetry {
  totalBays: number;
  availableNow: number;
  reservedCount: number;
  parkedCount: number;
  maintenanceCount: number;
  activePassCount: number;
  sessionRevenue: number;
}

export interface AdminDashboardData {
  stats: {
    totalSlots: number;
    availableSlots: number;
    reservedSlots: number;
    occupiedSlots: number;
    maintenanceSlots: number;
    totalBookingsToday: number;
    activeSessions: number;
    activePassCount: number;
    occupancyPercentage: number;
    sessionRevenue: number;
    collectedRevenue: number;
  };
  charts: {
    weeklyTrends: Array<{ day: string; date: string; bookings: number; completed: number }>;
    peakHours: Array<{ hour: string; bookings: number }>;
    vehicleDistribution: Array<{ name: string; value: number }>;
    zoneUtilization: Array<{
      id: string;
      code: string;
      name: string;
      total: number;
      used: number;
      available: number;
      maintenance: number;
      utilization: number;
    }>;
  };
  recentLogs: ParkingLog[];
}

export interface AdminReportData {
  range: {
    startDate: string;
    endDate: string;
  };
  summary: {
    totalBookings: number;
    dailyBookings: number;
    weeklyBookings: number;
    monthlyBookings: number;
    completedBookings: number;
    cancelledBookings: number;
    expiredBookings: number;
    activeBookings: number;
    confirmedBookings: number;
    occupancyRate: number;
    totalRevenue?: number;
  };
  popularZones: Array<{ name: string; code: string; bookings: number }>;
  peakUsageHours: Array<{ hour: string; bookings: number }>;
  dailySeries: Array<{
    date: string;
    total: number;
    completed: number;
    cancelled: number;
  }>;
}
