import React, { useState, useEffect } from 'react';
import * as sessionApi from '../../api/sessionApi';
import { useToast } from '../../context/ToastContext';
import SessionCard from '../../components/domain/SessionCard';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { SESSION_STATUS } from '../../utils/constants';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

export function SessionsPage() {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('SCHEDULED');
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cancel Session Modal
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [sessionToCancel, setSessionToCancel] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  async function loadSessions() {
    setLoading(true);
    try {
      const res = await sessionApi.getMySessions();
      setSessions(res?.data?.content || []);
    } catch {
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }

  function handleCancelSession(session) {
    setSessionToCancel(session);
    setCancelReason('');
    setCancelModalOpen(true);
  }

  async function confirmCancelSession(e) {
    e.preventDefault();
    if (!sessionToCancel) return;
    setCancelling(true);
    try {
      await sessionApi.cancelSession(sessionToCancel.id, cancelReason.trim() || 'Cancelled by participant');
      toast.info('Session cancelled.');
      setCancelModalOpen(false);
      setSessionToCancel(null);
      loadSessions();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel session');
    } finally {
      setCancelling(false);
    }
  }

  const filteredSessions = sessions.filter((s) => {
    if (activeTab === 'SCHEDULED') return s.status === SESSION_STATUS.SCHEDULED;
    if (activeTab === 'COMPLETED') return s.status === SESSION_STATUS.COMPLETED;
    return s.status === SESSION_STATUS.CANCELLED || s.status === SESSION_STATUS.DISPUTED;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">Learning Sessions</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          View your scheduled meetings, mark sessions as completed, and leave peer feedback.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#C8BD90]">
        <button
          type="button"
          onClick={() => setActiveTab('SCHEDULED')}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'SCHEDULED'
              ? 'border-[#274245] text-[#274245]'
              : 'border-transparent text-[#274245]/70 hover:text-[#274245]'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Scheduled ({sessions.filter((s) => s.status === 'SCHEDULED').length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('COMPLETED')}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'COMPLETED'
              ? 'border-[#274245] text-[#274245]'
              : 'border-transparent text-[#274245]/70 hover:text-[#274245]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Completed ({sessions.filter((s) => s.status === 'COMPLETED').length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('CANCELLED')}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'CANCELLED'
              ? 'border-[#274245] text-[#274245]'
              : 'border-transparent text-[#274245]/70 hover:text-[#274245]'
          }`}
        >
          <XCircle className="h-4 w-4" />
          <span>Cancelled ({sessions.filter((s) => s.status === 'CANCELLED' || s.status === 'DISPUTED').length})</span>
        </button>
      </div>

      {/* Session Cards Grid */}
      {loading ? (
        <LoadingSpinner size="lg" message="Loading sessions..." className="min-h-[40vh]" />
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          title={
            activeTab === 'SCHEDULED'
              ? 'No upcoming sessions scheduled'
              : activeTab === 'COMPLETED'
              ? 'No completed sessions yet'
              : 'No cancelled sessions'
          }
          description={
            activeTab === 'SCHEDULED'
              ? 'Accept a swap request in your Swap Requests tab and click "Schedule Session" to book a meeting!'
              : 'Finished learning sessions will appear here.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredSessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              onRefresh={loadSessions}
              onCancel={handleCancelSession}
            />
          ))}
        </div>
      )}

      {/* Cancel Session Modal */}
      {cancelModalOpen && sessionToCancel && (
        <Modal
          isOpen={cancelModalOpen}
          onClose={() => setCancelModalOpen(false)}
          title={`Cancel Session: ${sessionToCancel.skillName || 'Session'}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={confirmCancelSession} className="space-y-4">
            <div>
              <label className="label text-[#274245]">Cancellation Reason</label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                placeholder="Let your partner know why you need to cancel or reschedule..."
                className="input"
                required
              />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="btn btn-secondary btn-sm"
                disabled={cancelling}
              >
                Keep Session
              </button>
              <button
                type="submit"
                className="btn btn-danger btn-sm"
                disabled={cancelling}
              >
                <span>{cancelling ? 'Cancelling...' : 'Confirm Cancellation'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default SessionsPage;
