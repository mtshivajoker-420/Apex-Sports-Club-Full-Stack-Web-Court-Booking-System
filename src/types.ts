export type SportType = 'BADMINTON' | 'TENNIS';
export type CourtStatus = 'AVAILABLE' | 'MAINTENANCE' | 'UNAVAILABLE';
export type BookingStatus = 'PENDING' | 'APPROVED' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'UPI' | 'CLUB_WALLET';
export type PaymentStatus = 'PAID' | 'PENDING' | 'REFUNDED' | 'FAILED';

export interface MemberUser {
  user_id: number;
  full_name: string;
  email: string;
  phone: string;
  username: string;
  status: 'ACTIVE' | 'SUSPENDED';
  created_at: string;
}

export interface AdminUser {
  admin_id: number;
  full_name: string;
  username: string;
  email: string;
}

export interface Court {
  court_id: number;
  court_number: string;
  court_name: string;
  sport_type: SportType;
  court_type: string;
  price_per_hour: number;
  availability_status: CourtStatus;
  image_url: string;
  description: string | null;
  created_at: string;
}

export interface Booking {
  booking_id: number;
  booking_code: string;
  user_id: number;
  court_id: number;
  booking_date: string;
  time_slot: string;
  total_price: number;
  booking_status: BookingStatus;
  notes: string | null;
  created_at: string;
  court_number: string;
  court_name: string;
  sport_type: SportType;
  court_type?: string;
  image_url?: string;
  payment_status: PaymentStatus;
  payment_method?: PaymentMethod;
  transaction_ref: string;
  username?: string;
  user_full_name?: string;
  user_email?: string;
}

export interface PaymentRecord {
  payment_id: number;
  transaction_ref: string;
  booking_id: number;
  user_id: number;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  paid_at: string;
  booking_code: string;
  member_name: string;
  court_name: string;
}

export interface AdminOverview {
  totalUsers: number;
  totalCourts: number;
  totalBookings: number;
  pendingBookings: number;
  totalRevenue: number;
}
