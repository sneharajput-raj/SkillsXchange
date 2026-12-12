import React, { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWallet } from '../../context/WalletContext';
import * as notificationApi from '../../api/notificationApi';
import { ROUTES } from '../../utils/constants';
import SkillSwapLogo from '../common/SkillSwapLogo';
import UserAvatar from '../common/UserAvatar';
import {
  Home,
  Users,
  Award,
  ArrowLeftRight,
  Calendar,
  User,
  Bell,
  LogOut,
  BookOpen,
  Wallet,
  ChevronDown,
  Menu,
  X,
  Search,
  Star,
  Sparkles,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { availableCredits, refreshBalance } = useWallet();
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const navLinks = [
    { to: ROUTES.DASHBOARD, label: 'Home', icon: Home },
    { to: ROUTES.DISCOVER, label: 'Find People', icon: Users },
    { to: ROUTES.MY_SKILLS, label: 'My Skills', icon: Award },
    { to: ROUTES.SWAPS, label: 'My Swaps', icon: ArrowLeftRight },
    { to: ROUTES.SESSIONS, label: 'Sessions', icon: Calendar },
    ...(isAdmin ? [{ to: ROUTES.ADMIN_DASHBOARD, label: 'Admin', icon: ShieldAlert }] : []),
  ];

  useEffect(() => {
    refreshBalance();
    loadUnreadCount();
  }, []);

  async function loadUnreadCount() {
    try {
      const res = await notificationApi.getUnreadCount();
      setUnreadCount(res?.data?.unreadCount ?? 0);
    } catch {
      // Non-blocking fallback
    }
  }

  function handleLogout() {
    logout();
    navigate(ROUTES.LOGIN);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileMenuOpen(false);
    if (q) {
      navigate(`${ROUTES.DISCOVER}?q=${encodeURIComponent(q)}`);
    } else {
      navigate(ROUTES.DISCOVER);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#C8BD90] bg-[#EDE7CB]/95 backdrop-blur-xs shadow-2xs">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu Button + Brand Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-xl p-2 text-[#274245] hover:bg-[#DFD6AE] xl:hidden transition-colors cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link
            to={ROUTES.DASHBOARD}
            className="flex items-center gap-2 group whitespace-nowrap shrink-0"
          >
            <SkillSwapLogo className="h-8 w-8 group-hover:scale-105 transition-transform" />
            <span className="text-lg sm:text-[19px] font-extrabold tracking-tight text-[#274245]">
              SkillsXchange
            </span>
          </Link>
        </div>

        {/* Center: Primary Navigation Links (without duplicate Profile link) */}
        <nav className="hidden xl:flex items-center gap-1 rounded-2xl bg-[#DFD6AE]/60 p-1 border border-[#C8BD90]/70">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[13px] font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#274245] text-[#DFD6AE] shadow-2xs'
                      : 'text-[#274245] hover:bg-[#F7F4E1] hover:text-[#1C3234]'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right: Search + Start Teaching CTA + Notifications + Profile (with Points on top) */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Compact Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden lg:block w-48 2xl:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#274245]/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, peers..."
              className="w-full rounded-xl bg-[#F7F4E1] pl-8 pr-3 py-1.5 text-xs text-[#274245] placeholder-[#5A7679] border border-[#C8BD90] focus:border-[#274245] focus:outline-none transition-all"
            />
          </form>

          {/* Start Teaching CTA Button */}
          <button
            type="button"
            onClick={() => navigate(ROUTES.MY_SKILLS)}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-[#274245] hover:bg-[#1C3234] px-3.5 py-1.5 text-xs font-bold text-[#DFD6AE] shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#DFD6AE]" />
            <span>Start Teaching</span>
          </button>

          {/* Notifications Bell */}
          <Link
            to={ROUTES.NOTIFICATIONS}
            className="relative rounded-xl p-2 text-[#274245] hover:bg-[#DFD6AE] transition-colors"
            title="Notifications"
          >
            <Bell className="h-[18px] w-[18px] stroke-[1.9]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#274245] px-1 text-[10px] font-bold text-[#DFD6AE] shadow-xs tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          {/* Far Right: User Profile with Points displayed directly on top */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-2xl border border-[#C8BD90]/80 bg-[#F7F4E1]/80 hover:bg-[#DFD6AE] py-1 pl-1.5 pr-2.5 text-[#274245] focus:outline-none transition-colors cursor-pointer"
              aria-expanded={dropdownOpen}
            >
              <div className="relative">
                <UserAvatar
                  src={user?.avatarUrl}
                  name={user?.fullName || 'Sneha Rajput'}
                  className="h-8 w-8"
                  ringClassName="ring-2 ring-[#C8BD90]"
                />
                {/* Mobile mini points badge on avatar */}
                <span className="sm:hidden absolute -top-1.5 -right-1.5 inline-flex items-center gap-0.5 rounded-full bg-[#274245] px-1.5 py-0.5 text-[9px] font-extrabold text-[#DFD6AE] shadow-2xs tabular-nums">
                  ★ {availableCredits ?? 0}
                </span>
              </div>

              <div className="hidden sm:flex flex-col items-start leading-tight">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#274245] tabular-nums">
                  <Star className="h-2.5 w-2.5 fill-[#274245] text-[#274245]" />
                  <span>{availableCredits ?? 0} pts</span>
                </span>
                <span className="text-xs font-bold text-[#274245] max-w-[115px] truncate whitespace-nowrap">
                  {user?.fullName || 'Sneha Rajput'}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-[#274245]" />
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#C8BD90] bg-[#F7F4E1] py-1.5 shadow-xl z-50 text-[#274245]">
                  <div className="border-b border-[#C8BD90] px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#274245] truncate">
                        {user?.fullName || 'Sneha Rajput'}
                      </p>
                      <Link
                        to={ROUTES.WALLET}
                        onClick={() => setDropdownOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#274245] px-2 py-0.5 text-[10px] font-extrabold text-[#DFD6AE] tabular-nums shrink-0"
                      >
                        <Star className="h-2.5 w-2.5 fill-[#DFD6AE] text-[#DFD6AE]" />
                        <span>{availableCredits ?? 0} pts</span>
                      </Link>
                    </div>
                    <p className="text-[11px] text-[#3B5B5F] truncate mt-0.5">{user?.email}</p>
                  </div>

                  <Link
                    to={ROUTES.PROFILE}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#274245] hover:bg-[#EDE7CB] transition-colors"
                  >
                    <User className="h-4 w-4 text-[#274245]" />
                    Profile
                  </Link>

                  <Link
                    to={ROUTES.MY_SKILLS}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#274245] hover:bg-[#EDE7CB] transition-colors"
                  >
                    <BookOpen className="h-4 w-4 text-[#274245]" />
                    My Skills
                  </Link>

                  <Link
                    to={ROUTES.SWAPS}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#274245] hover:bg-[#EDE7CB] transition-colors"
                  >
                    <ArrowLeftRight className="h-4 w-4 text-[#274245]" />
                    My Swaps
                  </Link>

                  <Link
                    to={ROUTES.WALLET}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#274245] hover:bg-[#EDE7CB] transition-colors"
                  >
                    <Wallet className="h-4 w-4 text-[#274245]" />
                    Skill Credits ({availableCredits ?? 0})
                  </Link>

                  {isAdmin && (
                    <Link
                      to={ROUTES.ADMIN_DASHBOARD}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-[#274245] hover:bg-[#EDE7CB] transition-colors"
                    >
                      <ShieldAlert className="h-4 w-4 text-[#274245]" />
                      Admin Console
                    </Link>
                  )}

                  <div className="my-1 border-t border-[#C8BD90]" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-[#1C3234] hover:bg-[#EDE7CB] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 text-[#1C3234]" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Responsive Mobile/Tablet Navigation Menu (< xl) */}
      {mobileMenuOpen && (
        <div className="border-t border-[#C8BD90] bg-[#EDE7CB] px-4 pt-3 pb-4 xl:hidden space-y-3 shadow-lg">
          {/* Mobile Search */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#274245]/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for skills, people..."
              className="w-full rounded-xl bg-[#F7F4E1] pl-10 pr-4 py-2 text-xs text-[#274245] placeholder-[#5A7679] border border-[#C8BD90] focus:border-[#274245] focus:outline-none"
            />
          </form>

          {/* Navigation Links Grid */}
          <nav className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#274245] text-[#DFD6AE]'
                        : 'bg-[#F7F4E1]/70 text-[#274245] hover:bg-[#DFD6AE]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Compact Skill Credits & Start Teaching Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <Link
              to={ROUTES.WALLET}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl border border-[#C8BD90] bg-[#F7F4E1] px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E2DAB3]">
                  <Star className="h-3.5 w-3.5 fill-[#274245] text-[#274245]" />
                </span>
                <div>
                  <span className="block font-bold text-[#274245]">Skill Credits</span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#3B5B5F]">
                    View History <ArrowRight className="h-2.5 w-2.5" />
                  </span>
                </div>
              </div>
              <span className="text-base font-extrabold text-[#274245] tabular-nums">
                {availableCredits ?? 0}
              </span>
            </Link>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C8BD90] bg-[#DFD6AE] px-3 py-2">
              <span className="text-[11px] font-bold text-[#274245] leading-tight">
                Share your skills, create impact!
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(ROUTES.MY_SKILLS);
                }}
                className="shrink-0 rounded-lg bg-[#274245] hover:bg-[#1C3234] px-3 py-1.5 text-[11px] font-bold text-[#DFD6AE] transition-colors cursor-pointer"
              >
                Start Teaching
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
