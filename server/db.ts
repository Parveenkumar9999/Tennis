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

const PARVEEN_COACH_PHOTO = '/assets/aistudio/1786934228549_3e67527d.png';

interface PdfStudentSeed {
  name: string;
  flat: string;
  gender: 'MALE' | 'FEMALE';
  mobile: string;
  batchTime: string;
  slotId: number;
}

const PDF_TENNIS_STUDENTS: PdfStudentSeed[] = [
  // Batch 1: 3:00 - 4:00 PM
  { name: 'Aruhi', flat: 'I-602', gender: 'FEMALE', mobile: '8527335643', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Atiksh', flat: 'D-404', gender: 'MALE', mobile: '7678396614', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Avyukt', flat: 'G-701', gender: 'FEMALE', mobile: '9999065958', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Dhariya', flat: 'F-503', gender: 'FEMALE', mobile: '9810733058', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Invaan', flat: 'N-401', gender: 'MALE', mobile: '9899149980', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Kian', flat: 'K-703', gender: 'MALE', mobile: '8168825005', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Krish', flat: 'C-1104', gender: 'MALE', mobile: '9891901826', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Pranjal', flat: 'F-501', gender: 'MALE', mobile: '8454893767', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  { name: 'Tarush', flat: 'D-703', gender: 'MALE', mobile: '9466314317', batchTime: '3:00 - 4:00 PM', slotId: 1 },
  // Batch 2: 3:45 - 4:45 PM
  { name: 'Atarv Singh', flat: 'J-603', gender: 'MALE', mobile: '8210063025', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Arana', flat: 'J-902', gender: 'FEMALE', mobile: '9958310199', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Atarv Gupta', flat: 'F-302', gender: 'MALE', mobile: '7291847767', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Prioska', flat: 'M-201', gender: 'FEMALE', mobile: '9999288232', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Khwaish', flat: 'C-203', gender: 'FEMALE', mobile: '9599149519', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Ardya', flat: 'G-804', gender: 'FEMALE', mobile: '8826094867', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Adwita', flat: 'B-401', gender: 'FEMALE', mobile: '9013844358', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  { name: 'Avyukt', flat: 'B-401', gender: 'MALE', mobile: '9013844358', batchTime: '3:45 - 4:45 PM', slotId: 2 },
  // Batch 3: 4:30 - 5:30 PM
  { name: 'Kiaan Joshi', flat: 'N-101', gender: 'MALE', mobile: '8800700299', batchTime: '4:30 - 5:30 PM', slotId: 3 },
  { name: 'Adwita', flat: 'A-1301', gender: 'FEMALE', mobile: '8527058000', batchTime: '4:30 - 5:30 PM', slotId: 3 },
  { name: 'Kostubh', flat: 'M-501', gender: 'MALE', mobile: '9899014337', batchTime: '4:30 - 5:30 PM', slotId: 3 },
  { name: 'Prashi', flat: 'L-1102', gender: 'FEMALE', mobile: '8307228811', batchTime: '4:30 - 5:30 PM', slotId: 3 },
  { name: 'Vedensh', flat: 'C-303', gender: 'MALE', mobile: '9654939866', batchTime: '4:30 - 5:30 PM', slotId: 3 },
  { name: 'Vivan', flat: 'C-1203', gender: 'MALE', mobile: '9971880506', batchTime: '4:30 - 5:30 PM', slotId: 3 },
  // Batch 4: 5:00 - 6:00 PM (duplicate Arav L-1202 merged with 5:20 - 6:10 PM)
  { name: 'Arav', flat: 'L-1202', gender: 'MALE', mobile: '9582097665', batchTime: '5:00 - 6:00 PM / 5:20 - 6:10 PM', slotId: 4 },
  { name: 'Divyan', flat: 'B-301', gender: 'MALE', mobile: '9167240192', batchTime: '5:00 - 6:00 PM', slotId: 4 },
  { name: 'Naviya', flat: 'C-103', gender: 'FEMALE', mobile: '9049327207', batchTime: '5:00 - 6:00 PM', slotId: 4 },
  { name: 'Avika', flat: 'L-804', gender: 'FEMALE', mobile: '9810386975', batchTime: '5:00 - 6:00 PM', slotId: 4 },
  { name: 'Meher', flat: '', gender: 'FEMALE', mobile: '9971831745', batchTime: '5:00 - 6:00 PM', slotId: 4 },
  { name: 'Mihir', flat: '', gender: 'MALE', mobile: '9971831745', batchTime: '5:00 - 6:00 PM', slotId: 4 },
  { name: 'Shivay', flat: 'D-404', gender: 'MALE', mobile: '7678396614', batchTime: '5:00 - 6:00 PM', slotId: 4 },
];

function buildPdfStudentsData(
  startUserId: number,
  pwHash: () => string,
  now: string,
  headCoachId: number
): {
  users: DbUser[];
  students: DbStudent[];
  student_profiles: DbStudentProfile[];
  slot_bookings: DbSlotBooking[];
} {
  const users: DbUser[] = [];
  const students: DbStudent[] = [];
  const student_profiles: DbStudentProfile[] = [];
  const slot_bookings: DbSlotBooking[] = [];
  const today = todayOffset(0);

  PDF_TENNIS_STUDENTS.forEach((entry, idx) => {
    const seq = idx + 1;
    const userId = startUserId + idx;
    const studentId = seq;
    const code = `PAT-2025-${1000 + seq}`;
    const nameSlug = entry.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const flatSlug = entry.flat ? entry.flat.toLowerCase().replace(/[^a-z0-9]+/g, '') : `s${seq}`;
    const email = `${nameSlug}.${flatSlug}@proacetennis.com`;
    const address = entry.flat
      ? `Flat ${entry.flat} · Batch ${entry.batchTime}`
      : `Batch ${entry.batchTime}`;

    users.push({
      id: userId,
      account_uid: code,
      full_name: entry.name,
      email,
      mobile: entry.mobile,
      password_hash: pwHash(),
      role: 'student',
      permissions: { book_slots: true, pay_fees: true },
      is_active: 1,
      last_login: null,
      created_at: now,
      updated_at: now,
    });

    students.push({
      id: studentId,
      user_id: userId,
      student_code: code,
      assigned_coach_id: headCoachId,
      programme_id: 1,
      fee_plan_id: 1,
      joining_date: today,
      status: 'ACTIVE',
      created_at: now,
    });

    student_profiles.push({
      id: studentId,
      student_id: studentId,
      dob: null,
      gender: entry.gender,
      address,
      emergency_contact: entry.mobile,
      gmail: email,
      photo_url: null,
      dominant_hand: 'RIGHT',
      updated_at: now,
    });

    slot_bookings.push({
      id: seq,
      slot_id: entry.slotId,
      student_id: studentId,
      booking_date: today,
      status: 'APPROVED',
      remarks: entry.flat ? `Batch ${entry.batchTime} · Flat ${entry.flat}` : `Batch ${entry.batchTime}`,
      approved_by: 1,
      created_at: now,
      updated_at: now,
    });
  });

  return { users, students, student_profiles, slot_bookings };
}

function seedDatabase(): AcademyDatabase {
  const defaultPassword = process.env.DEFAULT_SEED_PASSWORD || 'ProAce@2025';
  const pwHash = () => hashPassword(defaultPassword);
  const now = nowIso();
  const pdfRoster = buildPdfStudentsData(7, pwHash, now, 1);

  return {
    users: [
      {
        id: 1,
        account_uid: 'ADM-001',
        full_name: 'Parveen Kumar',
        email: 'parveen@proacetennis.com',
        mobile: '99117 47408',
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
      ...pdfRoster.users,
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
        contact_number: '99117 47408',
        bio: 'I am a passionate Tennis Coach dedicated to helping players improve their skills, build confidence and achieve their goals. With professional training and a player-centric approach, I aim to bring out the best in every athlete.',
        achievements: 'Trained 100+ Students; Coached at National Level Tournaments; Expert in Modern Tennis Techniques',
        photo_url: PARVEEN_COACH_PHOTO,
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
    students: pdfRoster.students,
    student_profiles: pdfRoster.student_profiles,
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
    slot_bookings: pdfRoster.slot_bookings,
    attendance: [],
    payments: [],
    payment_receipts: [],
    student_progress: [],
    notifications: [
      {
        id: 1,
        user_id: 1,
        title: 'PRO ACE TENNIS ACADEMY Ready',
        message: 'All 30 students from the academy list have been added under Head Coach Parveen Kumar.',
        type: 'ANNOUNCEMENT',
        is_read: 0,
        created_at: now,
      },
    ],
    activity_logs: [
      {
        id: 1,
        user_id: 1,
        actor_name: 'Parveen Kumar',
        actor_role: 'super_admin',
        action: 'PDF_ROSTER_IMPORTED_V1',
        entity_type: 'students',
        entity_id: '30',
        details: 'Imported 30 students from TENNIS STUDENTS PDF under Parveen Kumar and removed old demo students.',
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
          if (u && (!u.mobile || u.mobile === '8506077343')) {
            u.mobile = '99117 47408';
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
          if (cp && (!cp.contact_number || cp.contact_number === '8506077343')) {
            cp.contact_number = '99117 47408';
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

      // Apply Parveen Kumar's new coach photo
      const headCoach = (dbCache.coaches || []).find(
        (c) => c.id === 1 || c.coach_code === 'PTA-001' || c.is_head_coach === 1
      );
      if (headCoach) {
        const cp = (dbCache.coach_profiles || []).find((x) => x.coach_id === headCoach.id);
        if (
          cp &&
          cp.photo_url !== PARVEEN_COACH_PHOTO &&
          (!cp.photo_url || cp.photo_url.includes('coach_parveen_portrait'))
        ) {
          cp.photo_url = PARVEEN_COACH_PHOTO;
          cp.updated_at = nowIso();
          migrated = true;
        }
      }

      // Clear removed UPI ID (8506077343@fam) from stored payments & notifications
      for (const p of dbCache.payments || []) {
        if (p.upi_id === '8506077343@fam') {
          p.upi_id = null;
          migrated = true;
        }
      }
      for (const n of dbCache.notifications || []) {
        if (n.message && n.message.includes('8506077343@fam')) {
          n.message = n.message.replace(/\s*Pay via UPI 8506077343@fam\.?/gi, '').trim();
          migrated = true;
        }
      }

      // One-time import: remove all old students & load the 30 students from TENNIS_STUDENTS_82fd5edd.pdf under Parveen Kumar
      const alreadyImported = (dbCache.activity_logs || []).some(
        (log) => log.action === 'PDF_ROSTER_IMPORTED_V1'
      );
      if (!alreadyImported) {
        const nowStamp = nowIso();
        const defaultPassword = process.env.DEFAULT_SEED_PASSWORD || 'ProAce@2025';
        const pwHash = () => hashPassword(defaultPassword);
        const headCoachId = headCoach?.id || 1;

        const oldStudentUserIds = new Set<number>([
          ...(dbCache.students || []).map((s) => s.user_id),
          ...(dbCache.users || []).filter((u) => u.role === 'student').map((u) => u.id),
        ]);

        // Keep all non-student accounts (Parveen Kumar, Vinod, any admins/coaches)
        dbCache.users = (dbCache.users || []).filter((u) => !oldStudentUserIds.has(u.id));
        dbCache.notifications = (dbCache.notifications || []).filter(
          (n) => !oldStudentUserIds.has(n.user_id)
        );
        dbCache.students = [];
        dbCache.student_profiles = [];
        dbCache.slot_bookings = [];
        dbCache.attendance = [];
        dbCache.payments = [];
        dbCache.payment_receipts = [];
        dbCache.student_progress = [];

        const maxUserId = dbCache.users.reduce((m, u) => Math.max(m, Number(u.id) || 0), 0);
        const pdfRoster = buildPdfStudentsData(maxUserId + 1, pwHash, nowStamp, headCoachId);

        dbCache.users.push(...pdfRoster.users);
        dbCache.students = pdfRoster.students;
        dbCache.student_profiles = pdfRoster.student_profiles;
        dbCache.slot_bookings = pdfRoster.slot_bookings;

        dbCache.activity_logs.unshift({
          id: nextId(dbCache.activity_logs || []),
          user_id: 1,
          actor_name: 'Parveen Kumar',
          actor_role: 'super_admin',
          action: 'PDF_ROSTER_IMPORTED_V1',
          entity_type: 'students',
          entity_id: String(pdfRoster.students.length),
          details: `Removed previous students and imported ${pdfRoster.students.length} students from TENNIS STUDENTS PDF under Parveen Kumar.`,
          ip_address: '127.0.0.1',
          created_at: nowStamp,
        });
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
