import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface DbUser {
  id: number;
  account_uid: string;
  full_name: string;
  email: string;
  mobile: string;
  password_hash: string;
  role: 'super_admin' | 'admin' | 'coach' | 'student';
  permissions: Record<string, boolean>;
  is_active: number;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbAdmin {
  id: number;
  user_id: number;
  admin_code: string;
  designation: string;
  is_super_admin: number;
  access_level: 'FULL' | 'RESTRICTED';
  created_at: string;
}

export interface DbCoach {
  id: number;
  user_id: number;
  coach_code: string;
  is_head_coach: number;
  specialization: string;
  experience_years: number;
  age: number;
  post: string;
  certification: string;
  can_view_payments: number;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
}

export interface DbCoachProfile {
  id: number;
  coach_id: number;
  gmail: string;
  contact_number: string;
  bio: string;
  achievements: string;
  photo_url: string | null;
  address: string;
  updated_at: string;
}

export interface DbProgramme {
  id: number;
  code: string;
  title: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ELITE_PRO' | 'FITNESS';
  age_group: string;
  sessions_per_week: number;
  monthly_fee: number;
  description: string;
  is_active: number;
  created_at: string;
}

export interface DbFeePlan {
  id: number;
  plan_name: string;
  programme_id: number | null;
  days_per_week: number;
  billing_cycle: 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY' | 'ONE_TIME';
  amount: number;
  features: string;
  is_popular: number;
  is_active: number;
  created_at: string;
}

export interface DbStudent {
  id: number;
  user_id: number;
  student_code: string;
  assigned_coach_id: number | null;
  programme_id: number | null;
  fee_plan_id: number | null;
  joining_date: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  created_at: string;
}

export interface DbStudentProfile {
  id: number;
  student_id: number;
  dob: string | null;
  gender: string | null;
  address: string | null;
  emergency_contact: string | null;
  gmail: string | null;
  photo_url: string | null;
  dominant_hand: 'RIGHT' | 'LEFT';
  updated_at: string;
}

export interface DbSlot {
  id: number;
  slot_code: string;
  title: string;
  coach_id: number;
  programme_id: number | null;
  court_name: string;
  available_days: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  is_active: number;
  created_at: string;
}

export interface DbSlotBooking {
  id: number;
  slot_id: number;
  student_id: number;
  booking_date: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  remarks: string | null;
  approved_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface DbAttendance {
  id: number;
  student_id: number;
  slot_id: number | null;
  coach_id: number | null;
  attendance_date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  notes: string | null;
  marked_by: number;
  created_at: string;
}

export interface DbPayment {
  id: number;
  transaction_id: string;
  student_id: number;
  fee_plan_id: number | null;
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
  gateway_signature: string | null;
  payment_status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
  is_offline: number;
  recorded_by: number | null;
  billing_month: string | null;
  notes: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface DbReceipt {
  id: number;
  receipt_number: string;
  payment_id: number;
  student_id: number;
  coach_name: string;
  amount: number;
  pdf_path: string;
  issued_at: string;
}

export interface DbNotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  type: 'PAYMENT' | 'FEE_DUE' | 'BOOKING' | 'ATTENDANCE' | 'REGISTRATION' | 'ANNOUNCEMENT';
  is_read: number;
  created_at: string;
}

export interface DbProgress {
  id: number;
  student_id: number;
  coach_id: number;
  assessment_date: string;
  forehand_rating: number;
  backhand_rating: number;
  serve_rating: number;
  footwork_rating: number;
  stamina_rating: number;
  training_notes: string;
  created_at: string;
}

export interface DbActivityLog {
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

export interface AcademyDatabase {
  users: DbUser[];
  admin: DbAdmin[];
  coaches: DbCoach[];
  coach_profiles: DbCoachProfile[];
  training_programmes: DbProgramme[];
  fee_plans: DbFeePlan[];
  students: DbStudent[];
  student_profiles: DbStudentProfile[];
  training_slots: DbSlot[];
  slot_bookings: DbSlotBooking[];
  attendance: DbAttendance[];
  payments: DbPayment[];
  payment_receipts: DbReceipt[];
  notifications: DbNotification[];
  student_progress: DbProgress[];
  activity_logs: DbActivityLog[];
}

export const ALLOWED_TABLES: Array<keyof AcademyDatabase> = [
  'users',
  'students',
  'coaches',
  'admin',
  'student_profiles',
  'coach_profiles',
  'training_programmes',
  'training_slots',
  'slot_bookings',
  'attendance',
  'fee_plans',
  'payments',
  'payment_receipts',
  'notifications',
  'student_progress',
  'activity_logs',
];

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'academy_db.json');

function todayOffset(days = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

function seedDatabase(): AcademyDatabase {
  const defaultPassword = process.env.DEFAULT_SEED_PASSWORD || 'ProAce@2025';
  const pwHash = () => hashPassword(defaultPassword);
  const now = nowIso();
  const billingMonth = now.slice(0, 7);

  return {
    users: [
      {
        id: 1,
        account_uid: 'ADM-001',
        full_name: 'Parveen Kumar',
        email: 'parveen@proacetennis.com',
        mobile: '8506077343',
        password_hash: pwHash(),
        role: 'super_admin',
        permissions: {
          all: true,
          manage_coaches: true,
          manage_students: true,
          manage_payments: true,
          manage_database: true,
        },
        is_active: 1,
        last_login: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        account_uid: 'COACH-001',
        full_name: 'Vinod',
        email: 'vinod@proacetennis.com',
        mobile: '9811223301',
        password_hash: pwHash(),
        role: 'coach',
        permissions: {
          view_assigned_students: true,
          manage_slots: true,
          mark_attendance: true,
          view_payments: true,
        },
        is_active: 1,
        last_login: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: 7,
        account_uid: 'PAT-2025-1001',
        full_name: 'Aarav Sharma',
        email: 'aarav.sharma@gmail.com',
        mobile: '9876543210',
        password_hash: pwHash(),
        role: 'student',
        permissions: { book_slots: true, pay_fees: true },
        is_active: 1,
        last_login: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: 8,
        account_uid: 'PAT-2025-1002',
        full_name: 'Ananya Verma',
        email: 'ananya.verma@gmail.com',
        mobile: '9876543211',
        password_hash: pwHash(),
        role: 'student',
        permissions: { book_slots: true, pay_fees: true },
        is_active: 1,
        last_login: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: 9,
        account_uid: 'PAT-2025-1003',
        full_name: 'Rohan Mehta',
        email: 'rohan.mehta@gmail.com',
        mobile: '9876543212',
        password_hash: pwHash(),
        role: 'student',
        permissions: { book_slots: true, pay_fees: true },
        is_active: 1,
        last_login: null,
        created_at: now,
        updated_at: now,
      },
    ],
    admin: [
      {
        id: 1,
        user_id: 1,
        admin_code: 'SA-PARVEEN-01',
        designation: 'Head Coach & Super Admin',
        is_super_admin: 1,
        access_level: 'FULL',
        created_at: now,
      },
    ],
    coaches: [
      {
        id: 1,
        user_id: 1,
        coach_code: 'PTA-001',
        is_head_coach: 1,
        specialization: 'Advanced Training & Match Strategy',
        experience_years: 15,
        age: 38,
        post: 'Head Coach / Super Admin',
        certification: 'ITF Level 3 & AITA Pro Certified',
        can_view_payments: 1,
        status: 'ACTIVE',
        created_at: now,
      },
      {
        id: 2,
        user_id: 2,
        coach_code: 'PTA-002',
        is_head_coach: 0,
        specialization: 'Serve Mechanics & Match Tactics',
        experience_years: 10,
        age: 34,
        post: 'Senior Tennis Coach',
        certification: 'ITF Level 2 Certified',
        can_view_payments: 1,
        status: 'ACTIVE',
        created_at: now,
      },
    ],
    coach_profiles: [
      {
        id: 1,
        coach_id: 1,
        gmail: 'parveendeveloper1@gmail.com',
        contact_number: '8506077343',
        bio: 'I am a passionate Tennis Coach dedicated to helping players improve their skills, build confidence and achieve their goals. With professional training and a player-centric approach, I aim to bring out the best in every athlete.',
        achievements: 'Trained 100+ Students; Coached at National Level Tournaments; Expert in Modern Tennis Techniques',
        photo_url: '/src/assets/images/coach_parveen_portrait_1798005332668.jpg',
        address: 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
        updated_at: now,
      },
      {
        id: 2,
        coach_id: 2,
        gmail: 'vinod@proacetennis.com',
        contact_number: '9811223301',
        bio: 'Senior Tennis Coach specializing in biomechanical serve optimization, baseline consistency, and competitive tournament strategy for juniors and adults.',
        achievements: '2x State Championship Gold Medalist; Mentored 12 AITA Top-50 players; Serve & Tactics Specialist',
        photo_url: null,
        address: 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
        updated_at: now,
      },
    ],
    training_programmes: [
      {
        id: 1,
        code: 'PROG-3DAY',
        title: '3 Days / Week Monthly Training',
        level: 'BEGINNER',
        age_group: '6+ Years & Adults',
        sessions_per_week: 3,
        monthly_fee: 2500,
        description: 'Structured 3 days per week court sessions covering grip fundamentals, rally consistency, serve accuracy, and footwork drills.',
        is_active: 1,
        created_at: now,
      },
      {
        id: 2,
        code: 'PROG-5DAY',
        title: '5 Days / Week Monthly Training',
        level: 'INTERMEDIATE',
        age_group: '8+ Years & Competitive',
        sessions_per_week: 5,
        monthly_fee: 3000,
        description: 'Intensive 5 days per week coaching batch with topspin mastery, directional drills, tactical point play, and match fitness.',
        is_active: 1,
        created_at: now,
      },
      {
        id: 3,
        code: 'PROG-JUNIOR',
        title: 'Junior Aces Foundation',
        level: 'BEGINNER',
        age_group: '6 - 12 Years',
        sessions_per_week: 3,
        monthly_fee: 2500,
        description: 'Hand-eye coordination, movement balance, basic groundstrokes, and rules built on a supportive 3 days/week schedule.',
        is_active: 1,
        created_at: now,
      },
      {
        id: 4,
        code: 'PROG-COMP',
        title: 'Competitive Match Squad',
        level: 'ADVANCED',
        age_group: '11 - 18+ Years',
        sessions_per_week: 5,
        monthly_fee: 3000,
        description: 'High-volume 5 days/week tournament preparation with video feedback, serve optimization, and weekend practice sets.',
        is_active: 1,
        created_at: now,
      },
    ],
    fee_plans: [
      {
        id: 1,
        plan_name: '3 Days / Week Monthly Plan',
        programme_id: 1,
        days_per_week: 3,
        billing_cycle: 'MONTHLY',
        amount: 2500,
        features: '3 coaching sessions every week · Group drills & stroke mechanics · Monthly attendance tracking · Verified digital PDF receipt',
        is_popular: 0,
        is_active: 1,
        created_at: now,
      },
      {
        id: 2,
        plan_name: '5 Days / Week Monthly Plan',
        programme_id: 2,
        days_per_week: 5,
        billing_cycle: 'MONTHLY',
        amount: 3000,
        features: '5 coaching sessions every week · Intensive match play & conditioning · Coach progress ratings & notes · Verified digital PDF receipt',
        is_popular: 1,
        is_active: 1,
        created_at: now,
      },
    ],
    students: [
      {
        id: 1,
        user_id: 7,
        student_code: 'PAT-2025-1001',
        assigned_coach_id: 1,
        programme_id: 2,
        fee_plan_id: 2,
        joining_date: '2025-01-10',
        status: 'ACTIVE',
        created_at: now,
      },
      {
        id: 2,
        user_id: 8,
        student_code: 'PAT-2025-1002',
        assigned_coach_id: 2,
        programme_id: 1,
        fee_plan_id: 1,
        joining_date: '2025-02-01',
        status: 'ACTIVE',
        created_at: now,
      },
      {
        id: 3,
        user_id: 9,
        student_code: 'PAT-2025-1003',
        assigned_coach_id: 1,
        programme_id: 1,
        fee_plan_id: 1,
        joining_date: '2025-02-15',
        status: 'ACTIVE',
        created_at: now,
      },
    ],
    student_profiles: [
      {
        id: 1,
        student_id: 1,
        dob: '2009-05-14',
        gender: 'MALE',
        address: 'DLF Phase 4, Gurugram',
        emergency_contact: '9876500001 (Father)',
        gmail: 'aarav.sharma@gmail.com',
        photo_url: null,
        dominant_hand: 'RIGHT',
        updated_at: now,
      },
      {
        id: 2,
        student_id: 2,
        dob: '2011-08-22',
        gender: 'FEMALE',
        address: 'Sushant Lok 1, Gurugram',
        emergency_contact: '9876500002 (Mother)',
        gmail: 'ananya.verma@gmail.com',
        photo_url: null,
        dominant_hand: 'RIGHT',
        updated_at: now,
      },
      {
        id: 3,
        student_id: 3,
        dob: '2013-11-03',
        gender: 'MALE',
        address: 'Sector 21, Gurugram',
        emergency_contact: '9876500003 (Father)',
        gmail: 'rohan.mehta@gmail.com',
        photo_url: null,
        dominant_hand: 'LEFT',
        updated_at: now,
      },
    ],
    training_slots: [
      {
        id: 1,
        slot_code: 'SLT-MWFS-1',
        title: 'Beginner Batch',
        coach_id: 1,
        programme_id: 1,
        court_name: 'Court 1',
        available_days: 'Mon, Wed, Fri, Sun',
        start_time: '15:00',
        end_time: '16:00',
        max_capacity: 10,
        is_active: 1,
        created_at: now,
      },
      {
        id: 2,
        slot_code: 'SLT-MWFS-2',
        title: 'Intermediate Batch',
        coach_id: 2,
        programme_id: 2,
        court_name: 'Court 2',
        available_days: 'Mon, Wed, Fri, Sun',
        start_time: '15:45',
        end_time: '16:45',
        max_capacity: 10,
        is_active: 1,
        created_at: now,
      },
      {
        id: 3,
        slot_code: 'SLT-MWFS-3',
        title: 'Advanced Batch',
        coach_id: 1,
        programme_id: 4,
        court_name: 'Court 1',
        available_days: 'Mon, Wed, Fri, Sun',
        start_time: '16:30',
        end_time: '17:30',
        max_capacity: 8,
        is_active: 1,
        created_at: now,
      },
      {
        id: 4,
        slot_code: 'SLT-MWFS-4',
        title: 'Intermediate & Advanced Batch',
        coach_id: 2,
        programme_id: 4,
        court_name: 'Court 2',
        available_days: 'Mon, Wed, Fri, Sun',
        start_time: '17:00',
        end_time: '18:00',
        max_capacity: 8,
        is_active: 1,
        created_at: now,
      },
      {
        id: 5,
        slot_code: 'SLT-TT-1',
        title: 'Tue & Thu Combined Batch',
        coach_id: 1,
        programme_id: 1,
        court_name: 'Court 1',
        available_days: 'Tue, Thu',
        start_time: '15:00',
        end_time: '16:00',
        max_capacity: 10,
        is_active: 1,
        created_at: now,
      },
      {
        id: 6,
        slot_code: 'SLT-SS-1',
        title: 'Adults Batch',
        coach_id: 2,
        programme_id: 1,
        court_name: 'Court 2',
        available_days: 'Sat, Sun',
        start_time: '15:00',
        end_time: '16:00',
        max_capacity: 10,
        is_active: 1,
        created_at: now,
      },
    ],
    slot_bookings: [
      {
        id: 1,
        slot_id: 1,
        student_id: 1,
        booking_date: todayOffset(0),
        status: 'APPROVED',
        remarks: 'Regular 5-Day Morning Batch',
        approved_by: 1,
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        slot_id: 2,
        student_id: 2,
        booking_date: todayOffset(0),
        status: 'APPROVED',
        remarks: '3-Day Match Tactics',
        approved_by: 2,
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        slot_id: 3,
        student_id: 3,
        booking_date: todayOffset(1),
        status: 'PENDING',
        remarks: 'Evening foundation booking request',
        approved_by: null,
        created_at: now,
        updated_at: now,
      },
    ],
    attendance: [
      {
        id: 1,
        student_id: 1,
        slot_id: 1,
        coach_id: 1,
        attendance_date: todayOffset(-2),
        status: 'PRESENT',
        notes: 'Sharp first-serve consistency',
        marked_by: 1,
        created_at: now,
      },
      {
        id: 2,
        student_id: 1,
        slot_id: 1,
        coach_id: 1,
        attendance_date: todayOffset(-1),
        status: 'PRESENT',
        notes: 'Completed 100 cross-court drills',
        marked_by: 1,
        created_at: now,
      },
      {
        id: 3,
        student_id: 2,
        slot_id: 2,
        coach_id: 2,
        attendance_date: todayOffset(-1),
        status: 'PRESENT',
        notes: 'Strong backhand slice improvement',
        marked_by: 2,
        created_at: now,
      },
      {
        id: 4,
        student_id: 3,
        slot_id: 3,
        coach_id: 1,
        attendance_date: todayOffset(-1),
        status: 'LATE',
        notes: 'Arrived 10 mins late',
        marked_by: 1,
        created_at: now,
      },
    ],
    payments: [
      {
        id: 1,
        transaction_id: 'PATXN-20250201-001',
        student_id: 1,
        fee_plan_id: 2,
        amount: 3000,
        payment_method: 'UPI',
        upi_id: '8506077343@fam',
        gateway_order_id: 'order_sample_001',
        gateway_payment_id: 'pay_sample_001',
        gateway_signature: 'verified_seed',
        payment_status: 'SUCCESS',
        is_offline: 0,
        recorded_by: 7,
        billing_month: billingMonth,
        notes: '5 Days / Week Monthly Fee (₹3,000)',
        paid_at: now,
        created_at: now,
      },
      {
        id: 2,
        transaction_id: 'PATXN-20250205-002',
        student_id: 2,
        fee_plan_id: 1,
        amount: 2500,
        payment_method: 'GPAY',
        upi_id: '8506077343@fam',
        gateway_order_id: 'order_sample_002',
        gateway_payment_id: 'pay_sample_002',
        gateway_signature: 'verified_seed',
        payment_status: 'SUCCESS',
        is_offline: 0,
        recorded_by: 8,
        billing_month: billingMonth,
        notes: '3 Days / Week Monthly Fee (₹2,500)',
        paid_at: now,
        created_at: now,
      },
      {
        id: 3,
        transaction_id: 'PATXN-20250210-003',
        student_id: 3,
        fee_plan_id: 1,
        amount: 2500,
        payment_method: 'CASH',
        upi_id: null,
        gateway_order_id: null,
        gateway_payment_id: null,
        gateway_signature: null,
        payment_status: 'PENDING',
        is_offline: 1,
        recorded_by: 1,
        billing_month: billingMonth,
        notes: 'Pending 3 Days / Week Monthly Fee (₹2,500)',
        paid_at: null,
        created_at: now,
      },
    ],
    payment_receipts: [
      {
        id: 1,
        receipt_number: 'RCP-PAT-2025-0001',
        payment_id: 1,
        student_id: 1,
        coach_name: 'Parveen',
        amount: 3000,
        pdf_path: '/receipts/RCP-PAT-2025-0001.pdf',
        issued_at: now,
      },
      {
        id: 2,
        receipt_number: 'RCP-PAT-2025-0002',
        payment_id: 2,
        student_id: 2,
        coach_name: 'Vinod',
        amount: 2500,
        pdf_path: '/receipts/RCP-PAT-2025-0002.pdf',
        issued_at: now,
      },
    ],
    student_progress: [
      {
        id: 1,
        student_id: 1,
        coach_id: 1,
        assessment_date: todayOffset(0),
        forehand_rating: 9,
        backhand_rating: 8,
        serve_rating: 9,
        footwork_rating: 8,
        stamina_rating: 9,
        training_notes: 'Tournament-ready topspin forehand. Focus on second serve kick placement during 5-day sessions.',
        created_at: now,
      },
      {
        id: 2,
        student_id: 2,
        coach_id: 2,
        assessment_date: todayOffset(0),
        forehand_rating: 7,
        backhand_rating: 7,
        serve_rating: 6,
        footwork_rating: 8,
        stamina_rating: 7,
        training_notes: 'Good footwork recovery. Aim for higher net clearance on cross-court backhands.',
        created_at: now,
      },
      {
        id: 3,
        student_id: 3,
        coach_id: 1,
        assessment_date: todayOffset(0),
        forehand_rating: 6,
        backhand_rating: 5,
        serve_rating: 5,
        footwork_rating: 7,
        stamina_rating: 7,
        training_notes: 'Strong enthusiasm and movement. Working on continental grip for serves and volleys.',
        created_at: now,
      },
    ],
    notifications: [
      {
        id: 1,
        user_id: 1,
        title: 'PRO ACE TENNIS ACADEMY Ready',
        message: 'Academy database initialized with 6 coaches and 3-day (₹2,500/mo) & 5-day (₹3,000/mo) fee plans.',
        type: 'ANNOUNCEMENT',
        is_read: 0,
        created_at: now,
      },
      {
        id: 2,
        user_id: 7,
        title: 'Payment Verified & Receipt Ready',
        message: 'Your 5 Days/Week monthly fee of ₹3,000.00 is confirmed. Receipt RCP-PAT-2025-0001 is ready.',
        type: 'PAYMENT',
        is_read: 0,
        created_at: now,
      },
      {
        id: 3,
        user_id: 9,
        title: 'Pending Fee Reminder',
        message: 'Monthly fee of ₹2,500.00 (3 Days/Week plan) is pending. Pay via UPI 8506077343@fam.',
        type: 'FEE_DUE',
        is_read: 0,
        created_at: now,
      },
    ],
    activity_logs: [
      {
        id: 1,
        user_id: 1,
        actor_name: 'Parveen',
        actor_role: 'super_admin',
        action: 'SYSTEM_INITIALIZED',
        entity_type: 'system',
        entity_id: '1',
        details: 'Initialized 16-table academy store with ₹2,500 (3-day) and ₹3,000 (5-day) monthly fee plans.',
        ip_address: '127.0.0.1',
        created_at: now,
      },
    ],
  };
}

let dbCache: AcademyDatabase | null = null;

export function getDb(): AcademyDatabase {
  if (dbCache) return dbCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      dbCache = JSON.parse(raw) as AcademyDatabase;
      // Keep only Parveen Kumar (PTA-001) and Vinod (PTA-002) among default seeded coaches
      const retiredCodes = new Set(['C-AMAN', 'C-PARDEEP', 'C-AKASH', 'C-SAGAR']);
      const retiredCoachIds = new Set<number>();
      const retiredUserIds = new Set<number>();
      let migrated = false;

      for (const c of dbCache.coaches || []) {
        if (retiredCodes.has(c.coach_code)) {
          retiredCoachIds.add(c.id);
          retiredUserIds.add(c.user_id);
        }
      }

      if (retiredCoachIds.size > 0) {
        dbCache.coaches = dbCache.coaches.filter((c) => !retiredCoachIds.has(c.id));
        dbCache.coach_profiles = dbCache.coach_profiles.filter((cp) => !retiredCoachIds.has(cp.coach_id));
        dbCache.users = dbCache.users.filter((u) => !retiredUserIds.has(u.id));
        // Reassign foreign keys cleanly to Parveen (1) / Vinod (2)
        for (const st of dbCache.students || []) {
          if (st.assigned_coach_id && retiredCoachIds.has(st.assigned_coach_id)) {
            st.assigned_coach_id = 1;
          }
        }
        for (const sl of dbCache.training_slots || []) {
          if (retiredCoachIds.has(sl.coach_id)) {
            sl.coach_id = sl.id % 2 === 0 ? 2 : 1;
          }
        }
        for (const a of dbCache.attendance || []) {
          if (a.coach_id && retiredCoachIds.has(a.coach_id)) a.coach_id = 1;
          if (retiredUserIds.has(a.marked_by)) a.marked_by = 1;
        }
        for (const p of dbCache.student_progress || []) {
          if (retiredCoachIds.has(p.coach_id)) p.coach_id = 1;
        }
        migrated = true;
      }

      // Sync Parveen Kumar (PTA-001) and Vinod (PTA-002) metadata matching ID cards
      for (const coach of dbCache.coaches || []) {
        if (coach.id === 1 || coach.coach_code === 'HC-PARVEEN' || coach.coach_code === 'PTA-001') {
          if (coach.coach_code !== 'PTA-001') {
            coach.coach_code = 'PTA-001';
            migrated = true;
          }
          if (coach.post !== 'Head Coach / Super Admin') {
            coach.post = 'Head Coach / Super Admin';
            migrated = true;
          }
          if (typeof coach.age !== 'number' || !Number.isFinite(coach.age) || coach.age <= 0) {
            coach.age = 38;
            migrated = true;
          }
          const u = dbCache.users.find((x) => x.id === coach.user_id);
          if (u && u.full_name === 'Parveen') {
            u.full_name = 'Parveen Kumar';
            migrated = true;
          }
          const cp = dbCache.coach_profiles.find((x) => x.coach_id === coach.id);
          if (cp && cp.gmail === 'parveen@proacetennis.com') {
            cp.gmail = 'parveendeveloper1@gmail.com';
            cp.bio =
              'I am a passionate Tennis Coach dedicated to helping players improve their skills, build confidence and achieve their goals. With professional training and a player-centric approach, I aim to bring out the best in every athlete.';
            cp.achievements =
              'Trained 100+ Students; Coached at National Level Tournaments; Expert in Modern Tennis Techniques';
            migrated = true;
          }
        } else if (coach.id === 2 || coach.coach_code === 'C-VINOD' || coach.coach_code === 'PTA-002') {
          if (coach.coach_code !== 'PTA-002') {
            coach.coach_code = 'PTA-002';
            migrated = true;
          }
          if (!coach.post) {
            coach.post = 'Senior Tennis Coach';
            migrated = true;
          }
          if (typeof coach.age !== 'number' || !Number.isFinite(coach.age) || coach.age <= 0) {
            coach.age = 34;
            migrated = true;
          }
        } else {
          if (typeof coach.age !== 'number' || !Number.isFinite(coach.age) || coach.age <= 0) {
            coach.age = 30;
            migrated = true;
          }
          if (!coach.post) {
            coach.post = coach.is_head_coach ? 'Head Coach / Super Admin' : 'Tennis Coach';
            migrated = true;
          }
        }
      }

      for (const cp of dbCache.coach_profiles || []) {
        if (
          !cp.address ||
          cp.address === 'Gurugram, Haryana' ||
          cp.address === 'Pro Ace Tennis Academy, Gurugram' ||
          cp.address.includes('Sector 14 Sports Complex')
        ) {
          cp.address = 'Microtech Greenburg, Sector 86, Gurugram, Haryana';
          migrated = true;
        }
      }

      // Replace old default slot schedule with updated academy batches
      const oldSlotCodes = new Set(['SLT-M1', 'SLT-M2', 'SLT-E1', 'SLT-E2', 'SLT-E3', 'SLT-E4']);
      if ((dbCache.training_slots || []).some((sl) => oldSlotCodes.has(sl.slot_code))) {
        const nowIso = new Date().toISOString();
        const customSlots = (dbCache.training_slots || []).filter((sl) => !oldSlotCodes.has(sl.slot_code));
        const newDefaultSlots: DbSlot[] = [
          {
            id: 1,
            slot_code: 'SLT-MWFS-1',
            title: 'Beginner Batch',
            coach_id: 1,
            programme_id: 1,
            court_name: 'Court 1',
            available_days: 'Mon, Wed, Fri, Sun',
            start_time: '15:00',
            end_time: '16:00',
            max_capacity: 10,
            is_active: 1,
            created_at: nowIso,
          },
          {
            id: 2,
            slot_code: 'SLT-MWFS-2',
            title: 'Intermediate Batch',
            coach_id: 2,
            programme_id: 2,
            court_name: 'Court 2',
            available_days: 'Mon, Wed, Fri, Sun',
            start_time: '15:45',
            end_time: '16:45',
            max_capacity: 10,
            is_active: 1,
            created_at: nowIso,
          },
          {
            id: 3,
            slot_code: 'SLT-MWFS-3',
            title: 'Advanced Batch',
            coach_id: 1,
            programme_id: 4,
            court_name: 'Court 1',
            available_days: 'Mon, Wed, Fri, Sun',
            start_time: '16:30',
            end_time: '17:30',
            max_capacity: 8,
            is_active: 1,
            created_at: nowIso,
          },
          {
            id: 4,
            slot_code: 'SLT-MWFS-4',
            title: 'Intermediate & Advanced Batch',
            coach_id: 2,
            programme_id: 4,
            court_name: 'Court 2',
            available_days: 'Mon, Wed, Fri, Sun',
            start_time: '17:00',
            end_time: '18:00',
            max_capacity: 8,
            is_active: 1,
            created_at: nowIso,
          },
          {
            id: 5,
            slot_code: 'SLT-TT-1',
            title: 'Tue & Thu Combined Batch',
            coach_id: 1,
            programme_id: 1,
            court_name: 'Court 1',
            available_days: 'Tue, Thu',
            start_time: '15:00',
            end_time: '16:00',
            max_capacity: 10,
            is_active: 1,
            created_at: nowIso,
          },
          {
            id: 6,
            slot_code: 'SLT-SS-1',
            title: 'Adults Batch',
            coach_id: 2,
            programme_id: 1,
            court_name: 'Court 2',
            available_days: 'Sat, Sun',
            start_time: '15:00',
            end_time: '16:00',
            max_capacity: 10,
            is_active: 1,
            created_at: nowIso,
          },
        ];
        dbCache.training_slots = [...newDefaultSlots, ...customSlots];
        migrated = true;
      }

      if (migrated) {
        saveDb();
      }
      return dbCache;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  dbCache = seedDatabase();
  saveDb();
  return dbCache;
}

export function saveDb(): void {
  if (!dbCache) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function nextId(rows: Array<{ id: number }>): number {
  if (!rows.length) return 1;
  return Math.max(...rows.map((r) => Number(r.id) || 0)) + 1;
}

export function logActivity(entry: {
  userId?: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType?: string | null;
  entityId?: string | number | null;
  details: string;
  ip?: string;
}): void {
  const db = getDb();
  db.activity_logs.unshift({
    id: nextId(db.activity_logs),
    user_id: entry.userId ?? null,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    entity_type: entry.entityType ?? null,
    entity_id: entry.entityId !== undefined && entry.entityId !== null ? String(entry.entityId) : null,
    details: entry.details,
    ip_address: entry.ip || '127.0.0.1',
    created_at: nowIso(),
  });
  if (db.activity_logs.length > 300) {
    db.activity_logs.length = 300;
  }
  saveDb();
}

export function addNotification(
  userId: number | null | undefined,
  title: string,
  message: string,
  type: DbNotification['type'] = 'ANNOUNCEMENT'
): void {
  if (!userId) return;
  const db = getDb();
  db.notifications.unshift({
    id: nextId(db.notifications),
    user_id: userId,
    title,
    message,
    type,
    is_read: 0,
    created_at: nowIso(),
  });
  saveDb();
}

export function notifyAdmins(
  title: string,
  message: string,
  type: DbNotification['type'] = 'ANNOUNCEMENT'
): void {
  const db = getDb();
  db.users
    .filter((u) => (u.role === 'super_admin' || u.role === 'admin') && u.is_active === 1)
    .forEach((u) => addNotification(u.id, title, message, type));
}
