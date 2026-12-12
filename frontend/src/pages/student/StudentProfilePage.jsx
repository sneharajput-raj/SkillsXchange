import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as profileApi from '../../api/profileApi';
import * as reviewApi from '../../api/reviewApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getInitials, formatDate } from '../../utils/formatters';
import {
  PROFICIENCY_LABELS,
  PRIORITY_LABELS,
  ROUTES,
} from '../../utils/constants';
import RatingStars from '../../components/common/RatingStars';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import SwapRequestModal from '../../components/domain/SwapRequestModal';

export function StudentProfilePage() {
  const { userId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Swap modal
  const [swapModalOpen, setSwapModalOpen] = useState(false);

  const isOwnProfile = Number(userId) === user?.userId;

  useEffect(() => {
    loadProfileAndReviews();
  }, [userId]);

  async function loadProfileAndReviews() {
    setLoading(true);
    try {
      const [profRes, revRes] = await Promise.allSettled([
        profileApi.getStudentProfile(userId),
        reviewApi.getUserReviews(userId),
      ]);

      if (profRes.status === 'fulfilled') setProfile(profRes.value?.data);
      if (revRes.status === 'fulfilled') setReviews(revRes.value?.data?.content || []);
    } catch {
      toast.error('Failed to load peer profile');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading peer profile..." className="min-h-[50vh]" />;
  }

  if (!profile) {
    return (
      <div className="py-12 text-center text-[#274245]/70">
        <p className="text-base font-bold text-[#274245]">Member Profile Not Found</p>
        <button onClick={() => navigate(ROUTES.DISCOVER)} className="btn btn-secondary btn-sm mt-4">
          Back to Directory
        </button>
      </div>
    );
  }

  const roleSubtitle = [
    profile.occupation || profile.department?.name,
    profile.organization,
    [profile.city, profile.country].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Profile Header Card */}
      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="h-20 w-20 rounded-2xl object-cover ring-4 ring-[#C8BD90] shadow-md"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#274245] text-2xl font-bold text-[#DFD6AE] shadow-md">
                {getInitials(profile.fullName)}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[#274245]">{profile.fullName}</h1>
                {isOwnProfile && (
                  <span className="inline-flex items-center rounded-full bg-[#274245] px-2 py-0.5 text-[10px] font-bold text-[#DFD6AE]">
                    You
                  </span>
                )}
              </div>
              {profile.headline && (
                <p className="text-sm font-medium text-[#274245] mt-0.5">{profile.headline}</p>
              )}
              <p className="text-xs text-[#274245]/70 mt-0.5">
                {roleSubtitle || 'SkillsXchange Community Member'}
                {profile.languagesSpoken ? ` • Speaks ${profile.languagesSpoken}` : ''}
              </p>

              {/* Rating */}
              <div className="mt-2 flex items-center gap-2 text-xs">
                <RatingStars rating={profile.averageRating ?? 5.0} size="sm" />
                <span className="font-bold text-[#274245]">
                  {profile.averageRating ? Number(profile.averageRating).toFixed(1) : '5.0'}
                </span>
                <span className="text-[#274245]/60">
                  ({profile.totalReviewsCount ?? 0} reviews &bull; {profile.totalSessionsCompleted ?? 0} sessions completed)
                </span>
              </div>
            </div>
          </div>

          {/* Action CTA */}
          {!isOwnProfile && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setSwapModalOpen(true)}
                className="btn btn-primary btn-sm flex-1 sm:flex-none shadow-sm"
              >
                <span>Send Swap Request</span>
              </button>
            </div>
          )}
        </div>

        {/* Bio */}
        {profile.bio && (
          <div className="mt-6 pt-5 border-t border-[#C8BD90]/50">
            <h4 className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">About</h4>
            <p className="mt-1.5 text-sm text-[#274245]/85 leading-relaxed">{profile.bio}</p>
          </div>
        )}

        {/* Portfolio Link */}
        {profile.portfolioUrl && (
          <div className="mt-3 text-xs text-[#274245]">
            <a href={profile.portfolioUrl} target="_blank" rel="noreferrer" className="underline font-medium hover:text-[#1C3234]">
              {profile.portfolioUrl}
            </a>
          </div>
        )}
      </div>

      {/* Skills Grid: Taught vs Learning */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Skills Taught */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#274245]">Skills They Teach</h3>
          </div>

          {profile.teachSkills?.length === 0 ? (
            <p className="text-xs text-[#274245]/60 italic">No taught skills listed yet.</p>
          ) : (
            <div className="space-y-3">
              {profile.teachSkills.map((ts) => (
                <div key={ts.id} className="rounded-xl border border-[#C8BD90]/50 bg-[#EDE7CB]/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#274245] text-sm">{ts.skillName}</span>
                    <span className="inline-flex items-center rounded-full bg-[#274245] px-2.5 py-0.5 text-[10px] font-bold text-[#DFD6AE]">
                      {PROFICIENCY_LABELS[ts.proficiencyLevel] || ts.proficiencyLevel}
                    </span>
                  </div>
                  {ts.experienceMonths > 0 && (
                    <p className="mt-1 text-xs text-[#274245]/70">
                      {ts.experienceMonths} months experience
                    </p>
                  )}
                  {ts.proofDescription && (
                    <p className="mt-1.5 text-xs text-[#274245]/85 italic bg-[#F7F4E1] p-2 rounded-lg border border-[#C8BD90]/50">
                      &ldquo;{ts.proofDescription}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Skills Wants to Learn */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#274245]">Skills They Want to Learn</h3>
          </div>

          {profile.learnSkills?.length === 0 ? (
            <p className="text-xs text-[#274245]/60 italic">No learning goals listed yet.</p>
          ) : (
            <div className="space-y-3">
              {profile.learnSkills.map((ls) => (
                <div key={ls.id} className="rounded-xl border border-[#C8BD90]/50 bg-[#EDE7CB]/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#274245] text-sm">{ls.skillName}</span>
                    <span className="inline-flex items-center rounded-full bg-[#EDE7CB] border border-[#C8BD90] px-2.5 py-0.5 text-[10px] font-bold text-[#274245]">
                      {PRIORITY_LABELS[ls.priority] || ls.priority} Priority
                    </span>
                  </div>
                  {ls.learningGoalNotes && (
                    <p className="mt-1.5 text-xs text-[#274245]/85 italic bg-[#F7F4E1] p-2 rounded-lg border border-[#C8BD90]/50">
                      &ldquo;{ls.learningGoalNotes}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Peer Reviews */}
      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-[#274245]">Peer Reviews ({reviews.length})</h3>
          </div>
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-[#274245]/60 italic">No reviews received yet.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="border-b border-[#C8BD90]/40 pb-4 last:border-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#274245]">{rev.reviewerName}</span>
                    <RatingStars rating={rev.rating} size="xs" />
                  </div>
                  <span className="text-[11px] text-[#274245]/60">{formatDate(rev.createdAt)}</span>
                </div>
                {rev.feedback && (
                  <p className="mt-1.5 text-xs text-[#274245]/80 leading-relaxed">{rev.feedback}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Swap Modal */}
      {swapModalOpen && (
        <SwapRequestModal
          isOpen={swapModalOpen}
          onClose={() => setSwapModalOpen(false)}
          targetStudent={{
            userId: Number(userId),
            fullName: profile.fullName,
          }}
          onSuccess={() => toast.success('Swap request submitted!')}
        />
      )}
    </div>
  );
}

export default StudentProfilePage;
