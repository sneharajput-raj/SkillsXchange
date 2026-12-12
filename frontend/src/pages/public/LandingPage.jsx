import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../utils/constants';
import SkillSwapLogo from '../../components/common/SkillSwapLogo';
import {
  Search,
  ArrowRight,
  Globe,
  Users,
  ShieldCheck,
  Award,
  Home,
  Compass,
  MessageSquare,
  Calendar,
  Wallet,
  User,
  Bell,
  MapPin,
  Star,
} from 'lucide-react';

// Custom vector icons for each skill card matching deep teal #274245 & warm beige #DFD6AE
function PythonSkillIcon({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className}>
      <path
        d="M17.8 4C11.9 4 12.3 6.5 12.3 6.5V9.2H18V10.1H9.9C9.9 10.1 6 9.6 6 15.6C6 21.6 9.4 21.4 9.4 21.4H11.4V18.6C11.4 18.6 11.3 15.2 14.8 15.2H20.6C20.6 15.2 23.8 15.3 23.8 12.1V6.9C23.8 6.9 24.3 4 17.8 4ZM14.6 5.9C15.2 5.9 15.7 6.4 15.7 7C15.7 7.6 15.2 8.1 14.6 8.1C14 8.1 13.5 7.6 13.5 7C13.5 6.4 14 5.9 14.6 5.9Z"
        fill="#274245"
      />
      <path
        d="M18.2 32C24.1 32 23.7 29.5 23.7 29.5V26.8H18V25.9H26.1C26.1 25.9 30 26.4 30 20.4C30 14.4 26.6 14.6 26.6 14.6H24.6V17.4C24.6 17.4 24.7 20.8 21.2 20.8H15.4C15.4 20.8 12.2 20.7 12.2 23.9V29.1C12.2 29.1 11.7 32 18.2 32ZM21.4 30.1C20.8 30.1 20.3 29.6 20.3 29C20.3 28.4 20.8 27.9 21.4 27.9C22 27.9 22.5 28.4 22.5 29C22.5 29.6 22 30.1 21.4 30.1Z"
        fill="#C8BD90"
      />
    </svg>
  );
}

function GraphicDesignSkillIcon({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className}>
      <path
        d="M18 5C10.82 5 5 10.37 5 17C5 23.63 10.82 29 18 29C19.93 29 21.5 27.43 21.5 25.5C21.5 24.6 21.15 23.78 20.58 23.16C20.05 22.58 19.75 21.84 19.75 21C19.75 19.07 21.32 17.5 23.25 17.5H25.5C28.54 17.5 31 15.04 31 12C31 8.13 25.18 5 18 5Z"
        fill="#274245"
      />
      <circle cx="11.5" cy="14.5" r="2.2" fill="#DFD6AE" />
      <circle cx="16.5" cy="11" r="2.2" fill="#C8BD90" />
      <circle cx="22.5" cy="12" r="2.2" fill="#EDE7CB" />
      <circle cx="13" cy="20.5" r="2.2" fill="#16282A" />
    </svg>
  );
}

function SpanishSkillIcon({ className = 'h-7 w-7' }) {
  return (
    <div className={`flex items-center justify-center rounded-full bg-[#274245] text-[#DFD6AE] font-extrabold text-sm shadow-sm ${className}`}>
      Ñ
    </div>
  );
}

function GuitarSkillIcon({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className}>
      <path
        d="M26.5 6.5L29.5 9.5L27 12L24 9L26.5 6.5Z"
        fill="#1C3234"
      />
      <path
        d="M24.8 9.8L26.2 11.2L19.5 17.9L18.1 16.5L24.8 9.8Z"
        fill="#274245"
      />
      <path
        d="M15.5 15.5C12.5 15.5 10.5 17.5 10.5 20C10.5 21.2 10.9 22.1 10.2 22.8C9.2 23.8 7 24.5 7 27.5C7 30.5 9.5 32 12 32C15 32 15.7 29.8 16.7 28.8C17.4 28.1 18.3 28.5 19.5 28.5C22 28.5 24 26.5 24 23.5C24 19.5 19.5 15.5 15.5 15.5Z"
        fill="#C8BD90"
      />
      <circle cx="15.5" cy="23.5" r="2.5" fill="#274245" />
    </svg>
  );
}

function MarketingSkillIcon({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className}>
      <path
        d="M25 8L13 14H8C6.9 14 6 14.9 6 16V20C6 21.1 6.9 22 8 22H10L12 28H15L13.5 22L25 27V8Z"
        fill="#274245"
      />
      <path
        d="M25 8L19 11V24.4L25 27V8Z"
        fill="#3E6367"
      />
      <path
        d="M28 13C29.5 14.5 29.5 20.5 28 22"
        stroke="#C8BD90"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PhotographySkillIcon({ className = 'h-7 w-7' }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className}>
      <rect x="5" y="11" width="26" height="18" rx="4" fill="#274245" />
      <path d="M12 11L14 8H22L24 11H12Z" fill="#1C3234" />
      <circle cx="18" cy="20" r="6" fill="#C8BD90" stroke="#DFD6AE" strokeWidth="2" />
      <circle cx="18" cy="20" r="2.5" fill="#274245" />
      <circle cx="26.5" cy="15" r="1.5" fill="#DFD6AE" />
    </svg>
  );
}

const POPULAR_SKILLS = [
  {
    id: 'python',
    name: 'Python',
    peopleCount: '2.5k+ people',
    icon: PythonSkillIcon,
    bgTint: 'bg-[#EDE7CB]',
  },
  {
    id: 'graphic-design',
    name: 'Graphic Design',
    peopleCount: '1.8k+ people',
    icon: GraphicDesignSkillIcon,
    bgTint: 'bg-[#EDE7CB]',
  },
  {
    id: 'spanish',
    name: 'Spanish',
    peopleCount: '1.2k+ people',
    icon: SpanishSkillIcon,
    bgTint: 'bg-[#EDE7CB]',
  },
  {
    id: 'guitar',
    name: 'Guitar',
    peopleCount: '980+ people',
    icon: GuitarSkillIcon,
    bgTint: 'bg-[#EDE7CB]',
  },
  {
    id: 'digital-marketing',
    name: 'Digital Marketing',
    peopleCount: '750+ people',
    icon: MarketingSkillIcon,
    bgTint: 'bg-[#EDE7CB]',
  },
  {
    id: 'photography',
    name: 'Photography',
    peopleCount: '620+ people',
    icon: PhotographySkillIcon,
    bgTint: 'bg-[#EDE7CB]',
  },
];

const PREVIEW_PEERS = [
  {
    id: 'priya',
    name: 'Priya Sharma',
    teaches: 'Graphic Design',
    learns: 'UI/UX Design',
    location: 'New Delhi, India',
    rating: '4.8',
    reviews: 24,
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'james',
    name: 'James Miller',
    teaches: 'Python',
    learns: 'Data Science',
    location: 'Toronto, Canada',
    rating: '4.7',
    reviews: 18,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },
  {
    id: 'sara',
    name: 'Sara Khan',
    teaches: 'Public Speaking',
    learns: 'Communication',
    location: 'Lahore, Pakistan',
    rating: '4.9',
    reviews: 32,
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
  },
];

const COMMUNITY_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [navSearch, setNavSearch] = useState('');
  const [previewSearch, setPreviewSearch] = useState('');
  const [activeNavTab, setActiveNavTab] = useState('home');

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (isAuthenticated) {
      navigate(ROUTES.DISCOVER);
    } else {
      const el = document.getElementById('popular-skills-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleActionNavigate() {
    if (isAuthenticated) {
      navigate(ROUTES.DISCOVER);
    } else {
      navigate(ROUTES.REGISTER);
    }
  }

  const filteredPopularSkills = POPULAR_SKILLS.filter((skill) => {
    const q = (navSearch || previewSearch).trim().toLowerCase();
    if (!q) return true;
    return skill.name.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#DFD6AE] flex flex-col selection:bg-[#274245] selection:text-[#DFD6AE]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-50 bg-[#EDE7CB] border-b border-[#C8BD90] shadow-sm">
        <div className="mx-auto flex h-[72px] max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-10">
          {/* Left: Brand Lockup + Primary Navigation */}
          <div className="flex items-center gap-8 lg:gap-10">
            <Link to={ROUTES.LANDING} className="flex items-center gap-2.5 shrink-0">
              <SkillSwapLogo className="h-9 w-9" />
              <span className="text-[22px] font-extrabold tracking-tight text-[#274245]">
                SkillsXchange
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-7 h-[72px]">
              <a
                href="#top"
                onClick={() => setActiveNavTab('home')}
                className={`relative flex items-center h-full text-sm font-semibold transition-colors ${
                  activeNavTab === 'home'
                    ? 'text-[#274245]'
                    : 'text-[#274245]/70 hover:text-[#274245]'
                }`}
              >
                Home
                {activeNavTab === 'home' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[#274245]" />
                )}
              </a>
              <a
                href="#popular-skills-section"
                onClick={() => setActiveNavTab('explore')}
                className={`relative flex items-center h-full text-sm font-semibold transition-colors ${
                  activeNavTab === 'explore'
                    ? 'text-[#274245]'
                    : 'text-[#274245]/70 hover:text-[#274245]'
                }`}
              >
                Explore
                {activeNavTab === 'explore' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[#274245]" />
                )}
              </a>
              <a
                href="#how-it-works"
                onClick={() => setActiveNavTab('how')}
                className={`relative flex items-center h-full text-sm font-semibold transition-colors ${
                  activeNavTab === 'how'
                    ? 'text-[#274245]'
                    : 'text-[#274245]/70 hover:text-[#274245]'
                }`}
              >
                How It Works
                {activeNavTab === 'how' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[#274245]" />
                )}
              </a>
              <a
                href="#about-features"
                onClick={() => setActiveNavTab('about')}
                className={`relative flex items-center h-full text-sm font-semibold transition-colors ${
                  activeNavTab === 'about'
                    ? 'text-[#274245]'
                    : 'text-[#274245]/70 hover:text-[#274245]'
                }`}
              >
                About
                {activeNavTab === 'about' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[3px] rounded-t-full bg-[#274245]" />
                )}
              </a>
            </nav>
          </div>

          {/* Right: Search Input + Auth Actions */}
          <div className="flex items-center gap-3 sm:gap-4">
            <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#274245]/60" />
              <input
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search skills, people..."
                className="w-48 lg:w-64 rounded-xl bg-[#F7F4E1] pl-10 pr-4 py-2 text-sm text-[#274245] placeholder-[#274245]/50 border border-[#C8BD90] focus:border-[#274245] focus:outline-none transition-all"
              />
            </form>

            {isAuthenticated ? (
              <Link
                to={ROUTES.DASHBOARD}
                className="inline-flex items-center gap-2 rounded-xl bg-[#274245] hover:bg-[#1C3234] px-5 py-2.5 text-sm font-semibold text-[#DFD6AE] shadow-sm transition-colors"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to={ROUTES.LOGIN}
                  className="px-3 py-2 text-sm font-semibold text-[#274245] hover:underline transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="inline-flex items-center justify-center rounded-xl bg-[#274245] hover:bg-[#1C3234] px-5 py-2.5 text-sm font-semibold text-[#DFD6AE] shadow-sm transition-all"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section with 2-Column Split & Interactive Dashboard Preview */}
      <section
        id="top"
        className="relative overflow-hidden bg-gradient-to-br from-[#DFD6AE] via-[#EDE7CB] to-[#DFD6AE] pt-10 pb-14 lg:pt-14 lg:pb-20 border-b border-[#C8BD90]"
      >
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Column: Value Proposition & CTAs */}
            <div className="lg:col-span-5 xl:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2.5 rounded-lg bg-[#EDE7CB] border border-[#C8BD90] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#274245]">
                <span>Learn</span>
                <span className="text-[#274245]/40">&bull;</span>
                <span>Teach</span>
                <span className="text-[#274245]/40">&bull;</span>
                <span>Exchange</span>
              </div>

              <h1 className="text-4xl sm:text-5xl xl:text-[52px] font-extrabold tracking-tight text-[#274245] leading-[1.12]">
                Share What You Know.
                <span className="block text-[#1C3234] mt-1.5">
                  Learn What You Love.
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-[#274245]/85 leading-relaxed max-w-xl font-normal">
                Connect with people who have the skills you want to learn, share your own
                expertise, and grow together through meaningful skill exchanges.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-4">
                <Link
                  to={isAuthenticated ? ROUTES.DASHBOARD : ROUTES.REGISTER}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#274245] hover:bg-[#1C3234] px-7 py-3.5 text-base font-semibold text-[#DFD6AE] shadow-lg transition-all"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <a
                  href="#popular-skills-section"
                  className="inline-flex items-center justify-center rounded-xl border-2 border-[#274245] bg-[#F7F4E1] hover:bg-[#EDE7CB] px-7 py-3.5 text-base font-semibold text-[#274245] transition-all"
                >
                  Explore Skills
                </a>
              </div>

              {/* Overlapping User Avatars + Community Proof */}
              <div className="pt-3 flex items-center gap-3.5">
                <div className="flex -space-x-2.5 shrink-0">
                  {COMMUNITY_AVATARS.map((src, idx) => (
                    <img
                      key={idx}
                      src={src}
                      alt="SkillSwap member"
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-[#EDE7CB] shadow-sm"
                    />
                  ))}
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#274245]/80">
                  Join <span className="font-bold text-[#274245]">10,000+</span> learners and teachers around the world
                </p>
              </div>
            </div>

            {/* Right Column: Interactive Dashboard Preview Window */}
            <div className="lg:col-span-7 xl:col-span-7 relative">
              {/* Decorative Spark Rays */}
              <svg
                viewBox="0 0 60 60"
                fill="none"
                className="hidden sm:block absolute -top-7 -right-5 h-12 w-12 text-[#274245] pointer-events-none z-20"
                aria-hidden="true"
              >
                <path
                  d="M12 28L28 8M24 36L48 22M30 46L54 44"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>

              <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] shadow-xl overflow-hidden">
                <div className="flex min-h-[430px]">
                  {/* Mini Sidebar inside Preview */}
                  <div className="hidden sm:flex w-[170px] border-r border-[#C8BD90] bg-[#EDE7CB] flex-col justify-between p-4 shrink-0">
                    <div className="space-y-5">
                      {/* Mini Brand */}
                      <div className="flex items-center gap-2 px-1">
                        <SkillSwapLogo className="h-6 w-6" />
                        <span className="text-sm font-extrabold tracking-tight text-[#274245]">
                          SkillsXchange
                        </span>
                      </div>

                      {/* Mini Nav List */}
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="w-full flex items-center gap-2.5 rounded-xl bg-[#274245] px-3 py-2 text-xs font-bold text-[#DFD6AE]"
                        >
                          <Home className="h-3.5 w-3.5" />
                          <span>Home</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#274245]/80 hover:bg-[#DFD6AE]"
                        >
                          <Compass className="h-3.5 w-3.5 text-[#274245]/60" />
                          <span>Discover</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#274245]/80 hover:bg-[#DFD6AE]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-[#274245]/60" />
                          <span>Messages</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#274245]/80 hover:bg-[#DFD6AE]"
                        >
                          <Calendar className="h-3.5 w-3.5 text-[#274245]/60" />
                          <span>Sessions</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#274245]/80 hover:bg-[#DFD6AE]"
                        >
                          <Wallet className="h-3.5 w-3.5 text-[#274245]/60" />
                          <span>Wallet</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#274245]/80 hover:bg-[#DFD6AE]"
                        >
                          <User className="h-3.5 w-3.5 text-[#274245]/60" />
                          <span>Profile</span>
                        </button>
                      </div>
                    </div>

                    {/* Bottom Mini User Card */}
                    <div className="pt-3 border-t border-[#C8BD90] flex items-center gap-2.5">
                      <img
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                        alt="Alex Carter"
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-[#C8BD90]"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#274245] truncate">Alex Carter</p>
                        <p className="text-[9px] text-[#274245]/60 truncate">Verified Member</p>
                      </div>
                    </div>
                  </div>

                  {/* Mini Main Workspace */}
                  <div className="flex-1 bg-[#F7F4E1] p-4 sm:p-5 space-y-4">
                    {/* Top Greeting Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-[#274245]">
                          Good morning, Alex 👋
                        </h3>
                        <p className="text-[11px] text-[#274245]/70">
                          Ready to learn something new today?
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EDE7CB] border border-[#C8BD90] text-[#274245] hover:bg-[#DFD6AE]"
                          aria-label="Notifications"
                        >
                          <Bell className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#274245] text-[#DFD6AE]"
                          aria-label="User Profile"
                        >
                          <User className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Mini Search Input */}
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#274245]/50" />
                      <input
                        type="text"
                        value={previewSearch}
                        onChange={(e) => setPreviewSearch(e.target.value)}
                        placeholder="Search for skills, people or topics..."
                        className="w-full rounded-xl bg-[#EDE7CB] border border-[#C8BD90] pl-8 pr-3 py-2 text-xs text-[#274245] placeholder-[#274245]/50 focus:border-[#274245] focus:outline-none"
                      />
                    </div>

                    {/* Popular Skills inside Preview */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#274245]">
                          Popular Skills
                        </span>
                        <a
                          href="#popular-skills-section"
                          className="text-[11px] font-semibold text-[#274245] hover:underline"
                        >
                          View All
                        </a>
                      </div>
                      <div className="grid grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="flex items-center gap-2 rounded-xl bg-[#EDE7CB] border border-[#C8BD90] p-2.5 text-left hover:border-[#274245] transition-all"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DFD6AE]">
                            <PythonSkillIcon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#274245] truncate">Python</p>
                            <p className="text-[9px] text-[#274245]/60 truncate">Teach &bull; Learn</p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="flex items-center gap-2 rounded-xl bg-[#EDE7CB] border border-[#C8BD90] p-2.5 text-left hover:border-[#274245] transition-all"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DFD6AE]">
                            <GraphicDesignSkillIcon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#274245] truncate">Graphic Design</p>
                            <p className="text-[9px] text-[#274245]/60 truncate">Teach &bull; Learn</p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="flex items-center gap-2 rounded-xl bg-[#EDE7CB] border border-[#C8BD90] p-2.5 text-left hover:border-[#274245] transition-all"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DFD6AE]">
                            <SpanishSkillIcon className="h-5 w-5 text-[10px]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-[#274245] truncate">Spanish</p>
                            <p className="text-[9px] text-[#274245]/60 truncate">Teach &bull; Learn</p>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Recommended for You inside Preview */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#274245]">
                          Recommended for You
                        </span>
                        <button
                          type="button"
                          onClick={handleActionNavigate}
                          className="text-[11px] font-semibold text-[#274245] hover:underline"
                        >
                          View All
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {PREVIEW_PEERS.map((peer) => (
                          <div
                            key={peer.id}
                            className="rounded-xl bg-[#EDE7CB] border border-[#C8BD90] p-3 flex flex-col justify-between space-y-2.5"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2">
                                <img
                                  src={peer.avatar}
                                  alt={peer.name}
                                  className="h-8 w-8 rounded-full object-cover shrink-0"
                                />
                                <p className="text-xs font-bold text-[#274245] truncate">
                                  {peer.name}
                                </p>
                              </div>

                              <p className="text-[10px] font-semibold text-[#274245] truncate">
                                {peer.teaches} <span className="text-[#274245]/60">&rarr;</span> {peer.learns}
                              </p>

                              <p className="flex items-center gap-1 text-[10px] text-[#274245]/70 truncate">
                                <MapPin className="h-2.5 w-2.5 text-[#274245]/60 shrink-0" />
                                <span className="truncate">{peer.location}</span>
                              </p>
                            </div>

                            <div className="pt-1 border-t border-[#C8BD90]/50 flex items-center justify-between gap-1">
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#274245] tabular-nums">
                                <Star className="h-3 w-3 fill-[#274245] text-[#274245]" />
                                {peer.rating}{' '}
                                <span className="text-[#274245]/60 font-normal">({peer.reviews})</span>
                              </span>
                              <button
                                type="button"
                                onClick={handleActionNavigate}
                                className="rounded-lg bg-[#274245] hover:bg-[#1C3234] px-2.5 py-1 text-[10px] font-semibold text-[#DFD6AE] transition-colors"
                              >
                                Chat
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Feature Strip */}
      <section id="about-features" className="bg-[#EDE7CB] border-b border-[#C8BD90] py-8">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#274245] text-[#DFD6AE]">
                <Globe className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#274245]">Global Community</h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#274245]/75 leading-relaxed">
                  Connect with learners and teachers from around the world.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#274245] text-[#DFD6AE]">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#274245]">Mutual Growth</h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#274245]/75 leading-relaxed">
                  Exchange skills, not money. Learn and teach together.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#274245] text-[#DFD6AE]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#274245]">Safe &amp; Secure</h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#274245]/75 leading-relaxed">
                  Verified profiles, secure messaging, and trusted reviews.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#274245] text-[#DFD6AE]">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#274245]">Skill Credits</h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#274245]/75 leading-relaxed">
                  Earn and spend credits for skill exchanges.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Skills 6-Card Grid Section */}
      <section id="popular-skills-section" className="py-12 lg:py-16 bg-[#DFD6AE]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#274245]">
                Popular Skills
              </h2>
              <p className="mt-1 text-sm sm:text-base text-[#274245]/75">
                Discover trending skills and find the perfect exchange match.
              </p>
            </div>
            <Link
              to={isAuthenticated ? ROUTES.DISCOVER : ROUTES.REGISTER}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#274245] hover:underline transition-colors shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {filteredPopularSkills.map((skill) => {
              const IconComponent = skill.icon;
              return (
                <div
                  key={skill.id}
                  onClick={handleActionNavigate}
                  className="cursor-pointer group rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 shadow-sm hover:shadow-md hover:border-[#274245] transition-all flex flex-col justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${skill.bgTint} group-hover:scale-105 transition-transform`}
                    >
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#274245] truncate group-hover:underline transition-colors">
                        {skill.name}
                      </h3>
                      <p className="text-xs text-[#274245]/70 font-medium tabular-nums">
                        {skill.peopleCount}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#C8BD90]/50 flex items-center justify-between text-xs font-semibold text-[#274245]/80">
                    <div className="flex items-center gap-2">
                      <span className="hover:underline transition-colors">Learn</span>
                      <span className="text-[#274245]/40">|</span>
                      <span className="hover:underline transition-colors">Teach</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#274245]/60 group-hover:text-[#274245] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-14 bg-[#EDE7CB] border-t border-[#C8BD90]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#274245]">
              How SkillsXchange Works
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#274245]">
              Three steps to your first skill exchange
            </h2>
            <p className="mt-2 text-sm text-[#274245]/75">
              Open to students, working professionals, freelancers, mentors, and hobbyists worldwide.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#C8BD90] bg-[#F7F4E1] p-6 shadow-2xs">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#274245] text-sm font-extrabold text-[#DFD6AE]">
                01
              </span>
              <h3 className="mt-4 text-base font-bold text-[#274245]">
                List What You Teach &amp; Learn
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#274245]/80 leading-relaxed">
                Create your free profile with any email address, add the skills you can share, and select the skills you want to learn next.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C8BD90] bg-[#F7F4E1] p-6 shadow-2xs">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#274245] text-sm font-extrabold text-[#DFD6AE]">
                02
              </span>
              <h3 className="mt-4 text-base font-bold text-[#274245]">
                Discover &amp; Propose a Swap
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#274245]/80 leading-relaxed">
                Browse compatible peers matched by skill overlap, availability, and ratings. Chat directly and schedule a 1-on-1 session.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C8BD90] bg-[#F7F4E1] p-6 shadow-2xs">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#274245] text-sm font-extrabold text-[#DFD6AE]">
                03
              </span>
              <h3 className="mt-4 text-base font-bold text-[#274245]">
                Exchange &amp; Earn Skill Credits
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#274245]/80 leading-relaxed">
                Start with 3 complimentary Skill Credits upon verification. Teach 1 hour to earn 1 credit, or spend 1 credit to learn from any mentor.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="mt-auto border-t border-[#C8BD90] bg-[#EDE7CB] py-8">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#274245]/75">
          <div className="flex items-center gap-2">
            <SkillSwapLogo className="h-6 w-6" />
            <span className="font-bold text-[#274245]">SkillsXchange</span>
            <span>&bull; Learn. Teach. Exchange.</span>
          </div>
          <p>&copy; {new Date().getFullYear()} SkillsXchange. Open to learners and teachers worldwide.</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
