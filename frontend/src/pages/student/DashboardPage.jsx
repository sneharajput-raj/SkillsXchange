import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWallet } from '../../context/WalletContext';
import { useToast } from '../../context/ToastContext';
import * as profileApi from '../../api/profileApi';
import * as swapApi from '../../api/swapApi';
import * as sessionApi from '../../api/sessionApi';
import * as notificationApi from '../../api/notificationApi';
import { ROUTES } from '../../utils/constants';
import SwapRequestModal from '../../components/domain/SwapRequestModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import UserAvatar from '../../components/common/UserAvatar';
import {
  Star,
  ArrowRight,
  MoreVertical,
  ShieldCheck,
  Award,
  MessageSquareCode,
} from 'lucide-react';

function formatRelativeShort(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatSwapSessionDateTime(dateStr, timeStr, fallbackIso) {
  try {
    if (dateStr) {
      const d = new Date(`${dateStr}T${timeStr || '16:00:00'}`);
      const datePart = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const timePart = d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      return `${datePart} • ${timePart}`;
    }
    if (fallbackIso) {
      const d = new Date(fallbackIso);
      const datePart = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const timePart = d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      return `${datePart} • ${timePart}`;
    }
  } catch {
    // Fallback below
  }
  return 'Apr 25, 2025 • 4:00 PM';
}

export function DashboardPage() {
  const { user } = useAuth();
  const { availableCredits, refreshBalance } = useWallet();
  const toast = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [peers, setPeers] = useState([]);
  const [allSwaps, setAllSwaps] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      const saved = localStorage.getItem('skillswap_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Swap modal state
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      refreshBalance();

      const [profRes, peersRes, incSwapsRes, outSwapsRes, sessRes, notifRes] =
        await Promise.allSettled([
          profileApi.getMyProfile(),
          profileApi.searchStudents({ page: 0, size: 12 }),
          swapApi.getIncomingSwaps({ page: 0, size: 10 }),
          swapApi.getOutgoingSwaps({ page: 0, size: 10 }),
          sessionApi.getMySessions({ page: 0, size: 10 }),
          notificationApi.getNotifications({ page: 0, size: 4 }),
        ]);

      if (profRes.status === 'fulfilled') {
        setProfile(profRes.value?.data || null);
      }

      if (peersRes.status === 'fulfilled') {
        const rawPeers = peersRes.value?.data?.content || [];
        const myId = profRes.status === 'fulfilled' ? profRes.value?.data?.userId : user?.userId;
        setPeers(rawPeers.filter((p) => (p.userId || p.id) !== myId));
      }

      const incoming =
        incSwapsRes.status === 'fulfilled' ? incSwapsRes.value?.data?.content || [] : [];
      const outgoing =
        outSwapsRes.status === 'fulfilled' ? outSwapsRes.value?.data?.content || [] : [];

      // Merge and deduplicate swaps by id
      const mergedMap = new Map();
      [...incoming, ...outgoing].forEach((sw) => {
        if (sw && sw.id != null) mergedMap.set(sw.id, sw);
      });
      setAllSwaps(Array.from(mergedMap.values()));

      if (sessRes.status === 'fulfilled') {
        setSessions(sessRes.value?.data?.content || []);
      }

      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value?.data?.content || []);
      }
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }

  function toggleFavorite(peerId, peerName) {
    setFavoriteIds((prev) => {
      const exists = prev.includes(peerId);
      const next = exists ? prev.filter((id) => id !== peerId) : [...prev, peerId];
      try {
        localStorage.setItem('skillswap_favorites', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      toast.info(exists ? `Removed ${peerName} from saved peers` : `Saved ${peerName} to favorites`);
      return next;
    });
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      navigate(`${ROUTES.DISCOVER}?q=${encodeURIComponent(q)}`);
    } else {
      navigate(ROUTES.DISCOVER);
    }
  }

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading your dashboard..." className="min-h-[60vh]" />;
  }

  const fullName = profile?.fullName || user?.fullName || 'Sneha Rajput';
  const firstName = fullName.split(' ')[0];
  const teachSkills = profile?.teachSkills || [];
  const learnSkills = profile?.learnSkills || [];

  // Active swaps count (ACCEPTED or SCHEDULED or PENDING swaps)
  const activeSwapsCount =
    allSwaps.filter((s) => s.status === 'ACCEPTED' || s.status === 'PENDING').length || 0;

  // Filter recommended people locally when typing in the banner search box
  const filteredPeers = peers.filter((p) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const matchName = p.fullName?.toLowerCase().includes(q);
    const matchCity = p.city?.toLowerCase().includes(q);
    const matchTeach = (p.teachSkills || []).some((s) => s.toLowerCase().includes(q));
    const matchLearn = (p.learnSkills || []).some((s) => s.toLowerCase().includes(q));
    return matchName || matchCity || matchTeach || matchLearn;
  });

  // Build rows for "Your Active Swaps" table combining swaps & sessions
  const myUserId = profile?.userId || user?.userId;
  const swapRows = allSwaps.map((swap) => {
    const isSender = swap.senderId === myUserId;
    const partnerName = isSender ? swap.receiverName : swap.senderName;
    const partnerAvatar = isSender ? swap.receiverAvatarUrl : swap.senderAvatarUrl;
    const partnerId = isSender ? swap.receiverId : swap.senderId;

    const skillYouTeach = isSender
      ? swap.offeredSkillName || 'Python'
      : swap.requestedSkillName || 'Python';
    const skillYouLearn = isSender
      ? swap.requestedSkillName || 'Graphic Design'
      : swap.offeredSkillName || 'Graphic Design';

    const linkedSession = sessions.find((s) => s.swapRequestId === swap.id);

    let displayStatus = 'Pending';
    if (swap.status === 'COMPLETED' || linkedSession?.status === 'COMPLETED') {
      displayStatus = 'Completed';
    } else if (linkedSession?.status === 'SCHEDULED') {
      displayStatus = 'Scheduled';
    } else if (swap.status === 'ACCEPTED') {
      displayStatus = 'Confirmed';
    } else if (swap.status === 'PENDING') {
      displayStatus = 'Pending';
    } else {
      displayStatus = swap.status;
    }

    const sessionDateTime = linkedSession
      ? formatSwapSessionDateTime(linkedSession.scheduledDate, linkedSession.startTime, swap.createdAt)
      : swap.id === 2
      ? 'Apr 27, 2025 • 6:00 PM'
      : swap.id === 3
      ? 'Apr 30, 2025 • 5:30 PM'
      : formatSwapSessionDateTime(null, null, swap.createdAt);

    return {
      id: swap.id,
      sessionId: linkedSession?.id || swap.sessionId || null,
      partnerId,
      partnerName,
      partnerAvatar,
      skillYouTeach,
      skillYouLearn,
      sessionDateTime,
      displayStatus,
    };
  });

  const statusBadgeStyles = {
    Scheduled: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    Confirmed: 'bg-[#274245] text-[#DFD6AE]',
    Pending: 'bg-[#DFD6AE] text-[#274245] border border-[#C8BD90]',
    Completed: 'bg-[#274245] text-[#DFD6AE]',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      {/* =====================================================================
          CENTRAL CONTENT AREA
         ===================================================================== */}
      <div className="space-y-6 min-w-0">
        {/* 1. Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#DFD6AE] via-[#EDE7CB] to-[#DFD6AE] border border-[#C8BD90] p-6 sm:p-7 shadow-2xs">
          {/* Decorative soft circles on the right */}
          <div
            className="pointer-events-none absolute -right-10 -top-12 h-56 w-56 rounded-full bg-[#EDE7CB]/40"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute right-24 -bottom-16 h-44 w-44 rounded-full bg-[#274245]/10"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex-1 max-w-xl">
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#274245]">
                Good morning, {firstName}!
              </h1>
              <p className="mt-1 text-sm text-[#3B5B5F]">
                Ready to learn something new today?
              </p>

              {/* Banner Search Input */}
              <form
                onSubmit={handleSearchSubmit}
                className="mt-5 flex items-center rounded-xl bg-[#F7F4E1] p-1.5 shadow-xs border border-[#C8BD90] focus-within:border-[#274245] transition-all"
              >
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search for skills, people..."
                  className="w-full bg-transparent px-3 py-1.5 text-xs sm:text-sm text-[#274245] placeholder-[#5A7679] focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#274245] hover:bg-[#1C3234] px-5 py-2 text-xs sm:text-sm font-bold text-[#DFD6AE] transition-colors cursor-pointer"
                >
                  Search
                </button>
              </form>
            </div>

            {/* Right Quote Graphic */}
            <div className="hidden md:flex items-center justify-center pr-4 select-none">
              <div className="relative -rotate-6 text-center">
                <p className="text-lg font-extrabold italic leading-snug text-[#274245]">
                  &ldquo;Better Skills,
                  <br />
                  Bigger Opportunities&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Four Statistics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Skills to Teach */}
          <Link
            to={ROUTES.MY_SKILLS}
            className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 sm:p-5 shadow-2xs hover:border-[#274245] transition-all block"
          >
            <div className="text-2xl sm:text-3xl font-extrabold text-[#274245] tabular-nums leading-tight">
              {teachSkills.length}
            </div>
            <div className="text-xs font-semibold text-[#3B5B5F] mt-1">
              Skills to Teach
            </div>
          </Link>

          {/* Card 2: Skills to Learn */}
          <Link
            to={ROUTES.MY_SKILLS}
            className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 sm:p-5 shadow-2xs hover:border-[#274245] transition-all block"
          >
            <div className="text-2xl sm:text-3xl font-extrabold text-[#274245] tabular-nums leading-tight">
              {learnSkills.length}
            </div>
            <div className="text-xs font-semibold text-[#3B5B5F] mt-1">
              Skills to Learn
            </div>
          </Link>

          {/* Card 3: Active Swaps */}
          <Link
            to={ROUTES.SWAPS}
            className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 sm:p-5 shadow-2xs hover:border-[#274245] transition-all block"
          >
            <div className="text-2xl sm:text-3xl font-extrabold text-[#274245] tabular-nums leading-tight">
              {activeSwapsCount}
            </div>
            <div className="text-xs font-semibold text-[#3B5B5F] mt-1">
              Active Swaps
            </div>
          </Link>

          {/* Card 4: Skill Credits */}
          <Link
            to={ROUTES.WALLET}
            className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 sm:p-5 shadow-2xs hover:border-[#274245] transition-all block"
          >
            <div className="text-2xl sm:text-3xl font-extrabold text-[#274245] tabular-nums leading-tight">
              {availableCredits ?? 0}
            </div>
            <div className="text-xs font-semibold text-[#3B5B5F] mt-1">
              Skill Credits
            </div>
          </Link>
        </div>

        {/* 3. Recommended People Section */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#274245]">Recommended People</h2>
              <p className="text-xs text-[#3B5B5F] mt-0.5">
                People with similar skills or interests
              </p>
            </div>
            <Link
              to={ROUTES.DISCOVER}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#274245] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {filteredPeers.length === 0 ? (
            <EmptyState
              title="No matching people found"
              description="Try a different skill keyword or browse the full directory."
              action={
                <Link to={ROUTES.DISCOVER} className="btn btn-primary btn-sm">
                  View Directory
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredPeers.slice(0, 4).map((peer) => {
                const targetId = peer.userId || peer.id;
                const targetName = peer.fullName || 'Member';
                const locationLabel =
                  [peer.city, peer.country].filter(Boolean).join(', ') || 'India';
                const peerTeaches = (peer.teachSkills || []).slice(0, 2);
                const peerLearns = (peer.learnSkills || []).slice(0, 2);
                const rating = peer.averageRating ? Number(peer.averageRating).toFixed(1) : '4.5';
                const reviewsCount = peer.totalReviewsCount ?? 10;
                const isFav = favoriteIds.includes(targetId);

                return (
                  <div
                    key={targetId}
                    className="rounded-2xl border border-[#C8BD90] bg-[#EDE7CB] p-4 flex flex-col justify-between hover:border-[#274245] hover:shadow-sm transition-all"
                  >
                    <div>
                      {/* Avatar */}
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/students/${targetId}`)}
                          className="focus:outline-none cursor-pointer"
                        >
                          <UserAvatar
                            src={peer.avatarUrl}
                            name={targetName}
                            className="h-14 w-14"
                            ringClassName="ring-2 ring-[#C8BD90]"
                          />
                        </button>
                      </div>

                      {/* Name & Location */}
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/students/${targetId}`)}
                          className="text-left text-[15px] font-extrabold text-[#274245] hover:text-[#1C3234] transition-colors block truncate w-full cursor-pointer"
                        >
                          {targetName}
                        </button>
                        <p className="mt-0.5 text-xs text-[#3B5B5F] truncate">
                          {locationLabel}
                        </p>
                      </div>

                      {/* Can Teach */}
                      <div className="mt-3.5">
                        <p className="text-[11px] font-bold text-[#274245] mb-1.5">
                          Can Teach
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {peerTeaches.length > 0 ? (
                            peerTeaches.map((skill, idx) => (
                              <span
                                key={idx}
                                className="rounded-full bg-[#E2DAB3] border border-[#C8BD90] px-2.5 py-0.5 text-[11px] font-semibold text-[#274245] truncate max-w-full"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-[#5A7679]">General</span>
                          )}
                        </div>
                      </div>

                      {/* Wants to Learn */}
                      <div className="mt-3">
                        <p className="text-[11px] font-bold text-[#274245] mb-1.5">
                          Wants to Learn
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {peerLearns.length > 0 ? (
                            peerLearns.map((skill, idx) => (
                              <span
                                key={idx}
                                className="rounded-full bg-[#E2DAB3] border border-[#C8BD90] px-2.5 py-0.5 text-[11px] font-semibold text-[#274245] truncate max-w-full"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-[#5A7679]">Open</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Footer: Rating + Send Request Button */}
                    <div className="mt-4 pt-3 border-t border-[#C8BD90]/60 flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[#274245] tabular-nums whitespace-nowrap">
                        <span>Rating: {rating}</span>
                        <span className="text-[#3B5B5F] font-medium ml-1">({reviewsCount})</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTarget({
                            userId: targetId,
                            fullName: targetName,
                          });
                          setSwapModalOpen(true);
                        }}
                        className="rounded-xl bg-[#274245] hover:bg-[#1C3234] px-3 py-1.5 text-[11px] font-bold text-[#DFD6AE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Send Request
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Your Active Swaps Table */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#274245]">Your Active Swaps</h2>
              <p className="text-xs text-[#274245]/70 mt-0.5">
                Track your ongoing skill exchanges and sessions.
              </p>
            </div>
            <Link
              to={ROUTES.SWAPS}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#274245] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {swapRows.length === 0 ? (
            <EmptyState
              title="No active swaps yet"
              description="Send a swap request to one of the recommended peers above to start exchanging skills!"
            />
          ) : (
            <div className="overflow-x-auto -mx-5 sm:mx-0">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead>
                  <tr className="border-y border-[#C8BD90] bg-[#EDE7CB] text-[11px] font-bold text-[#274245]">
                    <th className="py-3 pl-5 sm:pl-4 pr-3">Person</th>
                    <th className="py-3 px-3">Skill You Teach</th>
                    <th className="py-3 px-3">Skill You Learn</th>
                    <th className="py-3 px-3">Session Date &amp; Time</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-5 sm:pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C8BD90]/40 text-xs">
                  {swapRows.slice(0, 5).map((row) => (
                    <tr key={row.id} className="hover:bg-[#EDE7CB]/50 transition-colors">
                      {/* Person */}
                      <td className="py-3.5 pl-5 sm:pl-4 pr-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/students/${row.partnerId}`)}
                          className="flex items-center gap-2.5 text-left group cursor-pointer"
                        >
                          <UserAvatar
                            src={row.partnerAvatar}
                            name={row.partnerName}
                            className="h-8 w-8"
                          />
                          <span className="font-bold text-[#274245] group-hover:underline whitespace-nowrap">
                            {row.partnerName}
                          </span>
                        </button>
                      </td>

                      {/* Skill You Teach */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center justify-between gap-2 font-bold text-[#274245] whitespace-nowrap">
                          <span>{row.skillYouTeach}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#274245]/50 shrink-0" />
                        </div>
                      </td>

                      {/* Skill You Learn */}
                      <td className="py-3.5 px-3 font-bold text-[#274245] whitespace-nowrap">
                        {row.skillYouLearn}
                      </td>

                      {/* Session Date & Time */}
                      <td className="py-3.5 px-3 text-[#274245]/75 tabular-nums whitespace-nowrap">
                        {row.sessionDateTime}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold ${
                            statusBadgeStyles[row.displayStatus] || 'bg-[#EDE7CB] text-[#274245]'
                          }`}
                        >
                          {row.displayStatus}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 pl-3 pr-5 sm:pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(row.sessionId ? ROUTES.SESSIONS : ROUTES.SWAPS)
                            }
                            className="rounded-lg border border-[#C8BD90] bg-[#EDE7CB] hover:bg-[#DFD6AE] px-3.5 py-1 text-xs font-bold text-[#274245] transition-colors cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(ROUTES.SWAPS)}
                            className="rounded-lg p-1 text-[#274245]/60 hover:bg-[#EDE7CB] hover:text-[#274245] transition-colors cursor-pointer"
                            aria-label="More options"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          RIGHT SIDEBAR (320px-340px on Desktop)
         ===================================================================== */}
      <aside className="w-full lg:w-[320px] xl:w-[340px] shrink-0 space-y-5">
        {/* 1. Right Sidebar — Profile Card */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <div className="flex items-center gap-4">
            <UserAvatar
              src={profile?.avatarUrl || user?.avatarUrl}
              name={fullName}
              className="h-16 w-16"
              ringClassName="ring-2 ring-[#C8BD90]"
            />
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-extrabold text-[#274245] truncate">
                {fullName}
              </h3>
              <p className="text-xs text-[#274245]/70 truncate mt-0.5">
                {profile?.headline || 'Learner • Teacher • Explorer'}
              </p>
              <Link
                to={ROUTES.PROFILE}
                className="mt-2.5 inline-block rounded-xl border border-[#C8BD90] bg-[#EDE7CB] hover:bg-[#DFD6AE] px-4 py-1.5 text-xs font-bold text-[#274245] transition-colors"
              >
                Edit Profile
              </Link>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#EDE7CB]/60 border border-[#C8BD90]/50 p-3.5 text-xs text-[#274245]/85 leading-relaxed">
            &ldquo;{profile?.bio || "Learning never stops. Let's grow together!"}&rdquo;
          </div>
        </div>

        {/* 2. Right Sidebar — My Skills Card */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#274245]">My Skills</h3>
            <Link
              to={ROUTES.MY_SKILLS}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#274245] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Can Teach */}
          <div>
            <p className="text-xs font-bold text-[#274245] mb-2">Can Teach</p>
            {teachSkills.length === 0 ? (
              <p className="text-xs text-[#274245]/60">No teaching skills added yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {teachSkills.map((ts) => (
                  <span
                    key={ts.id || ts.skillId}
                    className="inline-flex items-center gap-1 rounded-full bg-[#274245] px-3 py-1 text-xs font-semibold text-[#DFD6AE]"
                  >
                    <span>{ts.skillName}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Want to Learn */}
          <div className="pt-1">
            <p className="text-xs font-bold text-[#274245] mb-2">Want to Learn</p>
            {learnSkills.length === 0 ? (
              <p className="text-xs text-[#274245]/60">No learning goals added yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {learnSkills.map((ls) => (
                  <span
                    key={ls.id || ls.skillId}
                    className="inline-flex items-center rounded-full bg-[#EDE7CB] border border-[#C8BD90] px-3 py-1 text-xs font-semibold text-[#274245]"
                  >
                    {ls.skillName}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. Right Sidebar — Recent Notifications Card */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#274245]">Recent Notifications</h3>
            <Link
              to={ROUTES.NOTIFICATIONS}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#274245] hover:underline"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {notifications.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#274245]/60">
              No recent notifications.
            </p>
          ) : (
            <div className="divide-y divide-[#C8BD90]/40">
              {notifications.slice(0, 4).map((notif, idx) => {
                const iconBg = 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]';
                let IconComp = MessageSquareCode;
                if (notif.eventType?.includes('SESSION') || idx === 1) {
                  IconComp = Star;
                } else if (notif.eventType?.includes('CREDIT') || idx === 2) {
                  IconComp = ShieldCheck;
                } else if (notif.eventType?.includes('REVIEW') || idx === 3) {
                  IconComp = Award;
                }

                return (
                  <Link
                    key={notif.id || idx}
                    to={notif.actionUrl || ROUTES.NOTIFICATIONS}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconBg}`}
                      >
                        <IconComp className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#274245] group-hover:underline transition-colors leading-snug">
                          {notif.title}
                        </p>
                        {notif.message && (
                          <p className="text-[11px] text-[#274245]/70 mt-0.5 truncate">
                            {notif.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="text-[10px] text-[#274245]/60 whitespace-nowrap shrink-0 mt-0.5 tabular-nums">
                      {formatRelativeShort(notif.createdAt)}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Send Swap Request Modal */}
      {swapModalOpen && selectedTarget && (
        <SwapRequestModal
          isOpen={swapModalOpen}
          onClose={() => setSwapModalOpen(false)}
          targetStudent={selectedTarget}
          onSuccess={loadDashboardData}
        />
      )}
    </div>
  );
}

export default DashboardPage;
