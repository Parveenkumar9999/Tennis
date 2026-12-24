import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Lock, LogIn, Mail, MapPin, Phone, Star, Upload, User as UserIcon, UserPlus, Zap } from 'lucide-react';
import { apiRequest, formatINR, formatTime12h } from '../api.ts';
import type { AppRoute, PublicOverview, User } from '../types.ts';
import { CoachFlipCard } from './CoachFlipCard.tsx';
import { Footer } from './Layout.tsx';

const HERO_IMG = '/src/assets/images/hero_tennis_court_1798005338641.jpg';
const FACILITY_IMG = '/src/assets/images/academy_facility_courts_1798005333650.jpg';
const ACADEMY_GROUP_IMG = '/assets/aistudio/image_7b16428b.png';

interface CommonProps {
  overview: PublicOverview;
  user?: User | null;
  onNavigate: (route: AppRoute) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onCoachLogin?: (email: string) => void;
}

export const HomePage: React.FC<CommonProps> = ({ overview, onNavigate, onCoachLogin }) => {
  return (
    <div className="overflow-x-hidden">
      {/* Original Project Full-Bleed Stadium Court Hero */}
      <section className="relative flex min-h-[500px] w-full items-end overflow-hidden border-b border-white/10 bg-[#020B12] sm:min-h-[580px] lg:min-h-[640px]">
        <img
          src={HERO_IMG}
          alt="PRO ACE TENNIS ACADEMY floodlit stadium court"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060D1A] via-[#060D1A]/55 to-[#060D1A]/25" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#9AE600] uppercase sm:text-sm">
              <MapPin className="h-4 w-4 shrink-0" />
              Microtech Greenburg, Sector 86, Gurugram, Haryana
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold uppercase leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl">
              PRO ACE <span className="text-[#9AE600]">Tennis Academy</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base lg:text-lg">
              Build your tennis skills with structured coaching for kids, juniors, and adults.
              3 days/week at ₹2,500/mo or 5 days/week at ₹3,000/mo.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onNavigate('register-student')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#9AE600] px-6 py-3 text-sm font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
              >
                Register Student <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('slots')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/25 bg-[#060D1A]/60 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#9AE600] hover:text-[#9AE600]"
              >
                Browse Training Slots
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Proof Strip (4-column full-width below hero) */}
      <section className="border-b border-white/10 bg-[#0B1526]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-white/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-5 sm:px-6 sm:py-6">
            <div className="font-mono text-xl font-semibold text-white tabular-nums sm:text-2xl">
              {overview.stats.active_students}+
            </div>
            <div className="mt-1 text-xs text-slate-400">Active enrolled students</div>
          </div>
          <div className="px-4 py-5 sm:px-6 sm:py-6 border-l border-white/10 sm:border-l-0">
            <div className="font-mono text-xl font-semibold text-white tabular-nums sm:text-2xl">
              {overview.stats.active_coaches}
            </div>
            <div className="mt-1 text-xs text-slate-400">Certified academy coaches</div>
          </div>
          <div className="px-4 py-5 sm:px-6 sm:py-6">
            <div className="font-mono text-xl font-semibold text-[#9AE600] tabular-nums sm:text-2xl">
              ₹2,500 / mo
            </div>
            <div className="mt-1 text-xs text-slate-400">3 days per week training</div>
          </div>
          <div className="px-4 py-5 sm:px-6 sm:py-6 border-l border-white/10 sm:border-l-0">
            <div className="font-mono text-xl font-semibold text-[#9AE600] tabular-nums sm:text-2xl">
              ₹3,000 / mo
            </div>
            <div className="mt-1 text-xs text-slate-400">5 days per week training</div>
          </div>
        </div>
      </section>

      {/* Monthly Fee Plans (Crystal-clear comparison for 3-day ₹2,500 vs 5-day ₹3,000) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#9AE600]">Monthly Membership Plans</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
              Transparent Weekly Training Fees
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono">
            Pay via UPI: {overview.academyUpi} · Instant PDF receipt
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:mt-10 sm:gap-6 md:grid-cols-2">
          {overview.feePlans.map((plan) => (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-lg border p-5 sm:p-8 ${
                plan.days_per_week === 5
                  ? 'border-[#9AE600]/60 bg-[#0B1526]'
                  : 'border-white/10 bg-[#0B1526]'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 sm:gap-4">
                  <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">{plan.plan_name}</h3>
                  <span className="text-xs font-medium text-slate-400">
                    {plan.days_per_week === 5 ? 'Recommended' : 'Standard'}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-semibold text-[#9AE600] tabular-nums">
                    {formatINR(plan.amount)}
                  </span>
                  <span className="text-sm text-slate-400">/ month · {plan.days_per_week} days per week</span>
                </div>
                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm text-slate-300">
                  {plan.features.split('·').map((feat) => (
                    <div key={feat} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-[#9AE600]" />
                      <span>{feat.trim()}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('register-student')}
                className="mt-8 w-full cursor-pointer rounded-md bg-[#9AE600] px-5 py-2.5 text-sm font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
              >
                Enroll in {plan.days_per_week}-Day Plan
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Academy Community & Real Batch Photo */}
      <section id="academy-gallery" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20 scroll-mt-16">
        <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0B1526]">
              <img
                src={ACADEMY_GROUP_IMG}
                alt="PRO ACE TENNIS ACADEMY players and coach on court"
                referrerPolicy="no-referrer"
                className="aspect-square w-full object-cover object-center"
              />
            </div>
          </div>
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[#9AE600]">On Our Courts</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              Our Players & Training Community
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
              Every morning and evening batch brings together dedicated learners, fitness players, and
              competitive athletes training side by side at PRO ACE TENNIS ACADEMY.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/10 pt-6 text-sm">
              <div>
                <div className="font-mono text-xl font-semibold text-[#9AE600] tabular-nums">
                  ₹2,500 / mo
                </div>
                <div className="mt-1 text-xs text-slate-400">3 days per week batch</div>
              </div>
              <div>
                <div className="font-mono text-xl font-semibold text-[#9AE600] tabular-nums">
                  ₹3,000 / mo
                </div>
                <div className="mt-1 text-xs text-slate-400">5 days per week batch</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('register-student')}
              className="mt-8 inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#9AE600] px-6 py-3 text-sm font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
            >
              Join Our Next Batch <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Coaching Faculty & Enrolled Students Columns */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#9AE600]">Academy Roster</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Coaches &amp; Students</h2>
            <p className="mt-1 text-xs text-slate-400">
              Tap any coach ID card to flip for profile &amp; login (auto-flips back in 10s).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('register-coach')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/20 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#9AE600] hover:text-[#9AE600]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Coach Register
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register-student')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#9AE600] px-3.5 py-2 text-xs font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Student Register
            </button>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-8 sm:mt-10 lg:grid-cols-12">
          {/* Coaches Column */}
          <div className="lg:col-span-8">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-2">
              <h3 className="font-display text-2xl font-bold text-white">
                Coaches <span className="font-mono text-sm font-normal text-[#9AE600]">({overview.coaches.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('coaches')}
                className="cursor-pointer text-xs font-medium text-[#9AE600] hover:underline"
              >
                View all coaches
              </button>
            </div>
            <div className="grid justify-items-center gap-6 sm:grid-cols-2 sm:gap-8">
              {overview.coaches.map((coach) => (
                <CoachFlipCard
                  key={coach.id}
                  coach={coach}
                  onCoachLogin={onCoachLogin}
                />
              ))}
            </div>
          </div>

          {/* Students Column */}
          <div className="lg:col-span-4">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-2">
              <h3 className="font-display text-2xl font-bold text-white">
                Students{' '}
                <span className="font-mono text-sm font-normal text-[#9AE600]">
                  ({overview.students?.length ?? overview.stats.active_students})
                </span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="cursor-pointer text-xs font-medium text-[#9AE600] hover:underline"
              >
                Student Login
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B1526] p-5">
              {(overview.students || []).length > 0 ? (
                <div className="divide-y divide-white/10">
                  {(overview.students || []).map((st) => {
                    const initials = st.full_name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() || '')
                      .join('');
                    return (
                      <div key={st.id} className="flex items-center gap-3.5 py-3.5 first:pt-1 last:pb-1">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#9AE600]/60 bg-[#9AE600]/12 font-mono text-xs font-bold text-[#9AE600]">
                          {initials || 'ST'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-white">{st.full_name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400">
                            <span className="font-mono text-slate-300">{st.student_code}</span>
                            <span>·</span>
                            <span className="text-[#9AE600]">{st.days_per_week} Days/Week</span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-400">
                            Coach: <span className="text-slate-200">{st.coach_name}</span>
                            {st.dominant_hand ? ` · ${st.dominant_hand === 'LEFT' ? 'Left-Hand' : 'Right-Hand'}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-slate-400">
                  Enrolled students appear here once registered.
                </p>
              )}

              <div className="mt-5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate('register-student')}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2.5 text-xs font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
                >
                  Join as Student <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Slots Preview & Testimonials */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-3xl font-bold text-white">Daily Court Batches</h2>
              <button
                type="button"
                onClick={() => onNavigate('slots')}
                className="cursor-pointer text-xs text-[#9AE600] hover:underline"
              >
                All batches
              </button>
            </div>
            <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
              {overview.slots.map((slot) => (
                <div key={slot.id} className="py-3.5">
                  <div className="font-medium text-white">{slot.title}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                    <span className="font-mono tabular-nums text-[#9AE600]">
                      {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                    </span>
                    <span className="text-slate-400">{slot.available_days}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#9AE600]">Real Stories. Real Progress.</p>
                <h2 className="font-display text-3xl font-bold text-white">Parent &amp; Player Feedback</h2>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              {[
                {
                  quote:
                    'Within just 3 months in the 5-day batch, our son transformed from a shy beginner into a confident competitor with sharp footwork, discipline, and real love for tennis.',
                  author: 'Rajesh Sharma',
                  meta: 'Father of Aarav · 5 Days/Week Batch',
                },
                {
                  quote:
                    'Every champion starts with the right mentor. Coach Vinod and Head Coach Parveen give personal attention to every player — my daughter looks forward to every session after school!',
                  author: 'Priya Malhotra',
                  meta: 'Mother of Ananya · Beginner to Intermediate',
                },
                {
                  quote:
                    'Joining the weekend Adults Batch at Microtech Greenburg was the best fitness decision of my year. Great energy, supportive players, and genuinely top-level coaching.',
                  author: 'Amit Verma',
                  meta: 'Adult Player · Sat & Sun Batch',
                },
                {
                  quote:
                    'Don’t wait for the "right day" to start. The courts, structured drills, and motivating coaches here push you to become stronger, faster, and more confident every single week.',
                  author: 'Neha Kapoor',
                  meta: 'Parent · Sector 86, Gurugram',
                },
              ].map((item) => (
                <div
                  key={item.author}
                  className="rounded-lg border border-white/10 bg-[#0B1526] p-5 transition-colors hover:border-[#9AE600]/45"
                >
                  <div className="mb-2 flex items-center gap-0.5 text-[#9AE600]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-[#9AE600]" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">&ldquo;{item.quote}&rdquo;</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                    <span className="font-semibold text-white">{item.author}</span>
                    <span className="text-slate-400">{item.meta}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#9AE600]/30 bg-[#9AE600]/10 px-5 py-4">
              <div>
                <div className="font-display text-lg font-bold text-white">
                  Ready to Start Your Tennis Journey?
                </div>
                <div className="text-xs text-slate-300">
                  Admissions open for Kids, Juniors &amp; Adults at Microtech Greenburg, Sector 86.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('register-student')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#9AE600] px-4 py-2 text-xs font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
              >
                Join Academy <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};

export const AboutPage: React.FC<CommonProps> = ({ onNavigate }) => (
  <div>
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-medium text-[#9AE600]">About PRO ACE TENNIS ACADEMY</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">
        Built for Consistent Progress Every Week
      </h1>
      <p className="mt-5 max-w-3xl text-base leading-relaxed text-slate-300">
        Led by Head Coach & Super Admin <strong className="text-white">Parveen</strong>, PRO ACE TENNIS ACADEMY
        combines ITF-aligned technical coaching, court conditioning, and a complete digital portal for students,
        coaches, and parents.
      </p>
      <div className="mt-8 grid gap-6 sm:mt-10 md:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0B1526]">
          <img
            src={ACADEMY_GROUP_IMG}
            alt="PRO ACE TENNIS ACADEMY players and coach group photo"
            referrerPolicy="no-referrer"
            className="h-full max-h-[420px] w-full object-cover object-center"
          />
        </div>
        <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0B1526]">
          <img
            src={FACILITY_IMG}
            alt="Championship tennis courts facility"
            referrerPolicy="no-referrer"
            className="h-full max-h-[420px] w-full object-cover object-center"
          />
        </div>
      </div>
      <div className="mt-10 grid gap-6 border-t border-white/10 pt-8 sm:mt-12 sm:gap-8 sm:pt-10 md:grid-cols-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">6 Floodlit Courts</h3>
          <p className="mt-2 text-sm text-slate-400">
            Cushioned acrylic hard courts open for morning and evening batches year-round.
          </p>
        </div>
        <div>
          <h3 className="font-display text-2xl font-bold text-white">Simple Monthly Fees</h3>
          <p className="mt-2 text-sm text-slate-400">
            Choose 3 days per week at ₹2,500/month or 5 days per week at ₹3,000/month with zero hidden charges.
          </p>
        </div>
        <div>
          <h3 className="font-display text-2xl font-bold text-white">Verified Records</h3>
          <p className="mt-2 text-sm text-slate-400">
            Digital attendance logs, coach stroke ratings, and downloadable PDF payment receipts.
          </p>
        </div>
      </div>
    </div>
    <Footer onNavigate={onNavigate} />
  </div>
);

export const CoachesPublicPage: React.FC<CommonProps> = ({ overview, onNavigate, onCoachLogin }) => (
  <div>
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-6 sm:pb-8">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Academy Faculty</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">Our Coaching Team</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Tap any coach card to flip it and view mobile number, post, age, experience, and certification.
            Cards automatically return to the front after 10 seconds or when your cursor leaves.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => (onCoachLogin ? onCoachLogin('') : onNavigate('login'))}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#9AE600]/60 bg-[#9AE600]/10 px-4 py-2.5 text-sm font-semibold text-[#A3F000] transition-colors hover:bg-[#9AE600]/20"
          >
            <LogIn className="h-4 w-4" />
            Coach Login
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register-coach')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#9AE600] px-4 py-2.5 text-sm font-bold text-[#060D1A] transition-colors hover:bg-[#b0f71e]"
          >
            <UserPlus className="h-4 w-4" />
            Register as Coach
          </button>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-4xl justify-items-center gap-8 sm:mt-12 sm:grid-cols-2 sm:gap-10">
        {overview.coaches.map((coach) => (
          <CoachFlipCard
            key={coach.id}
            coach={coach}
            onCoachLogin={onCoachLogin}
          />
        ))}
      </div>
    </div>
    <Footer onNavigate={onNavigate} />
  </div>
);

export const ProgrammesPublicPage: React.FC<CommonProps> = ({ overview, onNavigate }) => (
  <div>
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-medium text-[#9AE600]">Structured Weekly Schedules</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">Training Programmes & Monthly Fees</h1>

      <div className="mt-8 overflow-x-auto rounded-lg border border-white/10 bg-[#0B1526] sm:mt-10">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-6 py-4 font-medium">Programme</th>
              <th className="px-6 py-4 font-medium">Level</th>
              <th className="px-6 py-4 font-medium">Age Group</th>
              <th className="px-6 py-4 font-medium">Weekly Schedule</th>
              <th className="px-6 py-4 text-right font-medium">Monthly Fee</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {overview.programmes.map((p) => (
              <tr key={p.id} className="hover:bg-white/[0.02]">
                <td className="px-6 py-4">
                  <div className="font-semibold text-white">{p.title}</div>
                  <div className="mt-1 text-xs text-slate-400 max-w-md">{p.description}</div>
                </td>
                <td className="px-6 py-4 text-xs text-slate-300">{p.level}</td>
                <td className="px-6 py-4 text-slate-300">{p.age_group}</td>
                <td className="px-6 py-4 font-mono text-slate-200 tabular-nums">
                  {p.sessions_per_week} days / week
                </td>
                <td className="px-6 py-4 text-right font-mono font-semibold text-[#9AE600] tabular-nums">
                  {formatINR(p.monthly_fee)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:mt-10 sm:p-6">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">Ready to start this month?</h3>
          <p className="text-sm text-slate-400">
            Pick 3 days/week (₹2,500/mo) or 5 days/week (₹3,000/mo) during student registration.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('register-student')}
          className="cursor-pointer rounded-md bg-[#9AE600] px-5 py-2.5 text-sm font-bold text-[#060D1A]"
        >
          Register Now
        </button>
      </div>
    </div>
    <Footer onNavigate={onNavigate} />
  </div>
);

export const SlotsPublicPage: React.FC<CommonProps> = ({ overview, onNavigate }) => (
  <div>
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Live Court Schedule</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">Available Training Slots</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('register-student')}
          className="cursor-pointer rounded-md bg-[#9AE600] px-5 py-2.5 text-sm font-bold text-[#060D1A]"
        >
          Register to Book Slot
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
        {overview.slots.map((s) => (
          <div key={s.id} className="rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-6">
            <h3 className="font-display text-2xl font-bold text-white">{s.title}</h3>
            <div className="mt-4 space-y-2.5 border-t border-white/10 pt-4 text-sm">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="text-xs text-slate-400">Training Time</span>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#9AE600]">
                  {formatTime12h(s.start_time)} – {formatTime12h(s.end_time)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="text-xs text-slate-400">Training Days</span>
                <span className="font-medium text-slate-200">{s.available_days}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
    <Footer onNavigate={onNavigate} />
  </div>
);

export const ContactPage: React.FC<CommonProps> = ({ onNavigate, onNotify }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, message }),
      });
      onNotify(res.message);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 md:grid-cols-2 lg:px-8">
        <div>
          <p className="text-xs font-medium text-[#9AE600]">Enquiries & Trials</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-5xl">Contact Our Academy</h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Reach out for trial sessions, batch timings, or enrollment guidance for the 3-day (₹2,500/mo) and
            5-day (₹3,000/mo) monthly coaching plans.
          </p>
          <div className="mt-8 space-y-4 text-sm text-slate-300">
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-[#9AE600]" />
              <span className="font-mono">+91 8506077343</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-[#9AE600]" />
              <span>info@proacetennis.com</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-[#9AE600]" />
              <span>Microtech Greenburg, Sector 86, Gurugram, Haryana</span>
            </div>
            <p className="pt-2 font-mono text-xs text-slate-400">
              Official Academy UPI ID: <span className="text-[#9AE600]">8506077343@fam</span>
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold text-white">Send an Enquiry</h2>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Full Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#9AE600]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Phone Number</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#9AE600]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Email (optional)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#9AE600]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#9AE600]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-md bg-[#9AE600] px-5 py-2.5 text-sm font-bold text-[#060D1A] disabled:opacity-50"
          >
            {submitting ? 'Sending...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>
      <Footer onNavigate={onNavigate} />
    </div>
  );
};

interface AuthProps {
  overview: PublicOverview;
  onAuth: (token: string, user: User) => void;
  onNavigate: (route: AppRoute) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const LoginPage: React.FC<Omit<AuthProps, 'overview'> & { prefillIdentifier?: string }> = ({
  onAuth,
  onNavigate,
  onNotify,
  prefillIdentifier,
}) => {
  const [identifier, setIdentifier] = useState(prefillIdentifier || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (prefillIdentifier !== undefined) {
      setIdentifier(prefillIdentifier);
    }
  }, [prefillIdentifier]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      onAuth(res.token, res.user);
      onNotify(`Signed in as ${res.user.full_name}`);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-4rem)] bg-[#0B0D0E] lg:grid-cols-2">
      {/* Left Hero Visual Panel */}
      <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden p-6 sm:min-h-[340px] sm:p-12 lg:p-14">
        <img
          src={FACILITY_IMG}
          alt="PRO ACE TENNIS ACADEMY courts"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0E]/92 via-[#0B0D0E]/55 to-[#0B0D0E]/45" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-2.5">
          <Zap className="h-5 w-5 fill-[#C4FF0E] text-[#C4FF0E] sm:h-6 sm:w-6" />
          <span className="font-display text-xl font-bold tracking-wide text-white sm:text-2xl">
            PRO ACE Tennis Academy
          </span>
        </div>

        {/* Big Potential Headline */}
        <div className="relative z-10 my-6 sm:my-10">
          <h1 className="font-display text-5xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl lg:text-[84px]">
            <span className="block text-white">Unleash</span>
            <span className="block text-[#C4FF0E]">Your</span>
            <span className="block text-[#C4FF0E]">Potential</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200/95 sm:mt-5 sm:text-base">
            Join the academy community at Microtech Greenburg, Sector 86, Gurugram. Track your progress, book
            batches, and level up your game.
          </p>

          <div className="mt-8 flex items-center gap-3.5">
            <div className="flex -space-x-2.5">
              {['PK', 'VK', 'AS'].map((ini) => (
                <div
                  key={ini}
                  className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0B0D0E] bg-[#16272B] font-mono text-xs font-bold text-white"
                >
                  {ini}
                </div>
              ))}
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0B0D0E] bg-[#C4FF0E] font-mono text-[11px] font-extrabold text-[#0B0D0E]">
                +100
              </div>
            </div>
            <span className="text-sm font-semibold text-white">Players training on our courts</span>
          </div>
        </div>
      </div>

      {/* Right Dark Sign In Form Panel */}
      <div className="flex items-center justify-center bg-[#0B0D0E] px-6 py-14 sm:px-12 lg:px-16">
        <div className="w-full max-w-md">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-3xl font-bold tracking-tight text-white">Sign In</h2>
            <button
              type="button"
              onClick={() => onNavigate('register-student')}
              className="cursor-pointer text-sm font-medium text-slate-300 hover:text-[#C4FF0E]"
            >
              Create Account
            </button>
          </div>
          <p className="mt-1.5 text-sm text-slate-400">
            Fill in your details to access your academy portal.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-xs font-semibold text-white">
                Email, Account ID, or Mobile
              </label>
              <div className="relative">
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-full border border-white/15 bg-[#151718] px-5 py-3.5 pr-12 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#C4FF0E]"
                />
                <UserIcon className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-white">Password</label>
              <div className="relative">
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-full border border-white/15 bg-[#151718] px-5 py-3.5 pr-12 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#C4FF0E]"
                />
                <Lock className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full cursor-pointer rounded-full bg-[#C4FF0E] px-6 py-3.5 text-sm font-extrabold text-[#0B0D0E] transition-colors hover:bg-[#d4ff45] disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Quick-Select Account Pills */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <div className="mb-3 text-xs font-semibold text-white">Quick Account Select</div>
            <div className="flex flex-wrap gap-2.5">
              {[
                ['Parveen Kumar', 'parveendeveloper1@gmail.com'],
                ['Vinod Coach', 'vinod@proacetennis.com'],
                ['Aarav Student', 'aarav.sharma@gmail.com'],
              ].map(([label, mail]) => {
                const active = identifier.toLowerCase() === mail.toLowerCase();
                return (
                  <button
                    key={mail}
                    type="button"
                    onClick={() => setIdentifier(mail)}
                    className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#C4FF0E] bg-[#C4FF0E] text-[#0B0D0E]'
                        : 'border-white/15 bg-[#151718] text-slate-200 hover:border-[#C4FF0E]/60 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              Default password for seeded accounts: <span className="font-mono text-slate-300">ProAce@2025</span>
            </p>
          </div>

          <div className="mt-7 flex flex-wrap justify-between gap-2 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => onNavigate('register-student')}
              className="cursor-pointer font-medium text-[#C4FF0E] hover:underline"
            >
              Student Registration
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register-coach')}
              className="cursor-pointer font-medium text-[#C4FF0E] hover:underline"
            >
              Coach Registration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const StudentRegisterPage: React.FC<AuthProps> = ({ overview, onAuth, onNotify }) => {
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    email: '',
    password: '',
    dob: '',
    gender: '',
    address: '',
    emergency_contact: '',
    joining_date: new Date().toISOString().slice(0, 10),
    fee_plan_id: String(overview.feePlans[0]?.id || 1),
    preferred_coach_id: String(overview.coaches[0]?.id || 1),
    preferred_slot_id: '',
  });
  const [loading, setLoading] = useState(false);

  const selectedPlan = overview.feePlans.find((f) => String(f.id) === form.fee_plan_id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User; student_code: string }>('/auth/register-student', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onAuth(res.token, res.user);
      onNotify(`Registered successfully! Student ID: ${res.student_code}`);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-14">
      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-8">
        <p className="text-xs font-medium text-[#9AE600]">Student Enrollment</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Student Registration</h1>
        <p className="mt-1 text-sm text-slate-400">
          Choose your weekly attendance schedule (3 days/week = ₹2,500/mo, 5 days/week = ₹3,000/mo).
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Full Name *</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Mobile Number *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Email / Gmail *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Password (min 6 chars) *</label>
            <input required minLength={6} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>

          <div className="sm:col-span-2 pt-2">
            <label className="mb-2 block text-xs text-slate-300 font-medium">Monthly Fee Plan *</label>
            <div className="grid gap-3 sm:grid-cols-2">
              {overview.feePlans.map((fp) => {
                const active = String(fp.id) === form.fee_plan_id;
                return (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => setForm({ ...form, fee_plan_id: String(fp.id) })}
                    className={`cursor-pointer rounded-md border p-4 text-left transition-colors ${
                      active ? 'border-[#9AE600] bg-[#9AE600]/10' : 'border-white/15 bg-[#060D1A] hover:border-white/30'
                    }`}
                  >
                    <div className="text-sm font-semibold text-white">{fp.days_per_week} Days / Week</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-[#9AE600] tabular-nums">
                      {formatINR(fp.amount)} / month
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Preferred Coach</label>
            <select value={form.preferred_coach_id} onChange={(e) => setForm({ ...form, preferred_coach_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]">
              {overview.coaches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.specialization})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Preferred Batch Slot</label>
            <select value={form.preferred_slot_id} onChange={(e) => setForm({ ...form, preferred_slot_id: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]">
              <option value="">Choose later</option>
              {overview.slots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Date of Birth</label>
            <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Emergency Contact</label>
            <input value={form.emergency_contact} onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>

          <div className="sm:col-span-2 pt-2">
            <button type="submit" disabled={loading} className="w-full cursor-pointer rounded-md bg-[#9AE600] px-5 py-3 text-sm font-bold text-[#060D1A] disabled:opacity-50">
              {loading
                ? 'Creating student account...'
                : `Complete Registration (${selectedPlan ? formatINR(selectedPlan.amount) + '/mo' : ''})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const CoachRegisterPage: React.FC<Omit<AuthProps, 'overview'>> = ({ onAuth, onNavigate, onNotify }) => {
  const [form, setForm] = useState({
    full_name: '',
    mobile: '',
    email: '',
    password: '',
    post: 'Tennis Coach',
    age: '28',
    specialization: '',
    experience_years: '3',
    certification: '',
    bio: '',
    photo_url: '',
  });
  const [loading, setLoading] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please choose a PNG, JPG, or WebP image file.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify('Please choose an image smaller than 5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setForm((prev) => ({ ...prev, photo_url: dataUrl }));
      };
      img.onerror = () => onNotify('Could not read the selected image.', 'error');
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User; coach_code: string }>('/auth/register-coach', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onAuth(res.token, res.user);
      onNotify(`Coach account created (${res.coach_code})`);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:py-14">
      <div className="rounded-lg border border-white/10 bg-[#0B1526] p-5 sm:p-8">
        <p className="text-xs font-medium text-[#9AE600]">Coaching Staff</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">Coach Registration</h1>
        <p className="mt-1 text-sm text-slate-400">
          Set your password to create your coach profile card and access your personal Coach Dashboard.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Full Name *</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="e.g. Rahul Singh" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Mobile No. *</label>
            <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="10-digit mobile number" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Email *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="coach@example.com" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Set Login Password *</label>
            <input required minLength={6} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 6 characters" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Post / Role *</label>
            <input required value={form.post} onChange={(e) => setForm({ ...form, post: e.target.value })} placeholder="e.g. Senior Tennis Coach" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Age *</label>
              <input required type="number" min={16} max={80} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Experience (Yrs)</label>
              <input type="number" min={0} max={60} value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Specialization</label>
            <input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Serve & Match Tactics" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Certification</label>
            <input value={form.certification} onChange={(e) => setForm({ ...form, certification: e.target.value })} placeholder="ITF / AITA / NIS" className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Coach Photo (Optional — shown on your card)</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/20 bg-[#060D1A] px-3.5 py-2 text-xs font-medium text-white hover:border-[#9AE600] hover:text-[#9AE600]">
                <Upload className="h-3.5 w-3.5" />
                Upload Photo
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
              </label>
              {form.photo_url && (
                <div className="flex items-center gap-2">
                  <img
                    src={form.photo_url}
                    alt="Coach preview"
                    className="h-10 w-10 rounded-full border border-[#9AE600]/60 object-cover object-top"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, photo_url: '' })}
                    className="cursor-pointer text-[11px] text-rose-400 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
              <span className="text-[11px] text-slate-500">PNG / JPG / WebP · auto-resized for your card</span>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Bio</label>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Short coaching introduction..." className="w-full rounded-md border border-white/15 bg-[#060D1A] px-3 py-2 text-sm text-white outline-none focus:border-[#9AE600]" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={loading} className="w-full cursor-pointer rounded-md bg-[#9AE600] px-5 py-2.5 text-sm font-bold text-[#060D1A] disabled:opacity-50">
              {loading ? 'Registering...' : 'Register Coach & Open Dashboard'}
            </button>
          </div>
        </form>

        <div className="mt-5 border-t border-white/10 pt-4 text-center text-xs text-slate-400">
          Already a coach?{' '}
          <button type="button" onClick={() => onNavigate('login')} className="cursor-pointer font-semibold text-[#9AE600] hover:underline">
            Sign in to your Coach Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
