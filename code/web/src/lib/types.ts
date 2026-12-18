export type RoomStatus = 'available' | 'maintenance' | 'hidden';
export type BookingStatus = 'confirmed' | 'checked_in' | 'completed' | 'cancelled';
export type UserRole = 'admin' | 'receptionist';

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  sortOrder: number;
}

export interface Room {
  id: string;
  number: string;
  name: string;
  category: Category;
  pricePerNight: number;
  capacity: number;
  size: number;
  bed: string;
  description: string;
  amenities: string[];
  photos: string[];
  status: RoomStatus;
  createdAt?: string;
}

export interface AvailabilityConflict {
  bookingId: string;
  reference: string;
  checkIn: string;
  checkOut: string;
  status: BookingStatus;
}

export interface AvailabilityRoom extends Room {
  available: boolean;
  reason: string | null;
  conflicts: AvailabilityConflict[];
}

export interface Availability {
  checkIn: string;
  checkOut: string;
  nights: number;
  rooms: AvailabilityRoom[];
}

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idDocument: string;
  notes: string;
  country: string;
  bookingCount?: number;
  createdAt: string;
}

export interface Booking {
  id: string;
  reference: string;
  room: Room;
  client: Client;
  checkIn: string;
  checkOut: string;
  status: BookingStatus;
  adults: number;
  children: number;
  total: number;
  notes: string;
  createdAt: string;
  ticket?: {
    sent: boolean;
    transport: 'smtp' | 'preview' | 'error';
    to: string;
    previewPath?: string;
    error?: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

export interface Stats {
  today: string;
  kpis: {
    occupancyRate: number;
    occupiedRooms: number;
    availableTonight: number;
    totalRooms: number;
    inHouse: number;
    arrivals: number;
    departures: number;
    revenue: number;
    adr: number;
    nightsSold: number;
    totalClients: number;
    upcoming: number;
  };
  forecast: { date: string; occupied: number; rooms: number; rate: number }[];
  statusBreakdown: { status: BookingStatus; count: number }[];
  recent: Booking[];
  upcoming: Booking[];
  arrivalsList: Booking[];
  departuresList: Booking[];
}

export interface Planning {
  from: string;
  to: string;
  rooms: Room[];
  bookings: Booking[];
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}
