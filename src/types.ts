export type UserRole = 'super_admin' | 'admin' | 'coach' | 'student';

export interface User {
  id: number;
  account_uid: string;
  full_name: string;
  email: string;
  mobile: string;
  role: UserRole;
  permissions: Record<string, boolean>;
  is_active: number;
  last_login: string | null;
  created_at: string;
  coach_id?: number | null;
  is_head_coach?: number;
  can_view_payments?: number;
  student_id?: number | null;
  student_code?: string | null;
  assigned_coach_id?: number | null;
}

export interface CoachSummary {
  id: number;
  user_id?: number;
  coach_code: string;
  account_uid?: string;
  full_name: string;
  email?: string;
  mobile?: string;
  is_head_coach: number;
  specialization: string;
  experience_years: number;
  age?: number;
  post?: string;
  certification: string;
  can_view_payments?: number;
  status: 'ACTIVE' | 'INACTIVE';
  gmail: string;
  contact_number: string;
  bio: string;
  achievements: string;
  photo_url: string | null;
  address?: string;
  student_count?: number;
}

export interface TrainingProgramme {
  id: number;
  code: string;
  title: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ELITE_PRO' | 'FITNESS';
  age_group: string;
  sessions_per_week: number;
  monthly_fee: number;
  description: string;
  is_active: number;
}

export interface FeePlan {
  id: number;
  plan_name: string;
  programme_id: number | null;
  programme_title?: string;
  days_per_week: number;
  billing_cycle: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY' | 'ONE_TIME';
  amount: number;
  features: string;
  is_popular: number;
  is_active: number;
}

export interface TrainingSlot {
  id: number;
  slot_code: string;
  title: string;
  coach_id: number;
  coach_name?: string;
  programme_id: number | null;
  programme_title?: string;
  court_name: string;
  available_days: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  booked_count?: number;
  approved_bookings?: number;
  pending_bookings?: number;
  is_active: number;
}

export interface SlotBooking {
  id: number;
  slot_id: number;
  student_id: number;
  booking_date: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  remarks: string | null;
  approved_by: number | null;
  created_at: string;
  slot_code?: string;
  slot_title?: string;
  court_name?: string;
  available_days?: string;
  start_time?: string;
  end_time?: string;
  coach_name?: string;
  student_name?: string;
  student_code?: string;
}

export interface StudentRecord {
  id: number;
  user_id: number;
  student_code: string;
  full_name: string;
  email: string;
  mobile: string;
  assigned_coach_id: number | null;
  coach_name?: string;
  coach_phone?: string;
  coach_email?: string;
  coach_specialization?: string;
  programme_id: number | null;
  programme_title?: string;
  programme_level?: string;
  fee_plan_id: number | null;
  plan_name?: string;
  plan_amount?: number;
  days_per_week?: number;
  billing_cycle?: string;
  joining_date: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  dob?: string | null;
  gender?: string | null;
  address?: string | null;
  emergency_contact?: string | null;
  gmail?: string | null;
  dominant_hand?: string | null;
  photo_url?: string | null;
}

export interface AttendanceRecord {
  id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  slot_id: number | null;
  slot_title?: string;
  coach_id: number | null;
  coach_name?: string;
  attendance_date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  notes: string | null;
  marked_by: number;
  marked_by_name?: string;
}

export interface PaymentRecord {
  id: number;
  transaction_id: string;
  student_id: number;
  student_code?: string;
  student_name?: string;
  coach_name?: string;
  fee_plan_id: number | null;
  plan_name?: string;
  amount: number;
  payment_method:
    | 'UPI'
    | 'GPAY'
    | 'PHONEPE'
    | 'PAYTM'
    | 'DEBIT_CARD'
    | 'CREDIT_CARD'
    | 'NET_BANKING'
    | 'CASH'
    | 'OFFLINE_UPI';
  upi_id: string | null;
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  payment_status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  is_offline: number;
  recorded_by: number | null;
  billing_month: string | null;
  notes: string | null;
  paid_at: string | null;
  created_at: string;
  receipt_number?: string | null;
  pdf_path?: string | null;
}

export interface ReceiptRecord {
  id: number;
  receipt_number: string;
  payment_id: number;
  student_id: number;
  student_code?: string;
  student_name?: string;
  coach_name: string;
  amount: number;
  pdf_path: string;
  issued_at: string;
  transaction_id?: string;
  payment_method?: string;
  payment_status?: string;
  paid_at?: string;
}

export interface ProgressNote {
  id: number;
  student_id: number;
  student_name?: string;
  student_code?: string;
  coach_id: number;
  coach_name?: string;
  assessment_date: string;
  forehand_rating: number;
  backhand_rating: number;
  serve_rating: number;
  footwork_rating: number;
  stamina_rating: number;
  training_notes: string;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'PAYMENT' | 'FEE_DUE' | 'BOOKING' | 'ATTENDANCE' | 'REGISTRATION' | 'ANNOUNCEMENT';
  is_read: number;
  created_at: string;
}

export interface ActivityLog {
  id: number;
  user_id: number | null;
  actor_name: string;
  actor_role: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: string;
  ip_address: string;
  created_at: string;
}

export interface PublicStudentSummary {
  id: number;
  student_code: string;
  full_name: string;
  coach_name: string;
  programme_title: string;
  plan_name: string;
  days_per_week: number;
  dominant_hand: string | null;
}

export interface PublicOverview {
  coaches: CoachSummary[];
  students?: PublicStudentSummary[];
  programmes: TrainingProgramme[];
  feePlans: FeePlan[];
  slots: TrainingSlot[];
  academyUpi: string;
  stats: {
    active_students: number;
    active_coaches: number;
    active_slots: number;
  };
}

export type AppRoute =
  | 'home'
  | 'about'
  | 'coaches'
  | 'programmes'
  | 'slots'
  | 'contact'
  | 'login'
  | 'register-student'
  | 'register-coach'
  | 'dashboard-admin'
  | 'dashboard-head-coach'
  | 'dashboard-coach'
  | 'dashboard-student'
  | 'manage-coaches'
  | 'manage-students'
  | 'manage-slots'
  | 'manage-attendance'
  | 'manage-fees'
  | 'manage-payments'
  | 'manage-receipts'
  | 'manage-reports'
  | 'manage-database'
  | 'settings';
