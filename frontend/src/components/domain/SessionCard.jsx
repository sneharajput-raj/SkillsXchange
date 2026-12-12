import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as sessionApi from '../../api/sessionApi';
import { formatDate, formatTime, getInitials } from '../../utils/formatters';
import {
  SESSION_STATUS,
  SESSION_STATUS_LABELS,
  LEARNING_MODE_LABELS,
} from '../../utils/constants';
import ReviewModal from './ReviewModal';
import {
  Calendar,
  Clock,
  MapPin,
  Link as LinkIcon,
  CheckCircle2,
  Star,
} from 'lucide-react';

export function SessionCard({ session, onRefresh, onCancel }) {
  const { user } = useAuth();
  const toast = useToast();
  const [completing, setCompleting] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const isLearner = user?.userId === session.learnerId;
  const isTeacher = user?.userId === session.teacherId;

  const isScheduled = session.status === SESSION_STATUS.SCHEDULED;
  const isCompleted = session.status === SESSION_STATUS.COMPLETED;
  const isCancelled = session.status === SESSION_STATUS.CANCELLED;

  const statusBadges = {
    [SESSION_STATUS.SCHEDULED]: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    [SESSION_STATUS.COMPLETED]: 'bg-[#274245] text-[#DFD6AE]',
    [SESSION_STATUS.CANCELLED]: 'bg-[#EDE7CB]/60 text-[#274245]/70 border border-[#C8BD90]/50',
  };

  const hasReviewed = isLearner
    ? session.reviewSubmittedByLearner
    : session.reviewSubmittedByTeacher;

  async function handleCompleteSession() {
    setCompleting(true);
    try {
      await sessionApi.completeSession(session.id);
      toast.success('Session marked as completed!');
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(err.message || 'Failed to mark session as completed');
    } finally {
      setCompleting(false);
    }
  }

  return (
    <div className="card bg-[#F7F4E1] border border-[#C8BD90] p-5 hover:shadow-md transition-shadow">
      {/* Top Header: Skill Name & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8BD90]/50 pb-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#274245]/80">
            {LEARNING_MODE_LABELS[session.mode] || session.mode}
          </span>
          <h4 className="text-base font-bold text-[#274245]">{session.skillName}</h4>
        </div>
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold ${statusBadges[session.status] || 'bg-[#EDE7CB] text-[#274245]'}`}>
          {SESSION_STATUS_LABELS[session.status] || session.status}
        </span>
      </div>

      {/* Participants */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#EDE7CB]/60 rounded-xl p-3 border border-[#C8BD90]/50">
        <div className="flex items-center gap-2.5">
          {session.teacherAvatarUrl ? (
            <img
              src={session.teacherAvatarUrl}
              alt={session.teacherName}
              className="h-8 w-8 rounded-full object-cover ring-1 ring-[#C8BD90]"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#274245] text-[10px] font-bold text-[#DFD6AE]">
              {getInitials(session.teacherName)}
            </div>
          )}
          <div>
            <span className="text-[10px] uppercase font-bold text-[#274245]/60 block">Teacher</span>
            <span className="font-semibold text-[#274245]">
              {session.teacherName} {isTeacher && '(You)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {session.learnerAvatarUrl ? (
            <img
              src={session.learnerAvatarUrl}
              alt={session.learnerName}
              className="h-8 w-8 rounded-full object-cover ring-1 ring-[#C8BD90]"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#274245] text-[10px] font-bold text-[#DFD6AE]">
              {getInitials(session.learnerName)}
            </div>
          )}
          <div>
            <span className="text-[10px] uppercase font-bold text-[#274245]/60 block">Learner</span>
            <span className="font-semibold text-[#274245]">
              {session.learnerName} {isLearner && '(You)'}
            </span>
          </div>
        </div>
      </div>

      {/* Date, Time & Location Details */}
      <div className="mt-4 space-y-1.5 text-xs text-[#274245]/80">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#274245]/60 shrink-0" />
          <span>{formatDate(session.scheduledDate)}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#274245]/60 shrink-0" />
          <span>
            {formatTime(session.startTime)} &ndash; {formatTime(session.endTime)} ({session.durationMinutes || 60} mins)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {session.venueOrLink?.startsWith('http') ? (
            <>
              <LinkIcon className="h-4 w-4 text-[#274245]/70 shrink-0" />
              <a
                href={session.venueOrLink}
                target="_blank"
                rel="noreferrer"
                className="text-[#274245] underline font-medium truncate hover:text-[#1C3234]"
              >
                {session.venueOrLink}
              </a>
            </>
          ) : (
            <>
              <MapPin className="h-4 w-4 text-[#274245]/60 shrink-0" />
              <span className="truncate">{session.venueOrLink || 'To be coordinated'}</span>
            </>
          )}
        </div>
      </div>

      {/* Cancellation reason if cancelled */}
      {isCancelled && session.cancellationReason && (
        <p className="mt-3 text-xs text-[#274245] italic bg-[#EDE7CB] p-2 rounded-lg border border-[#C8BD90]">
          Cancellation Reason: {session.cancellationReason}
        </p>
      )}

      {/* Action Footer */}
      <div className="mt-5 pt-3 border-t border-[#C8BD90]/50 flex flex-wrap items-center justify-between gap-2">
        <div>
          {isScheduled && onCancel && (
            <button
              type="button"
              onClick={() => onCancel(session)}
              className="text-xs font-semibold text-[#274245]/80 hover:text-[#274245] hover:underline"
            >
              Cancel Session
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isScheduled && (
            <button
              type="button"
              onClick={handleCompleteSession}
              disabled={completing}
              className="btn btn-primary btn-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{completing ? 'Completing...' : 'Mark as Completed'}</span>
            </button>
          )}

          {isCompleted && !hasReviewed && (
            <button
              type="button"
              onClick={() => setReviewModalOpen(true)}
              className="btn btn-secondary btn-sm"
            >
              <Star className="h-3.5 w-3.5 text-[#274245] fill-[#274245]" />
              <span>Leave Review</span>
            </button>
          )}

          {isCompleted && hasReviewed && (
            <span className="text-xs font-medium text-[#274245] flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Reviewed
            </span>
          )}
        </div>
      </div>

      {reviewModalOpen && (
        <ReviewModal
          isOpen={reviewModalOpen}
          onClose={() => setReviewModalOpen(false)}
          session={session}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
}

export default SessionCard;
