import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import * as XLSX from 'xlsx';
import {
  ALLOWED_TABLES,
  type AcademyDatabase,
  addNotification,
  getDb,
  hashPassword,
  logActivity,
  nextId,
  notifyAdmins,
  saveDb,
  verifyPassword,
} from './server/db.ts';
import { generateReceiptPDF, resolveReceiptPath } from './server/pdfReceipt.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const PAYMENT_MODE = process.env.PAYMENT_MODE || 'sandbox';
const ACADEMY_UPI = process.env.ACADEMY_UPI_ID || '';
const RZP_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_sandbox';
const RZP_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  id: number;
  role: string;
  account_uid: string;
  exp: number;
}

interface AuthedUser {
  id: number;
  account_uid: string;
  full_name: string;
  email: string;
  mobile: string;
  role: 'super_admin' | 'admin' | 'coach' | 'student';
  permissions: Record<string, boolean>;
  is_active: number;
  coach_id: number | null;
  is_head_coach: number;
  can_view_payments: number;
  student_id: number | null;
  student_code: string | null;
  assigned_coach_id: number | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

function signToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function buildAuthedUser(userId: number): AuthedUser | null {
  const db = getDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u || !u.is_active) return null;
  const coach = db.coaches.find((c) => c.user_id === u.id) || null;
  const student = db.students.find((s) => s.user_id === u.id) || null;
  return {
    id: u.id,
    account_uid: u.account_uid,
    full_name: u.full_name,
    email: u.email,
    mobile: u.mobile,
    role: u.role,
    permissions: u.permissions || {},
    is_active: u.is_active,
    coach_id: coach ? coach.id : null,
    is_head_coach: coach ? coach.is_head_coach : 0,
    can_view_payments: coach ? coach.can_view_payments : 0,
    student_id: student ? student.id : null,
    student_code: student ? student.student_code : null,
    assigned_coach_id: student ? student.assigned_coach_id : null,
  };
}

function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  const authed = buildAuthedUser(decoded.id);
  if (!authed) {
    res.status(403).json({ error: 'Account inactive or not found' });
    return;
  }
  req.user = authed;
  next();
}

function authorizeRoles(...roles: Array<AuthedUser['role']>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (req.user.role === 'super_admin' || roles.includes(req.user.role)) {
      next();
      return;
    }
    res.status(403).json({ error: 'Insufficient role permissions' });
  };
}

function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin (Parveen) access required' });
    return;
  }
  next();
}

function sanitizeImageUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed) && trimmed.length < 3 * 1024 * 1024) {
    return trimmed;
  }
  return null;
}

function getCoachName(db: AcademyDatabase, coachId: number | null): string {
  if (!coachId) return 'Parveen';
  const c = db.coaches.find((x) => x.id === coachId);
  if (!c) return 'Parveen';
  return db.users.find((u) => u.id === c.user_id)?.full_name || 'Parveen';
}

function getUserName(db: AcademyDatabase, userId: number | null): string {
  if (!userId) return 'System';
  return db.users.find((u) => u.id === userId)?.full_name || 'System';
}

async function startServer() {
  // Ensure database initialized at startup
  getDb();

  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', academy: 'PRO ACE TENNIS ACADEMY', upi: ACADEMY_UPI });
  });

  // ============================================================================
  // PUBLIC ROUTES
  // ============================================================================
  app.get('/api/public/overview', (_req, res) => {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);

    const coaches = db.coaches
      .filter((c) => c.status === 'ACTIVE')
      .map((c) => {
        const u = db.users.find((x) => x.id === c.user_id);
        const cp = db.coach_profiles.find((x) => x.coach_id === c.id);
        return {
          id: c.id,
          coach_code: c.coach_code,
          is_head_coach: c.is_head_coach,
          specialization: c.specialization,
          experience_years: c.experience_years,
          age: c.age,
          post: c.post,
          certification: c.certification,
          status: c.status,
          full_name: u?.full_name || 'Coach',
          bio: cp?.bio || '',
          achievements: cp?.achievements || '',
          photo_url: cp?.photo_url || null,
          contact_number: cp?.contact_number || u?.mobile || '',
          gmail: cp?.gmail || u?.email || '',
        };
      })
      .sort((a, b) => b.is_head_coach - a.is_head_coach || a.id - b.id);

    const programmes = db.training_programmes.filter((p) => p.is_active === 1);
    const feePlans = db.fee_plans
      .filter((fp) => fp.is_active === 1)
      .map((fp) => ({
        ...fp,
        programme_title: db.training_programmes.find((p) => p.id === fp.programme_id)?.title || '',
      }))
      .sort((a, b) => a.amount - b.amount);

    const slots = db.training_slots
      .filter((s) => s.is_active === 1)
      .map((s) => ({
        ...s,
        coach_name: getCoachName(db, s.coach_id),
        programme_title: db.training_programmes.find((p) => p.id === s.programme_id)?.title || '',
        booked_count: db.slot_bookings.filter(
          (b) => b.slot_id === s.id && b.status === 'APPROVED' && b.booking_date >= today
        ).length,
      }))
      .sort((a, b) => a.start_time.localeCompare(b.start_time));

    const students = db.students
      .filter((s) => s.status === 'ACTIVE')
      .map((s) => {
        const su = db.users.find((x) => x.id === s.user_id);
        const sp = db.student_profiles.find((x) => x.student_id === s.id);
        const fp = db.fee_plans.find((x) => x.id === s.fee_plan_id);
        const prog = db.training_programmes.find((x) => x.id === s.programme_id);
        return {
          id: s.id,
          student_code: s.student_code,
          full_name: su?.full_name || 'Student',
          coach_name: getCoachName(db, s.assigned_coach_id),
          programme_title: prog?.title || '',
          plan_name: fp?.plan_name || '',
          days_per_week: fp?.days_per_week || 3,
          dominant_hand: sp?.dominant_hand || null,
        };
      })
      .sort((a, b) => a.id - b.id);

    res.json({
      coaches,
      students,
      programmes,
      feePlans,
      slots,
      academyUpi: ACADEMY_UPI,
      stats: {
        active_students: students.length,
        active_coaches: coaches.length,
        active_slots: slots.length,
      },
    });
  });

  app.post('/api/public/contact', (req, res) => {
    const { name, phone, email, message } = req.body || {};
    if (!name || !phone || !message) {
      res.status(400).json({ error: 'Name, phone number, and message are required.' });
      return;
    }
    notifyAdmins(
      'New Website Enquiry',
      `From ${String(name).slice(0, 80)} (${String(phone).slice(0, 25)}${email ? `, ${String(email).slice(0, 100)}` : ''}): ${String(message).slice(0, 400)}`,
      'ANNOUNCEMENT'
    );
    logActivity({
      actorName: String(name).slice(0, 80),
      actorRole: 'visitor',
      action: 'CONTACT_ENQUIRY',
      details: `Phone: ${String(phone).slice(0, 25)} — ${String(message).slice(0, 200)}`,
      ip: req.ip,
    });
    res.json({ message: 'Thank you. Head Coach Parveen and our team will contact you shortly.' });
  });

  // ============================================================================
  // AUTH ROUTES
  // ============================================================================
  app.post('/api/auth/login', (req, res) => {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) {
      res.status(400).json({ error: 'Email/Account ID and password are required.' });
      return;
    }
    const db = getDb();
    const idClean = String(identifier).trim().toLowerCase();
    const matchedCoachProfile = db.coach_profiles.find((cp) => cp.gmail.toLowerCase() === idClean);
    const matchedCoachByCode = db.coaches.find((c) => c.coach_code.toLowerCase() === idClean);
    const matchedCoachUserId = matchedCoachProfile
      ? db.coaches.find((c) => c.id === matchedCoachProfile.coach_id)?.user_id
      : matchedCoachByCode?.user_id;
    const user = db.users.find(
      (u) =>
        u.email.toLowerCase() === idClean ||
        u.account_uid.toLowerCase() === idClean ||
        u.mobile === String(identifier).trim() ||
        (matchedCoachUserId !== undefined && u.id === matchedCoachUserId)
    );
    if (!user) {
      res.status(401).json({ error: 'Invalid login credentials.' });
      return;
    }
    if (!user.is_active) {
      res.status(403).json({ error: 'Your account is deactivated. Contact Head Coach Parveen.' });
      return;
    }
    if (!verifyPassword(String(password), user.password_hash)) {
      res.status(401).json({ error: 'Invalid login credentials.' });
      return;
    }

    user.last_login = new Date().toISOString();
    saveDb();

    const authed = buildAuthedUser(user.id)!;
    const token = signToken({ id: user.id, role: user.role, account_uid: user.account_uid });

    logActivity({
      userId: user.id,
      actorName: user.full_name,
      actorRole: user.role,
      action: 'LOGIN',
      entityType: 'users',
      entityId: user.id,
      details: `${user.full_name} signed in.`,
      ip: req.ip,
    });

    res.json({ token, user: authed });
  });

  app.post('/api/auth/register-student', (req, res) => {
    const {
      full_name,
      mobile,
      email,
      password,
      dob,
      gender,
      address,
      emergency_contact,
      joining_date,
      fee_plan_id,
      preferred_coach_id,
      preferred_slot_id,
      photo_url,
    } = req.body || {};

    if (!full_name || !mobile || !email || !password || String(password).length < 6) {
      res.status(400).json({ error: 'Full name, mobile, email, and password (min 6 chars) are required.' });
      return;
    }

    const db = getDb();
    const emailClean = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailClean)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const studentCode = `PAT-${new Date().getFullYear()}-${1001 + db.students.length}`;
    const userId = nextId(db.users);
    db.users.push({
      id: userId,
      account_uid: studentCode,
      full_name: String(full_name).trim(),
      email: emailClean,
      mobile: String(mobile).trim(),
      password_hash: hashPassword(String(password)),
      role: 'student',
      permissions: { book_slots: true, pay_fees: true },
      is_active: 1,
      last_login: now,
      created_at: now,
      updated_at: now,
    });

    const chosenPlan =
      db.fee_plans.find((fp) => fp.id === Number(fee_plan_id)) || db.fee_plans[0];
    const studentId = nextId(db.students);
    db.students.push({
      id: studentId,
      user_id: userId,
      student_code: studentCode,
      assigned_coach_id: Number(preferred_coach_id) || 1,
      programme_id: chosenPlan?.programme_id || 1,
      fee_plan_id: chosenPlan?.id || 1,
      joining_date: joining_date || now.slice(0, 10),
      status: 'ACTIVE',
      created_at: now,
    });

    db.student_profiles.push({
      id: nextId(db.student_profiles),
      student_id: studentId,
      dob: dob || null,
      gender: gender || null,
      address: address || null,
      emergency_contact: emergency_contact || null,
      gmail: emailClean,
      photo_url: sanitizeImageUrl(photo_url),
      dominant_hand: 'RIGHT',
      updated_at: now,
    });

    if (preferred_slot_id) {
      db.slot_bookings.push({
        id: nextId(db.slot_bookings),
        slot_id: Number(preferred_slot_id),
        student_id: studentId,
        booking_date: now.slice(0, 10),
        status: 'PENDING',
        remarks: 'Preferred slot selected during registration',
        approved_by: null,
        created_at: now,
        updated_at: now,
      });
    }

    // Create initial pending monthly fee invoice matching chosen 3-day (₹2,500) or 5-day (₹3,000) plan
    if (chosenPlan) {
      db.payments.push({
        id: nextId(db.payments),
        transaction_id: `PATXN-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
        student_id: studentId,
        fee_plan_id: chosenPlan.id,
        amount: chosenPlan.amount,
        payment_method: 'UPI',
        upi_id: ACADEMY_UPI,
        gateway_order_id: null,
        gateway_payment_id: null,
        gateway_signature: null,
        payment_status: 'PENDING',
        is_offline: 0,
        recorded_by: userId,
        billing_month: now.slice(0, 7),
        notes: `${chosenPlan.plan_name} (${chosenPlan.days_per_week} days/week)`,
        paid_at: null,
        created_at: now,
      });
    }

    saveDb();

    addNotification(
      userId,
      'Welcome to PRO ACE TENNIS ACADEMY',
      `Your Student ID is ${studentCode}. Selected plan: ${chosenPlan?.plan_name} (₹${chosenPlan?.amount}/month).`,
      'REGISTRATION'
    );
    notifyAdmins(
      'New Student Registration',
      `${full_name} (${studentCode}) registered on ${chosenPlan?.plan_name}.`,
      'REGISTRATION'
    );
    logActivity({
      userId,
      actorName: String(full_name),
      actorRole: 'student',
      action: 'STUDENT_REGISTERED',
      entityType: 'students',
      entityId: studentId,
      details: `Registered ${studentCode} on ₹${chosenPlan?.amount}/month plan.`,
      ip: req.ip,
    });

    const token = signToken({ id: userId, role: 'student', account_uid: studentCode });
    res.status(201).json({
      message: 'Student registration successful',
      student_code: studentCode,
      token,
      user: buildAuthedUser(userId),
    });
  });

  app.post('/api/auth/register-coach', (_req, res) => {
    res.status(403).json({
      error: 'Self coach registration is disabled. Head Coach Parveen Kumar adds coaches from the Admin Panel.',
    });
  });

  app.get('/api/auth/me', authenticate, (req, res) => {
    res.json({ user: req.user });
  });

  app.put('/api/auth/change-password', authenticate, (req, res) => {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password || String(new_password).length < 6) {
      res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
      return;
    }
    const db = getDb();
    const user = db.users.find((u) => u.id === req.user!.id);
    if (!user || !verifyPassword(String(current_password), user.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.password_hash = hashPassword(String(new_password));
    user.updated_at = new Date().toISOString();
    saveDb();
    logActivity({
      userId: user.id,
      actorName: user.full_name,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      entityType: 'users',
      entityId: user.id,
      details: 'User updated own password.',
      ip: req.ip,
    });
    res.json({ message: 'Password updated successfully.' });
  });

  // ============================================================================
  // COACH ROUTES
  // ============================================================================
  app.get('/api/coaches', authenticate, (_req, res) => {
    const db = getDb();
    const coaches = db.coaches
      .map((c) => {
        const u = db.users.find((x) => x.id === c.user_id);
        const cp = db.coach_profiles.find((x) => x.coach_id === c.id);
        return {
          ...c,
          account_uid: u?.account_uid,
          full_name: u?.full_name || 'Coach',
          email: u?.email,
          mobile: u?.mobile,
          is_active: u?.is_active,
          gmail: cp?.gmail || u?.email || '',
          contact_number: cp?.contact_number || u?.mobile || '',
          bio: cp?.bio || '',
          achievements: cp?.achievements || '',
          photo_url: cp?.photo_url || null,
          address: cp?.address || '',
          student_count: db.students.filter((s) => s.assigned_coach_id === c.id).length,
        };
      })
      .sort((a, b) => b.is_head_coach - a.is_head_coach || a.id - b.id);
    res.json({ coaches });
  });

  app.get('/api/coaches/dashboard/:coachId?', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const db = getDb();
    const requestedId = req.params.coachId ? Number(req.params.coachId) : req.user!.coach_id;
    if (req.user!.role !== 'super_admin' && requestedId !== req.user!.coach_id) {
      res.status(403).json({ error: 'You can only view your own coach dashboard.' });
      return;
    }
    const c = db.coaches.find((x) => x.id === requestedId);
    if (!c) {
      res.status(404).json({ error: 'Coach not found.' });
      return;
    }
    const u = db.users.find((x) => x.id === c.user_id)!;
    const cp = db.coach_profiles.find((x) => x.coach_id === c.id);

    const students = db.students
      .filter((s) => s.assigned_coach_id === c.id)
      .map((s) => {
        const su = db.users.find((x) => x.id === s.user_id);
        const fp = db.fee_plans.find((x) => x.id === s.fee_plan_id);
        const prog = db.training_programmes.find((x) => x.id === s.programme_id);
        return {
          ...s,
          full_name: su?.full_name || '',
          email: su?.email || '',
          mobile: su?.mobile || '',
          programme_title: prog?.title || '',
          plan_name: fp?.plan_name || '',
          plan_amount: fp?.amount || 0,
        };
      });

    const slots = db.training_slots
      .filter((sl) => sl.coach_id === c.id)
      .map((sl) => ({
        ...sl,
        approved_bookings: db.slot_bookings.filter((b) => b.slot_id === sl.id && b.status === 'APPROVED').length,
        pending_bookings: db.slot_bookings.filter((b) => b.slot_id === sl.id && b.status === 'PENDING').length,
      }));

    const studentIds = new Set(students.map((s) => s.id));
    const attendance = db.attendance
      .filter((a) => a.coach_id === c.id || studentIds.has(a.student_id))
      .map((a) => {
        const st = db.students.find((x) => x.id === a.student_id);
        const su = st ? db.users.find((x) => x.id === st.user_id) : null;
        return {
          ...a,
          student_name: su?.full_name || '',
          student_code: st?.student_code || '',
          slot_title: db.training_slots.find((sl) => sl.id === a.slot_id)?.title || '',
        };
      })
      .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date));

    const progress = db.student_progress
      .filter((p) => p.coach_id === c.id || studentIds.has(p.student_id))
      .map((p) => {
        const st = db.students.find((x) => x.id === p.student_id);
        const su = st ? db.users.find((x) => x.id === st.user_id) : null;
        return { ...p, student_name: su?.full_name || '', student_code: st?.student_code || '' };
      })
      .sort((a, b) => b.assessment_date.localeCompare(a.assessment_date));

    const assignedPayments =
      req.user!.role === 'super_admin' || c.can_view_payments === 1
        ? db.payments
            .filter((p) => studentIds.has(p.student_id))
            .map((p) => {
              const st = db.students.find((x) => x.id === p.student_id);
              const su = st ? db.users.find((x) => x.id === st.user_id) : null;
              return { ...p, student_name: su?.full_name || '', student_code: st?.student_code || '' };
            })
        : [];

    const notifications = db.notifications.filter((n) => n.user_id === c.user_id);

    res.json({
      coach: {
        ...c,
        account_uid: u.account_uid,
        full_name: u.full_name,
        email: u.email,
        mobile: u.mobile,
        gmail: cp?.gmail || u.email,
        contact_number: cp?.contact_number || u.mobile,
        bio: cp?.bio || '',
        achievements: cp?.achievements || '',
        photo_url: cp?.photo_url || null,
        address: cp?.address || '',
      },
      students,
      slots,
      attendance,
      progress,
      assignedPayments,
      notifications,
    });
  });

  app.put('/api/coaches/:coachId/profile', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const db = getDb();
    const coachId = Number(req.params.coachId);
    if (req.user!.role !== 'super_admin' && coachId !== req.user!.coach_id) {
      res.status(403).json({ error: 'Cannot edit another coach profile.' });
      return;
    }
    const c = db.coaches.find((x) => x.id === coachId);
    if (!c) {
      res.status(404).json({ error: 'Coach not found.' });
      return;
    }
    const u = db.users.find((x) => x.id === c.user_id)!;
    const cp = db.coach_profiles.find((x) => x.coach_id === coachId);

    const {
      full_name,
      contact_number,
      mobile,
      gmail,
      email,
      coach_code,
      specialization,
      experience_years,
      age,
      post,
      certification,
      bio,
      achievements,
      address,
      photo_url,
      status,
      can_view_payments,
      new_password,
    } = req.body || {};

    const phoneVal = contact_number ?? mobile;
    const mailVal = gmail ?? email;

    if (req.user!.role === 'super_admin') {
      if (full_name) u.full_name = String(full_name).trim();
      if (coach_code && String(coach_code).trim()) c.coach_code = String(coach_code).trim().slice(0, 30);
      if (mailVal && String(mailVal).trim()) {
        const cleanEmail = String(mailVal).trim().toLowerCase();
        const clash = db.users.some((x) => x.id !== u.id && x.email.toLowerCase() === cleanEmail);
        if (!clash) u.email = cleanEmail;
      }
      if (status && ['ACTIVE', 'INACTIVE'].includes(status)) {
        c.status = status;
        if (u.role !== 'super_admin') {
          u.is_active = status === 'ACTIVE' ? 1 : 0;
        }
      }
      if (can_view_payments !== undefined) {
        c.can_view_payments = can_view_payments ? 1 : 0;
        u.permissions = { ...u.permissions, view_payments: Boolean(can_view_payments) };
      }
      if (new_password && String(new_password).trim().length >= 6) {
        u.password_hash = hashPassword(String(new_password).trim());
        u.updated_at = new Date().toISOString();
      }
    }
    if (phoneVal) u.mobile = String(phoneVal).trim();
    if (specialization !== undefined && String(specialization).trim()) c.specialization = String(specialization).trim();
    if (experience_years !== undefined && experience_years !== '') {
      const parsedExp = Number(experience_years);
      if (Number.isFinite(parsedExp) && parsedExp >= 0 && parsedExp <= 60) {
        c.experience_years = Math.round(parsedExp);
      }
    }
    if (age !== undefined && age !== '') {
      const parsedAge = Number(age);
      if (Number.isFinite(parsedAge) && parsedAge >= 16 && parsedAge <= 80) {
        c.age = Math.round(parsedAge);
      }
    }
    if (post !== undefined && String(post).trim()) c.post = String(post).trim().slice(0, 60);
    if (certification !== undefined && String(certification).trim()) c.certification = String(certification).trim();

    if (cp) {
      if (mailVal && String(mailVal).trim()) cp.gmail = String(mailVal).trim();
      if (phoneVal && String(phoneVal).trim()) cp.contact_number = String(phoneVal).trim();
      if (bio !== undefined) cp.bio = String(bio);
      if (achievements !== undefined) cp.achievements = String(achievements);
      if (address !== undefined) cp.address = String(address);
      if (photo_url !== undefined) cp.photo_url = sanitizeImageUrl(photo_url);
      cp.updated_at = new Date().toISOString();
    }
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'COACH_PROFILE_UPDATED',
      entityType: 'coaches',
      entityId: coachId,
      details: `Updated profile for coach ${u.full_name}.`,
      ip: req.ip,
    });
    res.json({ message: 'Coach profile updated successfully.' });
  });

  app.post('/api/coaches/progress', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const db = getDb();
    const {
      student_id,
      assessment_date,
      forehand_rating,
      backhand_rating,
      serve_rating,
      footwork_rating,
      stamina_rating,
      training_notes,
    } = req.body || {};

    if (!student_id || !training_notes) {
      res.status(400).json({ error: 'Student and training notes are required.' });
      return;
    }
    const st = db.students.find((s) => s.id === Number(student_id));
    if (!st) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    if (req.user!.role === 'coach' && st.assigned_coach_id !== req.user!.coach_id) {
      res.status(403).json({ error: 'You can only update progress for your assigned students.' });
      return;
    }

    const clamp = (n: unknown) => Math.max(1, Math.min(10, Number(n) || 7));
    db.student_progress.unshift({
      id: nextId(db.student_progress),
      student_id: st.id,
      coach_id: req.user!.coach_id || st.assigned_coach_id || 1,
      assessment_date: assessment_date || new Date().toISOString().slice(0, 10),
      forehand_rating: clamp(forehand_rating),
      backhand_rating: clamp(backhand_rating),
      serve_rating: clamp(serve_rating),
      footwork_rating: clamp(footwork_rating),
      stamina_rating: clamp(stamina_rating),
      training_notes: String(training_notes).trim(),
      created_at: new Date().toISOString(),
    });
    saveDb();
    addNotification(st.user_id, 'New Coach Assessment', 'Your coach has posted new stroke ratings and training notes.', 'ANNOUNCEMENT');
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'PROGRESS_NOTE_ADDED',
      entityType: 'student_progress',
      entityId: st.id,
      details: `Added training notes for ${st.student_code}.`,
      ip: req.ip,
    });
    res.status(201).json({ message: 'Training progress & notes saved.' });
  });

  // ============================================================================
  // STUDENT ROUTES
  // ============================================================================
  app.get('/api/students', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const db = getDb();
    let list = db.students;
    if (req.user!.role === 'coach') {
      list = list.filter((s) => s.assigned_coach_id === req.user!.coach_id);
    }
    const students = list.map((s) => {
      const u = db.users.find((x) => x.id === s.user_id);
      const sp = db.student_profiles.find((x) => x.student_id === s.id);
      const fp = db.fee_plans.find((x) => x.id === s.fee_plan_id);
      const prog = db.training_programmes.find((x) => x.id === s.programme_id);
      return {
        ...s,
        full_name: u?.full_name || '',
        email: u?.email || '',
        mobile: u?.mobile || '',
        coach_name: getCoachName(db, s.assigned_coach_id),
        programme_title: prog?.title || '',
        plan_name: fp?.plan_name || '',
        plan_amount: fp?.amount || 0,
        days_per_week: fp?.days_per_week || 3,
        dob: sp?.dob || null,
        gender: sp?.gender || null,
        address: sp?.address || null,
        emergency_contact: sp?.emergency_contact || null,
        dominant_hand: sp?.dominant_hand || 'RIGHT',
      };
    });
    res.json({ students });
  });

  app.get('/api/students/dashboard/:studentId?', authenticate, (req, res) => {
    const db = getDb();
    const studentId = req.params.studentId ? Number(req.params.studentId) : req.user!.student_id;
    const st = db.students.find((s) => s.id === studentId);
    if (!st) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    if (req.user!.role === 'student' && st.id !== req.user!.student_id) {
      res.status(403).json({ error: 'Cannot view another student dashboard.' });
      return;
    }
    if (req.user!.role === 'coach' && st.assigned_coach_id !== req.user!.coach_id) {
      res.status(403).json({ error: 'Student is not assigned to you.' });
      return;
    }

    const u = db.users.find((x) => x.id === st.user_id)!;
    const sp = db.student_profiles.find((x) => x.student_id === st.id);
    const coach = db.coaches.find((c) => c.id === st.assigned_coach_id);
    const coachProfile = coach ? db.coach_profiles.find((cp) => cp.coach_id === coach.id) : null;
    const fp = db.fee_plans.find((x) => x.id === st.fee_plan_id);
    const prog = db.training_programmes.find((x) => x.id === st.programme_id);

    const bookings = db.slot_bookings
      .filter((b) => b.student_id === st.id)
      .map((b) => {
        const sl = db.training_slots.find((x) => x.id === b.slot_id);
        return {
          ...b,
          slot_code: sl?.slot_code || '',
          slot_title: sl?.title || '',
          court_name: sl?.court_name || '',
          available_days: sl?.available_days || '',
          start_time: sl?.start_time || '',
          end_time: sl?.end_time || '',
          coach_name: sl ? getCoachName(db, sl.coach_id) : '',
        };
      });

    const attendance = db.attendance
      .filter((a) => a.student_id === st.id)
      .map((a) => ({
        ...a,
        slot_title: db.training_slots.find((sl) => sl.id === a.slot_id)?.title || '',
        coach_name: getCoachName(db, a.coach_id),
      }))
      .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date));

    const progress = db.student_progress
      .filter((p) => p.student_id === st.id)
      .map((p) => ({ ...p, coach_name: getCoachName(db, p.coach_id) }))
      .sort((a, b) => b.assessment_date.localeCompare(a.assessment_date));

    const payments = db.payments
      .filter((p) => p.student_id === st.id)
      .map((p) => {
        const rc = db.payment_receipts.find((r) => r.payment_id === p.id);
        const plan = db.fee_plans.find((f) => f.id === p.fee_plan_id);
        return {
          ...p,
          plan_name: plan?.plan_name || p.notes || 'Training Fee',
          receipt_number: rc?.receipt_number || null,
          pdf_path: rc?.pdf_path || null,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const notifications = db.notifications.filter((n) => n.user_id === st.user_id);

    res.json({
      student: {
        ...st,
        full_name: u.full_name,
        email: u.email,
        mobile: u.mobile,
        coach_name: getCoachName(db, st.assigned_coach_id),
        coach_phone: coachProfile?.contact_number || '',
        coach_email: coachProfile?.gmail || '',
        coach_specialization: coach?.specialization || '',
        programme_title: prog?.title || '',
        plan_name: fp?.plan_name || '',
        plan_amount: fp?.amount || 2500,
        days_per_week: fp?.days_per_week || 3,
        billing_cycle: fp?.billing_cycle || 'MONTHLY',
        dob: sp?.dob || null,
        gender: sp?.gender || null,
        address: sp?.address || null,
        emergency_contact: sp?.emergency_contact || null,
        dominant_hand: sp?.dominant_hand || 'RIGHT',
      },
      bookings,
      attendance,
      progress,
      payments,
      feePlans: db.fee_plans.filter((f) => f.is_active === 1),
      notifications,
    });
  });

  app.put('/api/students/:studentId/profile', authenticate, (req, res) => {
    const db = getDb();
    const studentId = Number(req.params.studentId);
    if (req.user!.role === 'student' && studentId !== req.user!.student_id) {
      res.status(403).json({ error: 'Cannot edit another student profile.' });
      return;
    }
    if (req.user!.role === 'coach') {
      res.status(403).json({ error: 'Coaches cannot edit student account profiles.' });
      return;
    }
    const st = db.students.find((s) => s.id === studentId);
    if (!st) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const u = db.users.find((x) => x.id === st.user_id)!;
    const sp = db.student_profiles.find((x) => x.student_id === st.id);
    const {
      full_name,
      email,
      mobile,
      dob,
      gender,
      address,
      emergency_contact,
      dominant_hand,
      assigned_coach_id,
      fee_plan_id,
      joining_date,
      status,
      new_password,
    } = req.body || {};

    if (full_name) u.full_name = String(full_name).trim();
    if (mobile) u.mobile = String(mobile).trim();
    if (req.user!.role === 'super_admin') {
      if (email && String(email).trim()) {
        const cleanEmail = String(email).trim().toLowerCase();
        const clash = db.users.some((x) => x.id !== u.id && x.email.toLowerCase() === cleanEmail);
        if (!clash) {
          u.email = cleanEmail;
          if (sp) sp.gmail = cleanEmail;
        }
      }
      if (assigned_coach_id) st.assigned_coach_id = Number(assigned_coach_id);
      if (fee_plan_id) {
        const plan = db.fee_plans.find((f) => f.id === Number(fee_plan_id));
        st.fee_plan_id = Number(fee_plan_id);
        if (plan?.programme_id) st.programme_id = plan.programme_id;
      }
      if (joining_date) st.joining_date = String(joining_date).slice(0, 10);
      if (status && ['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
        st.status = status;
        u.is_active = status === 'ACTIVE' ? 1 : 0;
      }
      if (new_password && String(new_password).trim().length >= 6) {
        u.password_hash = hashPassword(String(new_password).trim());
        u.updated_at = new Date().toISOString();
      }
    }
    if (sp) {
      if (dob !== undefined) sp.dob = dob || null;
      if (gender !== undefined) sp.gender = gender || null;
      if (address !== undefined) sp.address = address || null;
      if (emergency_contact !== undefined) sp.emergency_contact = emergency_contact || null;
      if (dominant_hand === 'RIGHT' || dominant_hand === 'LEFT') sp.dominant_hand = dominant_hand;
      sp.updated_at = new Date().toISOString();
    }
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'STUDENT_PROFILE_UPDATED',
      entityType: 'students',
      entityId: st.id,
      details: `Updated student ${st.student_code}.`,
      ip: req.ip,
    });
    res.json({ message: 'Student profile updated successfully.' });
  });

  app.put('/api/students/notifications/:notifId/read', authenticate, (req, res) => {
    const db = getDb();
    const n = db.notifications.find((x) => x.id === Number(req.params.notifId) && x.user_id === req.user!.id);
    if (n) {
      n.is_read = 1;
      saveDb();
    }
    res.json({ message: 'Marked as read.' });
  });

  // ============================================================================
  // SLOTS & BOOKINGS
  // ============================================================================
  app.get('/api/slots', authenticate, (req, res) => {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);
    const slots = db.training_slots.map((s) => ({
      ...s,
      coach_name: getCoachName(db, s.coach_id),
      programme_title: db.training_programmes.find((p) => p.id === s.programme_id)?.title || '',
      booked_count: db.slot_bookings.filter((b) => b.slot_id === s.id && b.status === 'APPROVED' && b.booking_date >= today).length,
    }));

    let bookingsRaw = db.slot_bookings;
    if (req.user!.role === 'student') {
      bookingsRaw = bookingsRaw.filter((b) => b.student_id === req.user!.student_id);
    } else if (req.user!.role === 'coach') {
      const coachSlotIds = new Set(db.training_slots.filter((s) => s.coach_id === req.user!.coach_id).map((s) => s.id));
      bookingsRaw = bookingsRaw.filter((b) => coachSlotIds.has(b.slot_id));
    }

    const bookings = bookingsRaw
      .map((b) => {
        const sl = db.training_slots.find((x) => x.id === b.slot_id);
        const st = db.students.find((x) => x.id === b.student_id);
        const su = st ? db.users.find((x) => x.id === st.user_id) : null;
        return {
          ...b,
          slot_code: sl?.slot_code || '',
          slot_title: sl?.title || '',
          court_name: sl?.court_name || '',
          start_time: sl?.start_time || '',
          end_time: sl?.end_time || '',
          coach_name: sl ? getCoachName(db, sl.coach_id) : '',
          student_name: su?.full_name || '',
          student_code: st?.student_code || '',
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    res.json({ slots, bookings });
  });

  app.post('/api/slots', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const { title, coach_id, court_name, available_days, start_time, end_time, max_capacity } = req.body || {};
    if (!title || !available_days || !start_time || !end_time) {
      res.status(400).json({ error: 'Title, available days, start time, and end time are required.' });
      return;
    }
    const db = getDb();
    const id = nextId(db.training_slots);
    const slotCode = `SLT-${String(id).padStart(3, '0')}`;
    const targetCoachId = req.user!.role === 'super_admin' ? Number(coach_id) || 1 : req.user!.coach_id || 1;
    db.training_slots.push({
      id,
      slot_code: slotCode,
      title: String(title).trim(),
      coach_id: targetCoachId,
      programme_id: null,
      court_name: String(court_name || 'Court 1'),
      available_days: String(available_days).trim(),
      start_time: String(start_time),
      end_time: String(end_time),
      max_capacity: Math.max(1, Number(max_capacity) || 8),
      is_active: 1,
      created_at: new Date().toISOString(),
    });
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'SLOT_CREATED',
      entityType: 'training_slots',
      entityId: id,
      details: `Created slot ${title} (${slotCode}).`,
      ip: req.ip,
    });
    res.status(201).json({ message: 'Training slot created.', slot_id: id });
  });

  app.put('/api/slots/:id', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const db = getDb();
    const slotId = Number(req.params.id);
    const slot = db.training_slots.find((s) => s.id === slotId);
    if (!slot) {
      res.status(404).json({ error: 'Slot not found.' });
      return;
    }
    if (req.user!.role === 'coach' && slot.coach_id !== req.user!.coach_id) {
      res.status(403).json({ error: 'Cannot edit another coach slot.' });
      return;
    }
    const { title, coach_id, court_name, available_days, start_time, end_time, max_capacity, is_active } = req.body || {};
    if (title) slot.title = String(title).trim();
    if (req.user!.role === 'super_admin' && coach_id) slot.coach_id = Number(coach_id);
    if (court_name !== undefined) slot.court_name = String(court_name).trim() || slot.court_name;
    if (available_days) slot.available_days = String(available_days).trim();
    if (start_time) slot.start_time = String(start_time);
    if (end_time) slot.end_time = String(end_time);
    if (max_capacity !== undefined) slot.max_capacity = Math.max(1, Number(max_capacity) || slot.max_capacity);
    if (is_active !== undefined) slot.is_active = is_active ? 1 : 0;
    saveDb();
    res.json({ message: 'Training slot updated.' });
  });

  app.delete('/api/slots/:id', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const db = getDb();
    const slotId = Number(req.params.id);
    const idx = db.training_slots.findIndex((s) => s.id === slotId);
    if (idx === -1) {
      res.status(404).json({ error: 'Slot not found.' });
      return;
    }
    if (req.user!.role === 'coach' && db.training_slots[idx].coach_id !== req.user!.coach_id) {
      res.status(403).json({ error: 'Cannot delete another coach slot.' });
      return;
    }
    db.training_slots.splice(idx, 1);
    saveDb();
    res.json({ message: 'Training slot deleted.' });
  });

  app.post('/api/slots/book', authenticate, (req, res) => {
    const db = getDb();
    const { slot_id, booking_date, remarks, student_id } = req.body || {};
    const targetStudentId =
      req.user!.role === 'super_admin' && student_id ? Number(student_id) : req.user!.student_id;

    if (!targetStudentId || !slot_id || !booking_date) {
      res.status(400).json({ error: 'Slot and booking date are required.' });
      return;
    }
    const slot = db.training_slots.find((s) => s.id === Number(slot_id) && s.is_active === 1);
    if (!slot) {
      res.status(404).json({ error: 'Training slot not available.' });
      return;
    }
    const dup = db.slot_bookings.find(
      (b) =>
        b.slot_id === slot.id &&
        b.student_id === targetStudentId &&
        b.booking_date === String(booking_date) &&
        (b.status === 'PENDING' || b.status === 'APPROVED')
    );
    if (dup) {
      res.status(409).json({ error: 'You have already booked this slot for the selected date.' });
      return;
    }
    const approvedCount = db.slot_bookings.filter(
      (b) => b.slot_id === slot.id && b.booking_date === String(booking_date) && b.status === 'APPROVED'
    ).length;
    if (approvedCount >= slot.max_capacity) {
      res.status(409).json({ error: 'This slot has reached full capacity for that date.' });
      return;
    }

    const now = new Date().toISOString();
    const id = nextId(db.slot_bookings);
    db.slot_bookings.push({
      id,
      slot_id: slot.id,
      student_id: targetStudentId,
      booking_date: String(booking_date),
      status: 'PENDING',
      remarks: remarks ? String(remarks) : null,
      approved_by: null,
      created_at: now,
      updated_at: now,
    });
    saveDb();

    const coach = db.coaches.find((c) => c.id === slot.coach_id);
    if (coach) {
      addNotification(coach.user_id, 'New Slot Booking Request', `${req.user!.full_name} requested ${slot.title} on ${booking_date}.`, 'BOOKING');
    }
    notifyAdmins('New Slot Booking', `${req.user!.full_name} booked ${slot.title} (${booking_date}).`, 'BOOKING');
    res.status(201).json({ message: 'Training slot booked and pending confirmation.', booking_id: id });
  });

  app.put('/api/slots/bookings/:bookingId/status', authenticate, (req, res) => {
    const db = getDb();
    const { status } = req.body || {};
    if (!['APPROVED', 'REJECTED', 'CANCELLED'].includes(status)) {
      res.status(400).json({ error: 'Invalid booking status.' });
      return;
    }
    const booking = db.slot_bookings.find((b) => b.id === Number(req.params.bookingId));
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    const slot = db.training_slots.find((s) => s.id === booking.slot_id);
    if (req.user!.role === 'student') {
      if (booking.student_id !== req.user!.student_id || status !== 'CANCELLED') {
        res.status(403).json({ error: 'Students can only cancel their own bookings.' });
        return;
      }
    } else if (req.user!.role === 'coach' && slot && slot.coach_id !== req.user!.coach_id) {
      res.status(403).json({ error: 'Can only manage bookings for your own slots.' });
      return;
    }

    if (status === 'APPROVED' && slot) {
      const cap = db.slot_bookings.filter(
        (b) => b.slot_id === slot.id && b.booking_date === booking.booking_date && b.status === 'APPROVED'
      ).length;
      if (cap >= slot.max_capacity) {
        res.status(409).json({ error: 'Slot capacity is full for this date.' });
        return;
      }
    }

    booking.status = status;
    booking.approved_by = req.user!.id;
    booking.updated_at = new Date().toISOString();
    saveDb();

    const st = db.students.find((s) => s.id === booking.student_id);
    addNotification(st?.user_id, `Booking ${status}`, `Your booking for ${slot?.title || 'training slot'} on ${booking.booking_date} is ${status}.`, 'BOOKING');
    res.json({ message: `Booking ${status.toLowerCase()} successfully.` });
  });

  // ============================================================================
  // ATTENDANCE ROUTES
  // ============================================================================
  app.get('/api/attendance', authenticate, (req, res) => {
    const db = getDb();
    let list = db.attendance;
    if (req.user!.role === 'student') {
      list = list.filter((a) => a.student_id === req.user!.student_id);
    } else if (req.user!.role === 'coach') {
      const myStudentIds = new Set(
        db.students.filter((s) => s.assigned_coach_id === req.user!.coach_id).map((s) => s.id)
      );
      list = list.filter((a) => a.coach_id === req.user!.coach_id || myStudentIds.has(a.student_id));
    }
    const attendance = list
      .map((a) => {
        const st = db.students.find((s) => s.id === a.student_id);
        const su = st ? db.users.find((u) => u.id === st.user_id) : null;
        return {
          ...a,
          student_name: su?.full_name || '',
          student_code: st?.student_code || '',
          slot_title: db.training_slots.find((sl) => sl.id === a.slot_id)?.title || 'General Batch',
          coach_name: getCoachName(db, a.coach_id),
          marked_by_name: getUserName(db, a.marked_by),
        };
      })
      .sort((a, b) => b.attendance_date.localeCompare(a.attendance_date) || b.id - a.id);
    res.json({ attendance });
  });

  app.post('/api/attendance', authenticate, authorizeRoles('coach', 'admin'), (req, res) => {
    const { student_id, slot_id, attendance_date, status, notes } = req.body || {};
    if (!student_id || !attendance_date || !['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].includes(status)) {
      res.status(400).json({ error: 'Student, date, and valid status are required.' });
      return;
    }
    const db = getDb();
    const st = db.students.find((s) => s.id === Number(student_id));
    if (!st) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    if (req.user!.role === 'coach' && st.assigned_coach_id !== req.user!.coach_id) {
      res.status(403).json({ error: 'Coaches can only mark attendance for assigned students.' });
      return;
    }
    const existing = db.attendance.find(
      (a) =>
        a.student_id === st.id &&
        a.attendance_date === String(attendance_date) &&
        (a.slot_id || null) === (slot_id ? Number(slot_id) : null)
    );
    if (existing) {
      existing.status = status;
      existing.notes = notes ? String(notes) : null;
      existing.marked_by = req.user!.id;
    } else {
      db.attendance.push({
        id: nextId(db.attendance),
        student_id: st.id,
        slot_id: slot_id ? Number(slot_id) : null,
        coach_id: req.user!.coach_id || st.assigned_coach_id || 1,
        attendance_date: String(attendance_date),
        status,
        notes: notes ? String(notes) : null,
        marked_by: req.user!.id,
        created_at: new Date().toISOString(),
      });
    }
    saveDb();
    addNotification(st.user_id, 'Attendance Updated', `Marked ${status} for ${attendance_date}.`, 'ATTENDANCE');
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'ATTENDANCE_MARKED',
      entityType: 'attendance',
      entityId: st.id,
      details: `${st.student_code} marked ${status} on ${attendance_date}.`,
      ip: req.ip,
    });
    res.status(201).json({ message: 'Attendance saved successfully.' });
  });

  // ============================================================================
  // PAYMENTS & RECEIPTS
  // ============================================================================
  app.get('/api/payments', authenticate, (req, res) => {
    const db = getDb();
    let list = db.payments;
    if (req.user!.role === 'student') {
      list = list.filter((p) => p.student_id === req.user!.student_id);
    } else if (req.user!.role === 'coach') {
      if (!req.user!.can_view_payments) {
        res.status(403).json({ error: 'Payment view permission has not been granted by Head Coach Parveen.' });
        return;
      }
      const myStudentIds = new Set(
        db.students.filter((s) => s.assigned_coach_id === req.user!.coach_id).map((s) => s.id)
      );
      list = list.filter((p) => myStudentIds.has(p.student_id));
    }

    const payments = list
      .map((p) => {
        const st = db.students.find((s) => s.id === p.student_id);
        const su = st ? db.users.find((u) => u.id === st.user_id) : null;
        const fp = db.fee_plans.find((f) => f.id === p.fee_plan_id);
        const rc = db.payment_receipts.find((r) => r.payment_id === p.id);
        return {
          ...p,
          student_code: st?.student_code || '',
          student_name: su?.full_name || '',
          coach_name: st ? getCoachName(db, st.assigned_coach_id) : 'Parveen',
          plan_name: fp?.plan_name || p.notes || 'Training Fee',
          receipt_number: rc?.receipt_number || null,
          pdf_path: rc?.pdf_path || null,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    res.json({ payments, academy_upi: ACADEMY_UPI, payment_mode: PAYMENT_MODE });
  });

  app.post('/api/payments/create-order', authenticate, (req, res) => {
    const db = getDb();
    const { fee_plan_id, amount, payment_method, billing_month, student_id } = req.body || {};
    const targetStudentId =
      req.user!.role === 'super_admin' && student_id ? Number(student_id) : req.user!.student_id;

    if (!targetStudentId || !payment_method) {
      res.status(400).json({ error: 'Student and payment method are required.' });
      return;
    }

    const plan = db.fee_plans.find((f) => f.id === Number(fee_plan_id));
    const resolvedAmount = plan ? plan.amount : Number(amount);
    if (!resolvedAmount || resolvedAmount <= 0) {
      res.status(400).json({ error: 'Valid payment amount is required.' });
      return;
    }

    const now = new Date().toISOString();
    const txnId = `PATXN-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const gatewayOrderId = `order_sandbox_${Date.now()}`;
    const paymentId = nextId(db.payments);

    db.payments.push({
      id: paymentId,
      transaction_id: txnId,
      student_id: targetStudentId,
      fee_plan_id: plan?.id || null,
      amount: resolvedAmount,
      payment_method,
      upi_id: ACADEMY_UPI,
      gateway_order_id: gatewayOrderId,
      gateway_payment_id: null,
      gateway_signature: null,
      payment_status: 'PENDING',
      is_offline: 0,
      recorded_by: req.user!.id,
      billing_month: billing_month || now.slice(0, 7),
      notes: plan ? `${plan.plan_name} (${plan.days_per_week} days/week)` : 'Academy Fee Payment',
      paid_at: null,
      created_at: now,
    });
    saveDb();

    res.status(201).json({
      payment_id: paymentId,
      transaction_id: txnId,
      gateway_order_id: gatewayOrderId,
      razorpay_key_id: RZP_KEY_ID,
      amount: resolvedAmount,
      currency: 'INR',
      upi_id: ACADEMY_UPI,
      payment_mode: PAYMENT_MODE,
    });
  });

  app.post('/api/payments/sandbox-simulate-gateway', authenticate, (req, res) => {
    if (PAYMENT_MODE === 'live') {
      res.status(403).json({ error: 'Sandbox simulation is disabled in live mode.' });
      return;
    }
    const { gateway_order_id } = req.body || {};
    if (!gateway_order_id) {
      res.status(400).json({ error: 'gateway_order_id is required.' });
      return;
    }
    const gateway_payment_id = `pay_sandbox_${Date.now()}`;
    const gateway_signature = crypto
      .createHmac('sha256', RZP_KEY_SECRET)
      .update(`${gateway_order_id}|${gateway_payment_id}`)
      .digest('hex');
    res.json({ gateway_order_id, gateway_payment_id, gateway_signature });
  });

  app.post('/api/payments/verify', authenticate, async (req, res) => {
    try {
      const db = getDb();
      const { payment_id, gateway_order_id, gateway_payment_id, gateway_signature } = req.body || {};
      const payment = db.payments.find(
        (p) => p.id === Number(payment_id) && p.gateway_order_id === String(gateway_order_id)
      );
      if (!payment) {
        res.status(404).json({ error: 'Payment order not found.' });
        return;
      }
      if (req.user!.role === 'student' && payment.student_id !== req.user!.student_id) {
        res.status(403).json({ error: 'Unauthorized payment verification.' });
        return;
      }

      const expected = crypto
        .createHmac('sha256', RZP_KEY_SECRET)
        .update(`${gateway_order_id}|${gateway_payment_id}`)
        .digest('hex');

      const sigBuf = Buffer.from(String(gateway_signature || ''));
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        payment.payment_status = 'FAILED';
        saveDb();
        res.status(400).json({ error: 'Payment signature verification failed. Receipt not generated.' });
        return;
      }

      const now = new Date().toISOString();
      payment.gateway_payment_id = String(gateway_payment_id);
      payment.gateway_signature = String(gateway_signature);
      payment.payment_status = 'SUCCESS';
      payment.paid_at = now;

      const st = db.students.find((s) => s.id === payment.student_id)!;
      const su = db.users.find((u) => u.id === st.user_id)!;
      const fp = db.fee_plans.find((f) => f.id === payment.fee_plan_id);
      const coachName = getCoachName(db, st.assigned_coach_id);
      const receiptNumber = `RCP-PAT-${new Date().getFullYear()}-${String(db.payment_receipts.length + 1).padStart(4, '0')}`;

      const pdfInfo = await generateReceiptPDF({
        receipt_number: receiptNumber,
        transaction_id: payment.transaction_id,
        payment_status: 'SUCCESS',
        paid_at: now,
        student_name: su.full_name,
        student_code: st.student_code,
        coach_name: coachName,
        plan_name: fp?.plan_name || payment.notes || 'Academy Training Fee',
        billing_month: payment.billing_month || now.slice(0, 7),
        payment_method: payment.payment_method,
        amount: payment.amount,
      });

      db.payment_receipts.push({
        id: nextId(db.payment_receipts),
        receipt_number: receiptNumber,
        payment_id: payment.id,
        student_id: st.id,
        coach_name: coachName,
        amount: payment.amount,
        pdf_path: pdfInfo.relativePath,
        issued_at: now,
      });
      saveDb();

      addNotification(
        st.user_id,
        'Payment Verified & Receipt Ready',
        `Payment of ₹${payment.amount} (${payment.transaction_id}) confirmed. Receipt ${receiptNumber} is ready.`,
        'PAYMENT'
      );
      notifyAdmins(
        'Fee Payment Received',
        `${su.full_name} paid ₹${payment.amount} via ${payment.payment_method}. Receipt: ${receiptNumber}`,
        'PAYMENT'
      );
      logActivity({
        userId: req.user!.id,
        actorName: req.user!.full_name,
        actorRole: req.user!.role,
        action: 'PAYMENT_VERIFIED',
        entityType: 'payments',
        entityId: payment.id,
        details: `Verified txn ${payment.transaction_id}, generated ${receiptNumber}.`,
        ip: req.ip,
      });

      res.json({
        message: 'Payment verified and PDF receipt generated.',
        payment_status: 'SUCCESS',
        transaction_id: payment.transaction_id,
        receipt_number: receiptNumber,
      });
    } catch {
      res.status(500).json({ error: 'Unable to verify payment right now.' });
    }
  });

  app.post('/api/payments/offline', authenticate, requireSuperAdmin, async (req, res) => {
    try {
      const db = getDb();
      const { student_id, fee_plan_id, amount, payment_method, billing_month, notes } = req.body || {};
      const st = db.students.find((s) => s.id === Number(student_id));
      if (!st) {
        res.status(404).json({ error: 'Student not found.' });
        return;
      }
      const plan = db.fee_plans.find((f) => f.id === Number(fee_plan_id));
      const amt = Number(amount) || plan?.amount || 0;
      if (amt <= 0) {
        res.status(400).json({ error: 'Valid amount is required.' });
        return;
      }

      const now = new Date().toISOString();
      const txnId = `PATXN-OFF-${Date.now()}`;
      const method = payment_method === 'OFFLINE_UPI' ? 'OFFLINE_UPI' : 'CASH';
      const payId = nextId(db.payments);

      db.payments.push({
        id: payId,
        transaction_id: txnId,
        student_id: st.id,
        fee_plan_id: plan?.id || null,
        amount: amt,
        payment_method: method,
        upi_id: method === 'OFFLINE_UPI' ? ACADEMY_UPI : null,
        gateway_order_id: null,
        gateway_payment_id: null,
        gateway_signature: null,
        payment_status: 'SUCCESS',
        is_offline: 1,
        recorded_by: req.user!.id,
        billing_month: billing_month || now.slice(0, 7),
        notes: notes || `Offline ${method} recorded by Parveen`,
        paid_at: now,
        created_at: now,
      });

      const su = db.users.find((u) => u.id === st.user_id)!;
      const coachName = getCoachName(db, st.assigned_coach_id);
      const receiptNumber = `RCP-PAT-${new Date().getFullYear()}-${String(db.payment_receipts.length + 1).padStart(4, '0')}`;

      const pdfInfo = await generateReceiptPDF({
        receipt_number: receiptNumber,
        transaction_id: txnId,
        payment_status: 'SUCCESS',
        paid_at: now,
        student_name: su.full_name,
        student_code: st.student_code,
        coach_name: coachName,
        plan_name: plan?.plan_name || notes || 'Offline Training Fee',
        billing_month: billing_month || now.slice(0, 7),
        payment_method: method,
        amount: amt,
      });

      db.payment_receipts.push({
        id: nextId(db.payment_receipts),
        receipt_number: receiptNumber,
        payment_id: payId,
        student_id: st.id,
        coach_name: coachName,
        amount: amt,
        pdf_path: pdfInfo.relativePath,
        issued_at: now,
      });
      saveDb();

      addNotification(st.user_id, 'Offline Payment Recorded', `₹${amt} (${method}) recorded by Parveen. Receipt ${receiptNumber} ready.`, 'PAYMENT');
      logActivity({
        userId: req.user!.id,
        actorName: req.user!.full_name,
        actorRole: req.user!.role,
        action: 'OFFLINE_PAYMENT_RECORDED',
        entityType: 'payments',
        entityId: payId,
        details: `Recorded offline ${method} ₹${amt} for ${st.student_code}. Receipt ${receiptNumber}.`,
        ip: req.ip,
      });

      res.status(201).json({
        message: 'Offline payment recorded and PDF receipt generated.',
        transaction_id: txnId,
        receipt_number: receiptNumber,
      });
    } catch {
      res.status(500).json({ error: 'Failed to record offline payment.' });
    }
  });

  app.get('/api/payments/receipts', authenticate, (req, res) => {
    const db = getDb();
    let list = db.payment_receipts;
    if (req.user!.role === 'student') {
      list = list.filter((r) => r.student_id === req.user!.student_id);
    } else if (req.user!.role === 'coach' && !req.user!.can_view_payments) {
      res.status(403).json({ error: 'Insufficient permissions to view receipts.' });
      return;
    }

    const receipts = list
      .map((r) => {
        const p = db.payments.find((x) => x.id === r.payment_id);
        const st = db.students.find((x) => x.id === r.student_id);
        const su = st ? db.users.find((x) => x.id === st.user_id) : null;
        return {
          ...r,
          transaction_id: p?.transaction_id || '',
          payment_method: p?.payment_method || '',
          payment_status: p?.payment_status || '',
          paid_at: p?.paid_at || r.issued_at,
          student_code: st?.student_code || '',
          student_name: su?.full_name || '',
        };
      })
      .filter((r) => r.payment_status === 'SUCCESS')
      .sort((a, b) => b.issued_at.localeCompare(a.issued_at));

    res.json({ receipts });
  });

  app.get('/api/payments/receipts/:receiptNumber/download', authenticate, async (req, res) => {
    try {
      const db = getDb();
      const rc = db.payment_receipts.find((r) => r.receipt_number === req.params.receiptNumber);
      if (!rc) {
        res.status(404).json({ error: 'Receipt not found.' });
        return;
      }
      const p = db.payments.find((x) => x.id === rc.payment_id);
      if (!p || p.payment_status !== 'SUCCESS') {
        res.status(403).json({ error: 'Receipts are only issued for verified payments.' });
        return;
      }
      if (req.user!.role === 'student' && rc.student_id !== req.user!.student_id) {
        res.status(403).json({ error: 'Unauthorized receipt access.' });
        return;
      }
      const fullPath = resolveReceiptPath(rc.receipt_number);
      const st = db.students.find((s) => s.id === rc.student_id);
      const su = st ? db.users.find((u) => u.id === st.user_id) : null;
      const fp = db.fee_plans.find((f) => f.id === p.fee_plan_id);
      if (st && su) {
        await generateReceiptPDF({
          receipt_number: rc.receipt_number,
          transaction_id: p.transaction_id,
          payment_status: p.payment_status,
          paid_at: p.paid_at || rc.issued_at,
          student_name: su.full_name,
          student_code: st.student_code,
          coach_name: rc.coach_name,
          plan_name: fp?.plan_name || p.notes || 'Training Fee',
          billing_month: p.billing_month || rc.issued_at.slice(0, 7),
          payment_method: p.payment_method,
          amount: p.amount,
        });
      }
      res.download(fullPath, `${rc.receipt_number}.pdf`);
    } catch {
      res.status(500).json({ error: 'Unable to download receipt PDF.' });
    }
  });

  // ============================================================================
  // SUPER ADMIN ROUTES (PARVEEN)
  // ============================================================================
  app.get('/api/admin/overview', authenticate, requireSuperAdmin, (_req, res) => {
    const db = getDb();
    const thisMonth = new Date().toISOString().slice(0, 7);
    const thisYear = thisMonth.slice(0, 4);

    const monthly_collection = db.payments
      .filter((p) => p.payment_status === 'SUCCESS' && (p.paid_at || p.created_at).startsWith(thisMonth))
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const yearly_collection = db.payments
      .filter((p) => p.payment_status === 'SUCCESS' && (p.paid_at || p.created_at).startsWith(thisYear))
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const pending_fees_amount = db.payments
      .filter((p) => p.payment_status === 'PENDING')
      .reduce((acc, p) => acc + Number(p.amount), 0);

    const users = db.users.map(({ password_hash: _pw, ...safe }) => ({
      ...safe,
      can_view_payments: db.coaches.find((c) => c.user_id === safe.id)?.can_view_payments ?? 0,
    }));

    res.json({
      counts: {
        total_students: db.students.length,
        active_students: db.students.filter((s) => s.status === 'ACTIVE').length,
        total_coaches: db.coaches.filter((c) => c.status === 'ACTIVE').length,
        total_slots: db.training_slots.filter((s) => s.is_active === 1).length,
        monthly_collection,
        yearly_collection,
        pending_fees_amount,
        completed_payments_count: db.payments.filter((p) => p.payment_status === 'SUCCESS').length,
        pending_payments_count: db.payments.filter((p) => p.payment_status === 'PENDING').length,
      },
      logs: db.activity_logs.slice(0, 50),
      notifications: db.notifications.filter((n) => n.user_id === 1).slice(0, 25),
      users,
      feePlans: db.fee_plans,
      programmes: db.training_programmes,
    });
  });

  app.post('/api/admin/users', authenticate, requireSuperAdmin, (req, res) => {
    const {
      role,
      full_name,
      email,
      mobile,
      password,
      specialization,
      experience_years,
      age,
      post,
      certification,
      bio,
      achievements,
      address,
      photo_url,
      can_view_payments,
      fee_plan_id,
      assigned_coach_id,
      dob,
      gender,
      emergency_contact,
      dominant_hand,
      joining_date,
    } = req.body || {};
    if (!['coach', 'student', 'admin'].includes(role) || !full_name || !email || !mobile || !password || String(password).length < 6) {
      res.status(400).json({ error: 'Valid role, full name, email, mobile, and password (min 6 chars) are required.' });
      return;
    }
    const db = getDb();
    const emailClean = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === emailClean)) {
      res.status(409).json({ error: 'Email already exists.' });
      return;
    }
    const now = new Date().toISOString();
    const userId = nextId(db.users);
    let accountUid = '';

    if (role === 'student') {
      accountUid = `PAT-${new Date().getFullYear()}-${1001 + db.students.length}`;
    } else if (role === 'coach') {
      accountUid = `COACH-${String(db.coaches.length + 1).padStart(3, '0')}`;
    } else {
      accountUid = `ADM-${String(db.admin.length + 1).padStart(3, '0')}`;
    }

    const perms: Record<string, boolean> =
      role === 'coach'
        ? { view_assigned_students: true, manage_slots: true, mark_attendance: true, view_payments: Boolean(can_view_payments) }
        : role === 'admin'
        ? { manage_students: true, manage_slots: true, manage_payments: true }
        : { book_slots: true, pay_fees: true };

    db.users.push({
      id: userId,
      account_uid: accountUid,
      full_name: String(full_name).trim(),
      email: emailClean,
      mobile: String(mobile).trim(),
      password_hash: hashPassword(String(password)),
      role,
      permissions: perms,
      is_active: 1,
      last_login: null,
      created_at: now,
      updated_at: now,
    });

    if (role === 'coach') {
      const coachId = nextId(db.coaches);
      const parsedAge = Number(age);
      const parsedExp = Number(experience_years);
      db.coaches.push({
        id: coachId,
        user_id: userId,
        coach_code: `PTA-${String(coachId).padStart(3, '0')}`,
        is_head_coach: 0,
        specialization: specialization ? String(specialization).trim().slice(0, 120) : 'Tennis Coaching',
        experience_years: Number.isFinite(parsedExp) && parsedExp >= 0 ? Math.round(parsedExp) : 3,
        age: Number.isFinite(parsedAge) && parsedAge >= 16 ? Math.round(parsedAge) : 30,
        post: post ? String(post).trim().slice(0, 60) : 'Tennis Coach',
        certification: certification ? String(certification).trim().slice(0, 120) : 'Certified Tennis Coach',
        can_view_payments: can_view_payments ? 1 : 0,
        status: 'ACTIVE',
        created_at: now,
      });
      db.coach_profiles.push({
        id: nextId(db.coach_profiles),
        coach_id: coachId,
        gmail: emailClean,
        contact_number: String(mobile).trim(),
        bio: bio ? String(bio).slice(0, 600) : '',
        achievements: achievements ? String(achievements).slice(0, 400) : '',
        photo_url: sanitizeImageUrl(photo_url),
        address: address ? String(address).trim() : 'Microtech Greenburg, Sector 86, Gurugram, Haryana',
        updated_at: now,
      });
    } else if (role === 'student') {
      const plan = db.fee_plans.find((f) => f.id === Number(fee_plan_id)) || db.fee_plans[0];
      const studentId = nextId(db.students);
      db.students.push({
        id: studentId,
        user_id: userId,
        student_code: accountUid,
        assigned_coach_id: Number(assigned_coach_id) || 1,
        programme_id: plan?.programme_id || 1,
        fee_plan_id: plan?.id || 1,
        joining_date: joining_date || now.slice(0, 10),
        status: 'ACTIVE',
        created_at: now,
      });
      db.student_profiles.push({
        id: nextId(db.student_profiles),
        student_id: studentId,
        dob: dob || null,
        gender: gender || null,
        address: address || null,
        emergency_contact: emergency_contact || null,
        gmail: emailClean,
        photo_url: sanitizeImageUrl(photo_url),
        dominant_hand: dominant_hand === 'LEFT' ? 'LEFT' : 'RIGHT',
        updated_at: now,
      });
      if (plan) {
        db.payments.push({
          id: nextId(db.payments),
          transaction_id: `PATXN-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
          student_id: studentId,
          fee_plan_id: plan.id,
          amount: plan.amount,
          payment_method: 'UPI',
          upi_id: ACADEMY_UPI,
          gateway_order_id: null,
          gateway_payment_id: null,
          gateway_signature: null,
          payment_status: 'PENDING',
          is_offline: 0,
          recorded_by: req.user!.id,
          billing_month: now.slice(0, 7),
          notes: `${plan.plan_name} (${plan.days_per_week} days/week) — Admitted by Parveen Kumar`,
          paid_at: null,
          created_at: now,
        });
      }
    } else {
      db.admin.push({
        id: nextId(db.admin),
        user_id: userId,
        admin_code: accountUid,
        designation: 'Academy Administrator',
        is_super_admin: 0,
        access_level: 'RESTRICTED',
        created_at: now,
      });
    }

    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'ADMIN_CREATED_USER',
      entityType: 'users',
      entityId: userId,
      details: `Created ${role} ${full_name} (${accountUid}).`,
      ip: req.ip,
    });
    res.status(201).json({
      message: `${role} account created successfully.`,
      account_uid: accountUid,
      email: emailClean,
    });
  });

  app.delete('/api/admin/coaches/:coachId', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const coachId = Number(req.params.coachId);
    const coach = db.coaches.find((c) => c.id === coachId);
    if (!coach) {
      res.status(404).json({ error: 'Coach not found.' });
      return;
    }
    const user = db.users.find((u) => u.id === coach.user_id);
    if (coach.is_head_coach === 1 || user?.role === 'super_admin') {
      res.status(400).json({ error: 'Cannot delete the Head Coach / Super Admin account.' });
      return;
    }
    const fallbackCoachId = db.coaches.find((c) => c.is_head_coach === 1)?.id || 1;
    db.students.forEach((s) => {
      if (s.assigned_coach_id === coachId) s.assigned_coach_id = fallbackCoachId;
    });
    db.training_slots.forEach((sl) => {
      if (sl.coach_id === coachId) sl.coach_id = fallbackCoachId;
    });
    db.attendance.forEach((a) => {
      if (a.coach_id === coachId) a.coach_id = fallbackCoachId;
    });
    db.student_progress.forEach((p) => {
      if (p.coach_id === coachId) p.coach_id = fallbackCoachId;
    });
    db.coaches = db.coaches.filter((c) => c.id !== coachId);
    db.coach_profiles = db.coach_profiles.filter((cp) => cp.coach_id !== coachId);
    db.notifications = db.notifications.filter((n) => n.user_id !== coach.user_id);
    db.users = db.users.filter((u) => u.id !== coach.user_id);
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'ADMIN_DELETED_COACH',
      entityType: 'coaches',
      entityId: coachId,
      details: `Removed coach ${user?.full_name || coach.coach_code}.`,
      ip: req.ip,
    });
    res.json({ message: 'Coach removed successfully.' });
  });

  app.delete('/api/admin/students/:studentId', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const studentId = Number(req.params.studentId);
    const st = db.students.find((s) => s.id === studentId);
    if (!st) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const user = db.users.find((u) => u.id === st.user_id);
    db.students = db.students.filter((s) => s.id !== studentId);
    db.student_profiles = db.student_profiles.filter((sp) => sp.student_id !== studentId);
    db.slot_bookings = db.slot_bookings.filter((b) => b.student_id !== studentId);
    db.attendance = db.attendance.filter((a) => a.student_id !== studentId);
    db.payments = db.payments.filter((p) => p.student_id !== studentId);
    db.payment_receipts = db.payment_receipts.filter((r) => r.student_id !== studentId);
    db.student_progress = db.student_progress.filter((p) => p.student_id !== studentId);
    db.notifications = db.notifications.filter((n) => n.user_id !== st.user_id);
    db.users = db.users.filter((u) => u.id !== st.user_id);
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'ADMIN_DELETED_STUDENT',
      entityType: 'students',
      entityId: studentId,
      details: `Removed student ${user?.full_name || st.student_code}.`,
      ip: req.ip,
    });
    res.json({ message: 'Student removed successfully.' });
  });

  app.delete('/api/admin/users/:userId', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const targetId = Number(req.params.userId);
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'Cannot delete your own Super Admin account.' });
      return;
    }
    const u = db.users.find((x) => x.id === targetId);
    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const coach = db.coaches.find((c) => c.user_id === targetId);
    if (coach) {
      const fallbackCoachId = db.coaches.find((c) => c.is_head_coach === 1)?.id || 1;
      db.students.forEach((s) => {
        if (s.assigned_coach_id === coach.id) s.assigned_coach_id = fallbackCoachId;
      });
      db.training_slots.forEach((sl) => {
        if (sl.coach_id === coach.id) sl.coach_id = fallbackCoachId;
      });
      db.coaches = db.coaches.filter((c) => c.id !== coach.id);
      db.coach_profiles = db.coach_profiles.filter((cp) => cp.coach_id !== coach.id);
    }
    const st = db.students.find((s) => s.user_id === targetId);
    if (st) {
      db.students = db.students.filter((s) => s.id !== st.id);
      db.student_profiles = db.student_profiles.filter((sp) => sp.student_id !== st.id);
      db.slot_bookings = db.slot_bookings.filter((b) => b.student_id !== st.id);
      db.attendance = db.attendance.filter((a) => a.student_id !== st.id);
      db.payments = db.payments.filter((p) => p.student_id !== st.id);
      db.payment_receipts = db.payment_receipts.filter((r) => r.student_id !== st.id);
      db.student_progress = db.student_progress.filter((p) => p.student_id !== st.id);
    }
    db.admin = db.admin.filter((a) => a.user_id !== targetId);
    db.notifications = db.notifications.filter((n) => n.user_id !== targetId);
    db.users = db.users.filter((x) => x.id !== targetId);
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'ADMIN_DELETED_USER',
      entityType: 'users',
      entityId: targetId,
      details: `Deleted account ${u.full_name} (${u.account_uid}).`,
      ip: req.ip,
    });
    res.json({ message: `Deleted account ${u.full_name}.` });
  });

  app.put('/api/admin/users/:userId/status', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const targetId = Number(req.params.userId);
    if (targetId === req.user!.id) {
      res.status(400).json({ error: 'Cannot deactivate your own Super Admin account.' });
      return;
    }
    const u = db.users.find((x) => x.id === targetId);
    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const active = req.body?.is_active ? 1 : 0;
    u.is_active = active;
    const coach = db.coaches.find((c) => c.user_id === targetId);
    if (coach) coach.status = active ? 'ACTIVE' : 'INACTIVE';
    const student = db.students.find((s) => s.user_id === targetId);
    if (student) student.status = active ? 'ACTIVE' : 'INACTIVE';
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: active ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'users',
      entityId: targetId,
      details: `Set ${u.full_name} status to ${active ? 'ACTIVE' : 'INACTIVE'}.`,
      ip: req.ip,
    });
    res.json({ message: `Account ${active ? 'activated' : 'deactivated'}.` });
  });

  app.put('/api/admin/users/:userId/role', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const targetId = Number(req.params.userId);
    const u = db.users.find((x) => x.id === targetId);
    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { role, can_view_payments } = req.body || {};
    if (role && ['super_admin', 'admin', 'coach', 'student'].includes(role)) {
      u.role = role;
    }
    const coach = db.coaches.find((c) => c.user_id === targetId);
    if (coach && can_view_payments !== undefined) {
      coach.can_view_payments = can_view_payments ? 1 : 0;
      u.permissions = { ...u.permissions, view_payments: Boolean(can_view_payments) };
    }
    saveDb();
    res.json({ message: 'Role and permissions updated.' });
  });

  app.put('/api/admin/users/:userId/reset-password', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const { new_password } = req.body || {};
    if (!new_password || String(new_password).length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const u = db.users.find((x) => x.id === Number(req.params.userId));
    if (!u) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    u.password_hash = hashPassword(String(new_password));
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'ADMIN_PASSWORD_RESET',
      entityType: 'users',
      entityId: u.id,
      details: `Password reset for ${u.full_name}.`,
      ip: req.ip,
    });
    res.json({ message: 'Password reset successfully.' });
  });

  app.put('/api/admin/students/:studentId/assign-coach', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const st = db.students.find((s) => s.id === Number(req.params.studentId));
    if (!st) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    st.assigned_coach_id = Number(req.body?.coach_id) || 1;
    saveDb();
    res.json({ message: 'Coach assigned to student.' });
  });

  app.get('/api/admin/fee-plans', authenticate, (_req, res) => {
    res.json({ feePlans: getDb().fee_plans });
  });

  app.post('/api/admin/fee-plans', authenticate, requireSuperAdmin, (req, res) => {
    const { plan_name, days_per_week, billing_cycle, amount, features } = req.body || {};
    if (!plan_name || !amount) {
      res.status(400).json({ error: 'Plan name and amount are required.' });
      return;
    }
    const db = getDb();
    db.fee_plans.push({
      id: nextId(db.fee_plans),
      plan_name: String(plan_name).trim(),
      programme_id: null,
      days_per_week: Number(days_per_week) || 3,
      billing_cycle: billing_cycle || 'MONTHLY',
      amount: Number(amount),
      features: String(features || ''),
      is_popular: 0,
      is_active: 1,
      created_at: new Date().toISOString(),
    });
    saveDb();
    res.status(201).json({ message: 'Fee plan created.' });
  });

  app.put('/api/admin/fee-plans/:id', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const fp = db.fee_plans.find((f) => f.id === Number(req.params.id));
    if (!fp) {
      res.status(404).json({ error: 'Fee plan not found.' });
      return;
    }
    const { plan_name, amount, days_per_week, features, is_active } = req.body || {};
    if (plan_name) fp.plan_name = String(plan_name).trim();
    if (amount !== undefined) fp.amount = Number(amount);
    if (days_per_week !== undefined) fp.days_per_week = Number(days_per_week);
    if (features !== undefined) fp.features = String(features);
    if (is_active !== undefined) fp.is_active = is_active ? 1 : 0;
    saveDb();
    res.json({ message: 'Fee plan updated.' });
  });

  app.post('/api/admin/announcements', authenticate, requireSuperAdmin, (req, res) => {
    const { title, message, target_role } = req.body || {};
    if (!title || !message) {
      res.status(400).json({ error: 'Title and message are required.' });
      return;
    }
    const db = getDb();
    const recipients = db.users.filter(
      (u) => u.is_active === 1 && (!target_role || target_role === 'ALL' || u.role === target_role)
    );
    recipients.forEach((r) => addNotification(r.id, String(title), String(message), 'ANNOUNCEMENT'));
    res.json({ message: `Announcement sent to ${recipients.length} users.` });
  });

  // ============================================================================
  // REPORTS & ANALYTICS + EXPORT
  // ============================================================================
  app.get('/api/reports/analytics', authenticate, requireSuperAdmin, (_req, res) => {
    const db = getDb();
    const thisMonth = new Date().toISOString().slice(0, 7);
    const thisYear = thisMonth.slice(0, 4);

    const monthMap = new Map<string, { collected: number; pending: number }>();
    db.payments.forEach((p) => {
      const m = (p.paid_at || p.created_at).slice(0, 7);
      const curr = monthMap.get(m) || { collected: 0, pending: 0 };
      if (p.payment_status === 'SUCCESS') curr.collected += Number(p.amount);
      if (p.payment_status === 'PENDING') curr.pending += Number(p.amount);
      monthMap.set(m, curr);
    });

    const monthlyRevenue = Array.from(monthMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month_label, vals]) => ({ month_label, ...vals }));

    const slotOccupancy = db.training_slots
      .filter((s) => s.is_active === 1)
      .map((s) => ({
        title: s.title,
        max_capacity: s.max_capacity,
        booked_count: db.slot_bookings.filter((b) => b.slot_id === s.id && b.status === 'APPROVED').length,
      }));

    const attendanceCount: Record<string, number> = {};
    db.attendance.forEach((a) => {
      attendanceCount[a.status] = (attendanceCount[a.status] || 0) + 1;
    });
    const attendanceStats = Object.entries(attendanceCount).map(([status, count]) => ({ status, count }));

    const coachPerformance = db.coaches.map((c) => ({
      coach_name: getCoachName(db, c.id),
      coach_code: c.coach_code,
      active_students: db.students.filter((s) => s.assigned_coach_id === c.id && s.status === 'ACTIVE').length,
      active_slots: db.training_slots.filter((s) => s.coach_id === c.id && s.is_active === 1).length,
      sessions_conducted: db.attendance.filter((a) => a.coach_id === c.id && a.status === 'PRESENT').length,
    }));

    const planDistribution = db.fee_plans.map((fp) => ({
      name: `${fp.days_per_week} Days/Wk (₹${fp.amount})`,
      students: db.students.filter((s) => s.fee_plan_id === fp.id).length,
    }));

    res.json({
      summary: {
        total_students: db.students.length,
        total_coaches: db.coaches.filter((c) => c.status === 'ACTIVE').length,
        active_students: db.students.filter((s) => s.status === 'ACTIVE').length,
        monthly_collections: db.payments
          .filter((p) => p.payment_status === 'SUCCESS' && (p.paid_at || p.created_at).startsWith(thisMonth))
          .reduce((a, p) => a + Number(p.amount), 0),
        yearly_collections: db.payments
          .filter((p) => p.payment_status === 'SUCCESS' && (p.paid_at || p.created_at).startsWith(thisYear))
          .reduce((a, p) => a + Number(p.amount), 0),
        pending_fees: db.payments
          .filter((p) => p.payment_status === 'PENDING')
          .reduce((a, p) => a + Number(p.amount), 0),
        completed_payments: db.payments.filter((p) => p.payment_status === 'SUCCESS').length,
      },
      monthlyRevenue,
      slotOccupancy,
      attendanceStats,
      coachPerformance,
      planDistribution,
    });
  });

  app.get('/api/reports/export', authenticate, requireSuperAdmin, (req, res) => {
    const db = getDb();
    const type = String(req.query.type || 'payments');
    const format = req.query.format === 'csv' ? 'csv' : 'xlsx';

    let rows: Array<Record<string, unknown>> = [];
    if (type === 'payments') {
      rows = db.payments.map((p) => {
        const st = db.students.find((s) => s.id === p.student_id);
        const su = st ? db.users.find((u) => u.id === st.user_id) : null;
        const rc = db.payment_receipts.find((r) => r.payment_id === p.id);
        return {
          TransactionID: p.transaction_id,
          StudentID: st?.student_code || '',
          StudentName: su?.full_name || '',
          AmountINR: p.amount,
          Method: p.payment_method,
          Status: p.payment_status,
          BillingMonth: p.billing_month || '',
          Receipt: rc?.receipt_number || '',
        };
      });
    } else if (type === 'students') {
      rows = db.students.map((s) => {
        const u = db.users.find((x) => x.id === s.user_id);
        const fp = db.fee_plans.find((f) => f.id === s.fee_plan_id);
        return {
          StudentID: s.student_code,
          Name: u?.full_name || '',
          Email: u?.email || '',
          Mobile: u?.mobile || '',
          Plan: fp?.plan_name || '',
          MonthlyFee: fp?.amount || '',
          Coach: getCoachName(db, s.assigned_coach_id),
          Status: s.status,
        };
      });
    } else if (type === 'coaches') {
      rows = db.coaches.map((c) => {
        const u = db.users.find((x) => x.id === c.user_id);
        return {
          CoachCode: c.coach_code,
          Name: u?.full_name || '',
          Email: u?.email || '',
          Mobile: u?.mobile || '',
          Specialization: c.specialization,
          ExperienceYears: c.experience_years,
          Status: c.status,
        };
      });
    } else {
      rows = db.attendance.map((a) => {
        const st = db.students.find((s) => s.id === a.student_id);
        const su = st ? db.users.find((u) => u.id === st.user_id) : null;
        return {
          Date: a.attendance_date,
          StudentID: st?.student_code || '',
          StudentName: su?.full_name || '',
          Status: a.status,
          Notes: a.notes || '',
        };
      });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, type.toUpperCase());

    if (format === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(ws);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="pro_ace_${type}.csv"`);
      res.send(csv);
    } else {
      const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="pro_ace_${type}.xlsx"`);
      res.send(buf);
    }
  });

  // ============================================================================
  // SAFE DATABASE EXPLORER (PARVEEN ONLY)
  // ============================================================================
  app.get('/api/database/tables', authenticate, requireSuperAdmin, (_req, res) => {
    res.json({ tables: ALLOWED_TABLES });
  });

  app.get('/api/database/:table', authenticate, requireSuperAdmin, (req, res) => {
    const table = req.params.table as keyof AcademyDatabase;
    if (!ALLOWED_TABLES.includes(table)) {
      res.status(400).json({ error: 'Invalid or restricted table name.' });
      return;
    }
    const db = getDb();
    const search = String(req.query.search || '').trim().toLowerCase();
    const rawRows = db[table] as unknown as Array<Record<string, unknown>>;

    const sanitized = rawRows.map((row) => {
      if (table === 'users') {
        return { ...row, password_hash: '******** (scrypt protected)' };
      }
      return row;
    });

    const filtered = search
      ? sanitized.filter((r) =>
          Object.entries(r).some(
            ([k, v]) => k !== 'password_hash' && String(v ?? '').toLowerCase().includes(search)
          )
        )
      : sanitized;

    const columns = sanitized.length ? Object.keys(sanitized[0]) : ['id'];
    res.json({ table, columns, rows: filtered.slice(0, 200) });
  });

  app.put('/api/database/:table/:id', authenticate, requireSuperAdmin, (req, res) => {
    const table = req.params.table as keyof AcademyDatabase;
    if (!ALLOWED_TABLES.includes(table)) {
      res.status(400).json({ error: 'Invalid table name.' });
      return;
    }
    const db = getDb();
    const rows = db[table] as unknown as Array<Record<string, unknown>>;
    const row = rows.find((r) => Number(r.id) === Number(req.params.id));
    if (!row) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    const blocked = new Set(['id', 'password_hash', 'created_at']);
    for (const [key, val] of Object.entries(req.body || {})) {
      if (!blocked.has(key) && key in row) {
        row[key] = val;
      }
    }
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'DB_RECORD_UPDATED',
      entityType: table,
      entityId: req.params.id,
      details: `Edited record #${req.params.id} in ${table}.`,
      ip: req.ip,
    });
    res.json({ message: `Record #${req.params.id} in ${table} updated.` });
  });

  app.delete('/api/database/:table/:id', authenticate, requireSuperAdmin, (req, res) => {
    const table = req.params.table as keyof AcademyDatabase;
    if (!ALLOWED_TABLES.includes(table)) {
      res.status(400).json({ error: 'Invalid table name.' });
      return;
    }
    const id = Number(req.params.id);
    if (table === 'users' && id === req.user!.id) {
      res.status(400).json({ error: 'Cannot delete the active Super Admin account.' });
      return;
    }
    const db = getDb();
    const rows = db[table] as unknown as Array<Record<string, unknown>>;
    const idx = rows.findIndex((r) => Number(r.id) === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Record not found.' });
      return;
    }
    rows.splice(idx, 1);
    saveDb();
    logActivity({
      userId: req.user!.id,
      actorName: req.user!.full_name,
      actorRole: req.user!.role,
      action: 'DB_RECORD_DELETED',
      entityType: table,
      entityId: id,
      details: `Deleted record #${id} from ${table}.`,
      ip: req.ip,
    });
    res.json({ message: `Record #${id} deleted from ${table}.` });
  });

  // ============================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC DIST (PROD)
  // ============================================================================
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PRO ACE TENNIS ACADEMY running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
