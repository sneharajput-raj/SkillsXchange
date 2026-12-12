import React from 'react';
import { Sparkles, ArrowRight } from 'lucide-react';
import RatingStars from '../common/RatingStars';
import { getInitials } from '../../utils/formatters';

export function MatchCard({ match, onProposeSwap, onViewProfile }) {
  const score = match.matchScore ?? 0;

  const candidateName = match.fullName || match.candidateName || 'Student';
  const theyCanTeach =
    match.theyCanTeach ||
    (Array.isArray(match.teachSkills) ? match.teachSkills.join(', ') : match.teachSkills);
  const youCanTeach =
    match.youCanTeach ||
    (Array.isArray(match.wantsToLearn) ? match.wantsToLearn.join(', ') : match.wantsToLearn);
  const explanation =
    match.explanation ||
    match.breakdown?.mutualSkillMatch?.detail ||
    match.breakdown?.proficiencyCompatibility?.detail ||
    (match.directMutualSwap ? 'Direct Mutual Swap: High topic compatibility!' : null);

  return (
    <div className="card bg-[#F7F4E1] border border-[#C8BD90] p-5 hover:shadow-md transition-shadow flex flex-col justify-between">
      <div>
        {/* Header with avatar, name, score */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {match.avatarUrl ? (
              <img
                src={match.avatarUrl}
                alt={candidateName}
                className="h-11 w-11 rounded-full object-cover ring-2 ring-[#C8BD90]"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#274245] text-xs font-bold text-[#DFD6AE] shadow-sm">
                {getInitials(candidateName)}
              </div>
            )}
            <div>
              <h4 className="text-sm font-bold text-[#274245] hover:underline cursor-pointer" onClick={onViewProfile}>
                {candidateName}
              </h4>
              <p className="text-xs text-[#274245]/70">
                {[
                  match.occupation || match.departmentName || 'Member',
                  [match.city, match.country].filter(Boolean).join(', '),
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-[#C8BD90] bg-[#EDE7CB] px-2.5 py-1 text-xs font-bold text-[#274245]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{score}% Match</span>
          </div>
        </div>

        {/* Rating preview */}
        <div className="mt-3 flex items-center gap-1.5 text-xs text-[#274245]/70">
          <RatingStars rating={match.averageRating ?? 5.0} size="xs" />
          <span className="font-semibold text-[#274245]">{match.averageRating ? Number(match.averageRating).toFixed(1) : '5.0'}</span>
          <span>({match.totalReviews ?? match.totalReviewsCount ?? 0} reviews)</span>
        </div>

        {/* Matching Skills */}
        <div className="mt-4 space-y-2 text-xs">
          {theyCanTeach && (
            <div className="rounded-lg bg-[#EDE7CB]/70 p-2.5 border border-[#C8BD90]/60">
              <span className="font-bold text-[#274245] block mb-1">They can teach you:</span>
              <span className="inline-block rounded bg-[#274245] text-[#DFD6AE] px-2 py-0.5 font-medium">
                {theyCanTeach}
              </span>
            </div>
          )}

          {youCanTeach && (
            <div className="rounded-lg bg-[#EDE7CB]/70 p-2.5 border border-[#C8BD90]/60">
              <span className="font-bold text-[#274245] block mb-1">You can teach them:</span>
              <span className="inline-block rounded bg-[#274245] text-[#DFD6AE] px-2 py-0.5 font-medium">
                {youCanTeach}
              </span>
            </div>
          )}
        </div>

        {/* Score explanation factors */}
        {explanation && (
          <p className="mt-3 text-[11px] text-[#274245]/80 italic bg-[#EDE7CB]/40 p-2 rounded-lg border border-[#C8BD90]/40">
            &ldquo;{explanation}&rdquo;
          </p>
        )}
      </div>

      {/* Action CTA */}
      <div className="mt-5 pt-3 border-t border-[#C8BD90]/50 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onViewProfile}
          className="text-xs font-semibold text-[#274245] hover:underline"
        >
          View Profile
        </button>
        <button
          type="button"
          onClick={onProposeSwap}
          className="btn btn-primary btn-sm"
        >
          <span>Propose Swap</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default MatchCard;
