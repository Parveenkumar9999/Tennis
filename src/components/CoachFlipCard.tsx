import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  GraduationCap,
  LogIn,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import type { CoachSummary } from '../types.ts';

interface CoachFlipCardProps {
  coach: CoachSummary;
  onCoachLogin?: (email: string) => void;
}

const DEFAULT_META: Record<
  string,
  {
    code: string;
    post: string;
    age: number;
    expLabel: string;
    skills: string;
    languages: string;
    signature: string;
    achievements: string[];
  }
> = {
  'PTA-001': {
    code: 'PTA-001',
    post: 'Head Coach / Super Admin',
    age: 38,
    expLabel: '15+ Years',
    skills: 'Technique, Fitness, Mental Training',
    languages: 'Hindi, English',
    signature: 'Parveen',
    achievements: [
      'Trained 100+ Students',
      'Coached at National Level Tournaments',
      'Expert in Modern Tennis Techniques',
    ],
  },
  'PTA-002': {
    code: 'PTA-002',
    post: 'Senior Tennis Coach',
    age: 34,
    expLabel: '10+ Years',
    skills: 'Serve Mechanics, Tactics, Footwork',
    languages: 'Hindi, English',
    signature: 'Vinod',
    achievements: [
      '2x State Championship Gold Medalist',
      'Mentored 12 AITA Top-50 Players',
      'Serve & Match Strategy Specialist',
    ],
  },
};

function getInitials(fullName: string): string {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function getAchievementsList(coach: CoachSummary, fallback: string[]): string[] {
  if (coach.achievements && coach.achievements.trim()) {
    const split = coach.achievements
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (split.length > 0) return split.slice(0, 3);
  }
  return fallback;
}

// Clean deterministic QR-like SVG matrix (decorative academy info badge)
const AcademyQrCode: React.FC = () => (
  <svg viewBox="0 0 29 29" className="h-[54px] w-[54px] bg-white p-[3px]" aria-hidden="true">
    {/* Corner finder squares */}
    <rect x="1" y="1" width="7" height="7" fill="#041315" />
    <rect x="2" y="2" width="5" height="5" fill="#fff" />
    <rect x="3" y="3" width="3" height="3" fill="#041315" />

    <rect x="21" y="1" width="7" height="7" fill="#041315" />
    <rect x="22" y="2" width="5" height="5" fill="#fff" />
    <rect x="23" y="3" width="3" height="3" fill="#041315" />

    <rect x="1" y="21" width="7" height="7" fill="#041315" />
    <rect x="2" y="22" width="5" height="5" fill="#fff" />
    <rect x="3" y="23" width="3" height="3" fill="#041315" />

    {/* Timing & data modules */}
    <g fill="#041315">
      <rect x="10" y="2" width="2" height="2" />
      <rect x="13" y="1" width="1" height="2" />
      <rect x="15" y="2" width="2" height="1" />
      <rect x="18" y="1" width="1" height="3" />
      <rect x="10" y="5" width="1" height="2" />
      <rect x="12" y="4" width="3" height="1" />
      <rect x="16" y="5" width="2" height="2" />
      <rect x="1" y="10" width="2" height="2" />
      <rect x="4" y="10" width="2" height="1" />
      <rect x="7" y="10" width="3" height="2" />
      <rect x="11" y="9" width="2" height="3" />
      <rect x="14" y="10" width="2" height="2" />
      <rect x="17" y="9" width="3" height="1" />
      <rect x="21" y="10" width="2" height="2" />
      <rect x="24" y="10" width="3" height="1" />
      <rect x="2" y="13" width="2" height="2" />
      <rect x="5" y="14" width="2" height="2" />
      <rect x="9" y="13" width="1" height="3" />
      <rect x="11" y="14" width="3" height="1" />
      <rect x="15" y="13" width="2" height="3" />
      <rect x="19" y="12" width="2" height="2" />
      <rect x="22" y="13" width="2" height="2" />
      <rect x="25" y="14" width="2" height="2" />
      <rect x="1" y="17" width="3" height="1" />
      <rect x="5" y="17" width="2" height="2" />
      <rect x="9" y="17" width="2" height="2" />
      <rect x="12" y="17" width="2" height="1" />
      <rect x="16" y="17" width="2" height="2" />
      <rect x="19" y="16" width="1" height="3" />
      <rect x="21" y="18" width="2" height="2" />
      <rect x="25" y="17" width="2" height="2" />
      <rect x="10" y="21" width="2" height="2" />
      <rect x="13" y="20" width="2" height="2" />
      <rect x="16" y="21" width="3" height="1" />
      <rect x="20" y="21" width="2" height="2" />
      <rect x="23" y="22" width="2" height="2" />
      <rect x="26" y="21" width="2" height="2" />
      <rect x="10" y="25" width="3" height="2" />
      <rect x="14" y="24" width="2" height="3" />
      <rect x="18" y="24" width="2" height="2" />
      <rect x="21" y="25" width="3" height="2" />
      <rect x="25" y="25" width="2" height="3" />
    </g>
  </svg>
);

export const CoachFlipCard: React.FC<CoachFlipCardProps> = ({ coach, onCoachLogin }) => {
  const [flipped, setFlipped] = useState(false);
  const [flipCount, setFlipCount] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const ballGradId = `pa-ball-${safeId}`;
  const bigBallGradId = `pa-bigball-${safeId}`;
  const netPatId = `pa-net-${safeId}`;

  const fallbackMeta =
    DEFAULT_META[coach.coach_code] ||
    (coach.is_head_coach ? DEFAULT_META['PTA-001'] : {
      code: coach.coach_code,
      post: coach.post || 'Tennis Coach',
      age: coach.age ?? 30,
      expLabel: `${coach.experience_years}+ Years`,
      skills: 'Technique, Footwork, Match Play',
      languages: 'Hindi, English',
      signature: coach.full_name.trim().split(/\s+/)[0] || coach.full_name,
      achievements: [
        'Certified Academy Tennis Coach',
        'Dedicated Player Development Specialist',
        'Structured Group & Individual Drills',
      ],
    });

  const displayCode = coach.coach_code || fallbackMeta.code;
  const displayPost = coach.post || fallbackMeta.post;
  const displayAge = coach.age ?? fallbackMeta.age;
  const displayExp = `${coach.experience_years}+ Years`;
  const displayEmail = coach.gmail || coach.email || '';
  const displayPhone = coach.contact_number || coach.mobile || '99117 47408';
  const displayBio =
    coach.bio ||
    'I am a passionate Tennis Coach dedicated to helping players improve their skills, build confidence and achieve their goals. With professional training and a player-centric approach, I aim to bring out the best in every athlete.';
  const achievements = getAchievementsList(coach, fallbackMeta.achievements);
  const signatureText = coach.full_name.trim().split(/\s+/)[0] || fallbackMeta.signature;
  const hasPhoto = Boolean(coach.photo_url && !imgFailed);

  const clearFlipTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearFlipTimer();
  }, []);

  const openBack = () => {
    clearFlipTimer();
    setFlipped(true);
    setFlipCount((c) => c + 1);
    timerRef.current = window.setTimeout(() => {
      setFlipped(false);
      timerRef.current = null;
    }, 10000);
  };

  const closeBack = () => {
    clearFlipTimer();
    setFlipped(false);
  };

  const handleToggle = () => {
    if (flipped) {
      closeBack();
    } else {
      openBack();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle();
    }
  };

  return (
    <div
      className="perspective-1000 group mx-auto w-full max-w-[355px] select-none"
      onMouseLeave={closeBack}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`${coach.full_name} ID card. Click to flip for coach profile.`}
        aria-pressed={flipped}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`transform-style-3d relative aspect-[355/555] w-full cursor-pointer transition-transform duration-700 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A3F000] ${
          flipped ? 'rotate-y-180' : 'group-hover:-translate-y-1.5'
        }`}
      >
        {/* ================= FRONT FACE ================= */}
        <div className="backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-[22px] border border-white/65 bg-gradient-to-br from-[#020A0E] via-[#041D18] to-[#02090D] shadow-[0_22px_50px_rgba(0,0,0,0.6),0_0_28px_rgba(154,230,0,0.16)]">
          {/* Upper-right lime glow & serving silhouette artwork */}
          <svg
            viewBox="0 0 355 555"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={ballGradId} cx="35%" cy="32%" r="70%">
                <stop offset="0%" stopColor="#E9FF70" />
                <stop offset="55%" stopColor="#A3E635" />
                <stop offset="100%" stopColor="#4D7C0F" />
              </radialGradient>
              <radialGradient id={bigBallGradId} cx="38%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#F1FF8A" />
                <stop offset="50%" stopColor="#A8F000" />
                <stop offset="100%" stopColor="#3F6212" />
              </radialGradient>
              <pattern id={netPatId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.45" />
              </pattern>
            </defs>

            {/* Ambient green-lime glows */}
            <ellipse cx="305" cy="80" rx="115" ry="130" fill="#84CC16" opacity="0.22" />
            <ellipse cx="75" cy="465" rx="105" ry="70" fill="#84CC16" opacity="0.2" />

            {/* Diagonal bright lime slash bars upper-right */}
            <polygon points="240,0 264,0 205,120 190,120" fill="#9AE600" opacity="0.55" />
            <polygon points="274,0 355,0 355,145 225,180" fill="#65A30D" opacity="0.32" />
            <polygon points="355,88 355,108 265,175 250,175" fill="#BEF264" opacity="0.7" />

            {/* Serving tennis player silhouette (top-right) */}
            <g fill="#03110F" opacity="0.92" transform="translate(232, 16) scale(0.95)">
              {/* Floating ball */}
              <circle cx="80" cy="4" r="5" fill="#C6F63A" />
              {/* Serving arm & racket */}
              <path d="M58 58 L80 28 L85 31 L63 63 Z" />
              <ellipse cx="34" cy="24" rx="13" ry="19" transform="rotate(-18 34 24)" fill="none" stroke="#03110F" strokeWidth="3.5" />
              <line x1="40" y1="42" x2="48" y2="62" stroke="#03110F" strokeWidth="4" />
              {/* Head */}
              <circle cx="58" cy="60" r="8" />
              {/* Torso & legs */}
              <path d="M46 66 L66 66 L63 108 L76 150 L66 150 L54 114 L42 150 L32 150 L45 106 Z" />
              <path d="M46 66 L26 48 L30 43 L50 61 Z" />
            </g>

            {/* Bottom-left tennis net perspective mesh */}
            <polygon points="0,455 190,520 0,520" fill={`url(#${netPatId})`} opacity="0.55" />
            <line x1="0" y1="455" x2="190" y2="520" stroke="#E2E8F0" strokeWidth="3.5" opacity="0.85" />
            {/* Lime motion streak behind tennis ball */}
            <polygon points="0,415 155,498 115,515 0,445" fill="#A3F000" opacity="0.22" />
            <line x1="0" y1="432" x2="132" y2="500" stroke="#BEF264" strokeWidth="2.5" opacity="0.6" />

            {/* Crisp glowing optic-lime tennis ball at bottom-left */}
            <circle cx="66" cy="442" r="35" fill={`url(#${bigBallGradId})`} />
            <path d="M42 418 Q62 440 44 468" fill="none" stroke="#FFFFFF" strokeWidth="2.6" opacity="0.92" />
            <path d="M90 417 Q70 441 88 468" fill="none" stroke="#FFFFFF" strokeWidth="2.6" opacity="0.92" />
          </svg>

          {/* Front Content Layout */}
          <div className="relative z-10 flex h-full flex-col">
            {/* Top Logo Header */}
            <div className="px-4 pt-4 pb-1 sm:px-5 sm:pt-6 sm:pb-2">
              <div className="relative w-[62%] max-w-[205px]">
                {/* Curved lime arc swoosh + mini tennis ball */}
                <svg viewBox="0 0 210 38" className="h-[26px] w-full overflow-visible sm:h-[34px]" aria-hidden="true">
                  <path
                    d="M 8 36 Q 68 -2 145 12"
                    fill="none"
                    stroke="#A3F000"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 22 38 Q 82 10 148 20"
                    fill="none"
                    stroke="#84CC16"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <circle cx="152" cy="18" r="13.5" fill={`url(#${ballGradId})`} />
                  <path d="M142 9 Q151 18 143 28" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                  <path d="M161 9 Q153 18 161 28" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
                </svg>
                <div className="-mt-1 pl-1.5 font-display text-[clamp(1.65rem,8vw,2.25rem)] font-extrabold italic leading-none tracking-wide text-white drop-shadow-md sm:pl-2">
                  PRO ACE
                </div>
                <div className="pl-2 text-[9px] font-bold italic tracking-[0.2em] text-white/95 uppercase sm:pl-2.5 sm:text-[11.5px] sm:tracking-[0.22em]">
                  Tennis Academy
                </div>
                <div className="mt-0.5 pl-2.5 text-[10px] font-medium italic tracking-wide text-[#E2E8F0] sm:mt-1 sm:pl-4 sm:text-[12px]">
                  Play • Train • Excel
                </div>
              </div>
            </div>

            {/* Middle Row: Framed Coach Photo + Name & Details */}
            <div className="mt-2.5 flex flex-1 items-start gap-2.5 px-3 sm:mt-4 sm:gap-3 sm:px-4">
              {/* Left Portrait Frame with Bright Lime Rounded Border */}
              <div className="relative aspect-[142/206] w-[42%] max-w-[142px] shrink-0 overflow-hidden rounded-[16px] border-[2.5px] border-[#9AE600] bg-slate-100 shadow-[0_10px_24px_rgba(0,0,0,0.45)] sm:rounded-[18px] sm:border-[3px]">
                {hasPhoto ? (
                  <img
                    src={coach.photo_url!}
                    alt={coach.full_name}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#0C2A24] to-[#041315] px-2 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#9AE600] bg-[#9AE600]/15 font-display text-2xl font-extrabold text-[#9AE600] sm:h-16 sm:w-16 sm:text-3xl">
                      {getInitials(coach.full_name)}
                    </div>
                    <span className="mt-2 font-display text-xs font-bold tracking-wider text-white uppercase sm:mt-3 sm:text-sm">
                      {coach.full_name}
                    </span>
                    <span className="mt-0.5 text-[8.5px] font-semibold tracking-wider text-[#9AE600] uppercase sm:text-[9px]">
                      {displayExp}
                    </span>
                  </div>
                )}
                {/* Small corner brand tag matching polo badge feel */}
                <div className="absolute right-1.5 bottom-1.5 rounded-full bg-[#041315]/85 px-1.5 py-0.5 text-[6.5px] font-extrabold tracking-wider text-[#A3F000] uppercase sm:right-2 sm:bottom-2 sm:text-[7px]">
                  PRO ACE
                </div>
              </div>

              {/* Right Column: Lime Tab + Name + Contact Info */}
              <div className="min-w-0 flex-1 pt-1.5 sm:pt-4">
                {/* Angled Lime Ribbon Tab */}
                <div
                  className="-mr-3 bg-[#A3F000] py-0.5 pr-3 pl-2.5 text-[11px] font-extrabold tracking-wider text-[#041315] uppercase sm:-mr-4 sm:py-1 sm:pr-4 sm:pl-3 sm:text-[13px]"
                  style={{ clipPath: 'polygon(0 0, 88% 0, 100% 100%, 0 100%)' }}
                >
                  Tennis Coach
                </div>

                <h3 className="mt-2 truncate font-display text-[clamp(1.3rem,6vw,1.75rem)] font-extrabold leading-[1.05] tracking-tight text-white sm:mt-2.5">
                  {coach.full_name}
                </h3>
                <p className="mt-0.5 truncate text-[10px] font-medium italic text-slate-200 sm:text-[11px]">
                  {displayPost}
                </p>

                <div className="my-2.5 h-[2px] w-full bg-gradient-to-r from-[#A3F000] via-[#9AE600]/70 to-transparent" />

                <div className="space-y-1.5 text-[10.5px] text-white/95">
                  <div className="flex items-center gap-1.5">
                    <UserIcon className="h-3.5 w-3.5 shrink-0 text-white" />
                    <span className="text-slate-300">Coach ID :</span>
                    <span className="font-mono font-bold text-white">{displayCode}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-white" />
                    <span className="text-slate-300">Contact :</span>
                    <a
                      href={`tel:${displayPhone}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono font-bold text-white hover:text-[#A3F000]"
                    >
                      {displayPhone}
                    </a>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
                    <div className="min-w-0 leading-tight">
                      <span className="text-slate-300">Email :</span>
                      <div className="truncate font-mono text-[9.5px] text-slate-100">
                        {displayEmail}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" />
                    <div className="min-w-0 leading-tight text-[9.5px] text-slate-200">
                      <span className="text-slate-300">Academy :</span> Pro Ace Tennis Academy
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Signature Area Bottom-Right */}
            <div className="mt-auto flex items-end justify-between px-4 pb-2 sm:px-5 sm:pb-3">
              <span className="rounded bg-black/45 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-[#BEF264] uppercase backdrop-blur-[2px] sm:text-[9.5px]">
                Tap to flip
              </span>
              <div className="text-center">
                <div
                  className="text-[24px] leading-none text-white/95 drop-shadow sm:text-[30px]"
                  style={{ fontFamily: "'Caveat', 'Segoe Script', cursive" }}
                >
                  {signatureText}
                </div>
                <div className="mt-0.5 h-px w-[78px] bg-white/60 sm:w-[92px]" />
                <div className="mt-0.5 text-[8.5px] font-medium tracking-wide text-slate-200 sm:text-[9.5px]">
                  Coach Signature
                </div>
              </div>
            </div>

            {/* Optic-Lime Bottom Banner */}
            <div className="relative flex h-[30px] items-center justify-center bg-[#A3F000] px-3 sm:h-[34px] sm:px-4">
              <div
                className="absolute right-0 bottom-0 h-full w-8 bg-[#03110F]"
                style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
              />
              <span className="font-display text-[14px] font-extrabold italic tracking-[0.12em] text-[#041315] uppercase sm:text-[17px] sm:tracking-[0.14em]">
                Pro Ace Tennis Academy
              </span>
            </div>
          </div>
        </div>

        {/* ================= BACK FACE ================= */}
        <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col overflow-hidden rounded-[22px] border border-white/65 bg-gradient-to-br from-[#020A0E] via-[#041B17] to-[#02090D] shadow-[0_22px_50px_rgba(0,0,0,0.65),0_0_28px_rgba(154,230,0,0.2)]">
          {/* Top 10s Auto-flip progress bar */}
          <div className="relative z-20 h-[3px] w-full bg-white/10">
            {flipped && (
              <div
                key={flipCount}
                className="animate-coach-countdown h-full w-full bg-[#A3F000]"
              />
            )}
          </div>

          {/* Right-side Tennis Racket & Glowing Ball Artwork */}
          <svg
            viewBox="0 0 355 555"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <ellipse cx="320" cy="300" rx="115" ry="180" fill="#84CC16" opacity="0.22" />
            <ellipse cx="305" cy="95" rx="90" ry="70" fill="#BEF264" opacity="0.14" />
            {/* Lime slash accent top-right */}
            <polygon points="295,0 315,0 245,110 232,110" fill="#9AE600" opacity="0.7" />
            <polygon points="325,0 338,0 278,100 268,100" fill="#BEF264" opacity="0.55" />

            {/* Stylized Tennis Racket on right edge */}
            <g transform="translate(274, 152) rotate(8)" opacity="0.88">
              <ellipse cx="36" cy="84" rx="34" ry="72" fill="#071B17" stroke="#CBD5E1" strokeWidth="6" />
              <ellipse cx="36" cy="84" rx="28" ry="66" fill="none" stroke="#94A3B8" strokeWidth="1" opacity="0.65" />
              {/* Strings */}
              {[-18, -9, 0, 9, 18].map((dx) => (
                <line key={`v${dx}`} x1={36 + dx} y1="22" x2={36 + dx} y2="146" stroke="#E2E8F0" strokeWidth="0.7" opacity="0.45" />
              ))}
              {[36, 52, 68, 84, 100, 116, 132].map((y) => (
                <line key={`h${y}`} x1="8" y1={y} x2="64" y2={y} stroke="#E2E8F0" strokeWidth="0.7" opacity="0.45" />
              ))}
              {/* Throat & Grip */}
              <path d="M22 152 L30 185 L42 185 L50 152" fill="none" stroke="#94A3B8" strokeWidth="4.5" />
              <rect x="29" y="185" width="14" height="82" rx="3" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            </g>

            {/* Glowing ball near racket */}
            <circle cx="322" cy="306" r="24" fill={`url(#${bigBallGradId})`} opacity="0.95" />
            <path d="M306 289 Q319 306 307 324" fill="none" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.9" />
            <path d="M337 289 Q324 306 336 324" fill="none" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.9" />
          </svg>

          {/* Back Content Layout */}
          <div className="relative z-10 flex flex-1 flex-col overflow-hidden px-3 pt-3 pb-2 sm:px-4 sm:pt-4 sm:pb-2.5">
            {/* COACH PROFILE Lime Ribbon Header */}
            <div className="flex items-center justify-between gap-2">
              <div
                className="bg-[#A3F000] py-0.5 pr-5 pl-2.5 font-display text-[14px] font-extrabold tracking-wide text-[#041315] uppercase sm:py-1 sm:pr-7 sm:pl-3 sm:text-[17px]"
                style={{ clipPath: 'polygon(0 0, 86% 0, 100% 100%, 0 100%)' }}
              >
                Coach Profile
              </div>
              <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#BEF264] sm:px-2 sm:text-[10px]">
                {displayCode} · Age {displayAge}
              </span>
            </div>

            {/* 4 Icon Info Rows */}
            <div className="mt-2.5 space-y-1.5 text-[10px] text-white sm:mt-3 sm:space-y-2 sm:text-[11px]">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#A3F000] bg-[#A3F000]/15 text-[#A3F000] sm:h-6 sm:w-6">
                  <Trophy className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="w-[70px] shrink-0 text-slate-300 sm:w-[82px]">Experience</span>
                <span className="font-semibold text-white">: {displayExp}</span>
              </div>
              <div className="flex items-start gap-2 sm:gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#A3F000] bg-[#A3F000]/15 text-[#A3F000] sm:h-6 sm:w-6">
                  <GraduationCap className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="w-[70px] shrink-0 pt-0.5 text-slate-300 sm:w-[82px]">Specialization</span>
                <span className="min-w-0 flex-1 leading-tight font-semibold text-white">
                  : {coach.specialization}
                </span>
              </div>
              <div className="flex items-start gap-2 sm:gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#A3F000] bg-[#A3F000]/15 text-[#A3F000] sm:h-6 sm:w-6">
                  <UserIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="w-[70px] shrink-0 pt-0.5 text-slate-300 sm:w-[82px]">Skills</span>
                <span className="min-w-0 flex-1 leading-tight font-semibold text-white">
                  : {fallbackMeta.skills}
                </span>
              </div>
              <div className="flex items-center gap-2 sm:gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#A3F000] bg-[#A3F000]/15 text-[#A3F000] sm:h-6 sm:w-6">
                  <Globe className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
                <span className="w-[70px] shrink-0 text-slate-300 sm:w-[82px]">Languages</span>
                <span className="font-semibold text-white">: {fallbackMeta.languages}</span>
              </div>
            </div>

            <div className="my-2 h-px w-full bg-gradient-to-r from-[#A3F000]/60 via-[#A3F000]/20 to-transparent sm:my-2.5" />

            {/* ABOUT ME Tab + Bio */}
            <div>
              <div
                className="inline-block bg-[#A3F000] py-0.5 pr-5 pl-2 font-display text-[12px] font-extrabold tracking-wide text-[#041315] uppercase sm:pr-6 sm:pl-2.5 sm:text-[13px]"
                style={{ clipPath: 'polygon(0 0, 84% 0, 100% 100%, 0 100%)' }}
              >
                About Me
              </div>
              <p className="mt-1 max-w-[74%] text-[9.5px] leading-[1.35] text-slate-200 line-clamp-3 sm:mt-1.5 sm:max-w-[238px] sm:text-[10.2px] sm:leading-[1.38] sm:line-clamp-4">
                {displayBio}
              </p>
            </div>

            {/* ACHIEVEMENTS Tab + Checkmarks */}
            <div className="mt-2 sm:mt-2.5">
              <div
                className="inline-block bg-[#A3F000] py-0.5 pr-5 pl-2 font-display text-[12px] font-extrabold tracking-wide text-[#041315] uppercase sm:pr-6 sm:pl-2.5 sm:text-[13px]"
                style={{ clipPath: 'polygon(0 0, 84% 0, 100% 100%, 0 100%)' }}
              >
                Achievements
              </div>
              <ul className="mt-1 space-y-1 text-[9.5px] font-medium text-white sm:mt-1.5 sm:text-[10.5px]">
                {achievements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 fill-[#A3F000] text-[#041315] sm:h-3.5 sm:w-3.5" />
                    <span className="max-w-[72%] leading-tight sm:max-w-[215px]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bottom Tagline + QR Code + Coach Login Button */}
            <div className="mt-auto flex items-end justify-between gap-2 pt-1.5 sm:pt-2">
              <div className="min-w-0 flex-1">
                <div
                  className="text-[17px] leading-[1.06] text-white sm:text-[20px] sm:leading-[1.08]"
                  style={{ fontFamily: "'Caveat', 'Segoe Script', cursive" }}
                >
                  Let&apos;s Build a
                  <br />
                  Stronger Game Together!
                </div>
                <div className="mt-0.5 h-[2px] w-28 -rotate-1 rounded bg-[#A3F000]" />
                {onCoachLogin && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeBack();
                      onCoachLogin(displayEmail);
                    }}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#A3F000] px-3 py-1.5 text-[10.5px] font-extrabold tracking-wide text-[#041315] uppercase shadow-sm transition-colors hover:bg-[#bef264]"
                  >
                    <LogIn className="h-3 w-3" />
                    Coach Login
                  </button>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-center">
                <div className="overflow-hidden rounded-sm shadow-md">
                  <AcademyQrCode />
                </div>
                <span className="mt-1 text-center text-[8px] font-medium leading-tight text-slate-200">
                  Scan for
                  <br />
                  Academy Info
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeBack();
                  }}
                  className="mt-1 inline-flex cursor-pointer items-center gap-0.5 text-[8.5px] text-[#BEF264] hover:text-white"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  Front
                </button>
              </div>
            </div>
          </div>

          {/* Optic-Lime Bottom URL Banner */}
          <div className="relative z-10 flex h-[32px] items-center justify-center bg-[#A3F000] px-4">
            {/* Diagonal dark stripes on left & right matching reference card */}
            <div className="pointer-events-none absolute top-0 bottom-0 left-0 w-9 bg-[#03110F]" style={{ clipPath: 'polygon(0 0, 58% 0, 22% 100%, 0 100%)' }} />
            <div className="pointer-events-none absolute top-0 bottom-0 left-4 w-3 bg-[#03110F]" style={{ clipPath: 'polygon(55% 0, 100% 0, 45% 100%, 0 100%)' }} />
            <div className="pointer-events-none absolute top-0 right-0 bottom-0 w-9 bg-[#03110F]" style={{ clipPath: 'polygon(78% 0, 100% 0, 100% 100%, 42% 100%)' }} />
            <div className="pointer-events-none absolute top-0 right-4 bottom-0 w-3 bg-[#03110F]" style={{ clipPath: 'polygon(55% 0, 100% 0, 45% 100%, 0 100%)' }} />

            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#041315]">
              <Globe className="h-3.5 w-3.5" />
              www.proacetennisacademy.com
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
