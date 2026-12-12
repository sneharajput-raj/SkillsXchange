import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as swapApi from '../../api/swapApi';
import { useToast } from '../../context/ToastContext';
import { formatDate, getInitials } from '../../utils/formatters';
import {
  SWAP_STATUS,
  SWAP_STATUS_LABELS,
  LEARNING_MODE_LABELS,
  ROUTES,
} from '../../utils/constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ScheduleSessionModal from '../../components/domain/ScheduleSessionModal';
import {
  CheckCircle2,
  Calendar,
  Send,
  Inbox,
} from 'lucide-react';

export function SwapsPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('incoming'); // 'incoming' | 'outgoing'
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);

  // Schedule modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedSwapForSchedule, setSelectedSwapForSchedule] = useState(null);

  // Decline modal
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [swapToDecline, setSwapToDecline] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declining, setDeclining] = useState(false);

  useEffect(() => {
    loadSwaps();
  }, []);

  async function loadSwaps() {
    setLoading(true);
    try {
      const [incRes, outRes] = await Promise.all([
        swapApi.getIncomingSwaps(),
        swapApi.getOutgoingSwaps(),
      ]);
      setIncoming(incRes?.data?.content || []);
      setOutgoing(outRes?.data?.content || []);
    } catch {
      toast.error('Failed to load swap requests');
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept(swapId) {
    try {
      await swapApi.acceptSwap(swapId);
      toast.success('Swap request accepted! You can now schedule a session.');
      loadSwaps();
    } catch (err) {
      toast.error(err.message || 'Failed to accept swap');
    }
  }

  function handleReject(swapId) {
    setSwapToDecline(swapId);
    setDeclineReason('');
    setDeclineModalOpen(true);
  }

  async function confirmRejectSwap(e) {
    e.preventDefault();
    if (!swapToDecline) return;
    setDeclining(true);
    try {
      await swapApi.rejectSwap(swapToDecline, declineReason.trim() || null);
      toast.info('Swap request declined');
      setDeclineModalOpen(false);
      setSwapToDecline(null);
      loadSwaps();
    } catch (err) {
      toast.error(err.message || 'Failed to decline swap');
    } finally {
      setDeclining(false);
    }
  }

  async function handleCancel(swapId) {
    try {
      await swapApi.cancelSwap(swapId);
      toast.info('Swap request cancelled');
      loadSwaps();
    } catch (err) {
      toast.error(err.message || 'Failed to cancel swap');
    }
  }

  async function handleMarkSwapCompleted(swapId) {
    try {
      await swapApi.completeSwap(swapId);
      toast.success('Skill swap marked as completed!');
      loadSwaps();
    } catch (err) {
      toast.error(err.message || 'Failed to mark swap as completed');
    }
  }

  const statusBadges = {
    [SWAP_STATUS.PENDING]: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    [SWAP_STATUS.ACCEPTED]: 'bg-[#274245] text-[#DFD6AE]',
    [SWAP_STATUS.COMPLETED]: 'bg-[#274245] text-[#DFD6AE]',
    [SWAP_STATUS.REJECTED]: 'bg-[#EDE7CB]/50 text-[#274245]/60 border border-[#C8BD90]/50',
    [SWAP_STATUS.CANCELLED]: 'bg-[#EDE7CB]/50 text-[#274245]/60 border border-[#C8BD90]/50',
  };

  const currentList = activeTab === 'incoming' ? incoming : outgoing;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">Skill Swap Requests</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          Review incoming requests, track sent proposals, schedule sessions, and mark exchanges as completed.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#C8BD90]">
        <button
          type="button"
          onClick={() => setActiveTab('incoming')}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'incoming'
              ? 'border-[#274245] text-[#274245]'
              : 'border-transparent text-[#274245]/70 hover:text-[#274245]'
          }`}
        >
          <Inbox className="h-4 w-4" />
          <span>Received Requests ({incoming.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('outgoing')}
          className={`flex items-center gap-2 border-b-2 py-3 px-4 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'outgoing'
              ? 'border-[#274245] text-[#274245]'
              : 'border-transparent text-[#274245]/70 hover:text-[#274245]'
          }`}
        >
          <Send className="h-4 w-4" />
          <span>Sent Requests ({outgoing.length})</span>
        </button>
      </div>

      {/* List */}
      {loading ? (
        <LoadingSpinner size="lg" message="Loading swap requests..." className="min-h-[40vh]" />
      ) : currentList.length === 0 ? (
        <EmptyState
          title={activeTab === 'incoming' ? 'No received swap requests' : 'No sent swap requests'}
          description={
            activeTab === 'incoming'
              ? 'When peers send you a skill swap request, it will appear here.'
              : 'Browse peers in the Discover directory to send your first skill swap request!'
          }
          action={
            activeTab === 'outgoing' && (
              <button
                type="button"
                onClick={() => navigate(ROUTES.DISCOVER)}
                className="btn btn-primary btn-sm"
              >
                Discover Peers
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {currentList.map((swap) => {
            const isPending = swap.status === SWAP_STATUS.PENDING;
            const isAccepted = swap.status === SWAP_STATUS.ACCEPTED;
            const isCompleted = swap.status === SWAP_STATUS.COMPLETED || swap.sessionStatus === 'COMPLETED';
            const hasSession = Boolean(swap.sessionId);

            const partnerName = activeTab === 'incoming' ? swap.senderName : swap.receiverName;
            const partnerAvatar = activeTab === 'incoming' ? swap.senderAvatarUrl : swap.receiverAvatarUrl;
            const partnerId = activeTab === 'incoming' ? swap.senderId : swap.receiverId;

            const effectiveStatus = isCompleted ? SWAP_STATUS.COMPLETED : swap.status;

            return (
              <div key={swap.id} className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  {/* Left: Partner & Skill Details */}
                  <div className="flex items-start gap-3.5">
                    {partnerAvatar ? (
                      <img
                        src={partnerAvatar}
                        alt={partnerName}
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-[#C8BD90]"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#274245] text-xs font-bold text-[#DFD6AE]">
                        {getInitials(partnerName)}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/students/${partnerId}`)}
                          className="font-bold text-[#274245] hover:underline text-sm text-left cursor-pointer"
                        >
                          {partnerName}
                        </button>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ${statusBadges[effectiveStatus] || 'bg-[#EDE7CB] text-[#274245]'} text-[10px]`}>
                          {SWAP_STATUS_LABELS[effectiveStatus] || effectiveStatus}
                        </span>
                      </div>

                      <div className="mt-1 text-xs text-[#274245]/80">
                        {activeTab === 'incoming' ? (
                          <p>
                            Wants to learn <strong>{swap.requestedSkillName}</strong> from you
                          </p>
                        ) : (
                          <p>
                            You requested to learn <strong>{swap.requestedSkillName}</strong>
                          </p>
                        )}

                        {swap.offeredSkillName ? (
                          <p className="text-[#274245] font-semibold mt-0.5">
                            Offered in return: <strong>{swap.offeredSkillName}</strong>
                          </p>
                        ) : (
                          <p className="text-[#274245]/60 font-medium mt-0.5">
                            Flexible skill exchange
                          </p>
                        )}
                      </div>

                      <p className="text-[11px] text-[#274245]/60 mt-1">
                        Mode: {LEARNING_MODE_LABELS[swap.proposedMode] || swap.proposedMode} &bull; Requested on {formatDate(swap.createdAt)}
                      </p>

                      {swap.message && (
                        <p className="mt-2.5 text-xs text-[#274245]/85 italic bg-[#EDE7CB]/60 p-2.5 rounded-xl border border-[#C8BD90]/50 max-w-xl">
                          &ldquo;{swap.message}&rdquo;
                        </p>
                      )}

                      {swap.rejectionReason && (
                        <p className="mt-2 text-xs text-[#274245] italic">
                          Reason: {swap.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-wrap items-center gap-2 sm:self-center">
                    {/* Incoming Pending Actions */}
                    {activeTab === 'incoming' && isPending && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReject(swap.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAccept(swap.id)}
                          className="btn btn-primary btn-sm"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Accept</span>
                        </button>
                      </>
                    )}

                    {/* Outgoing Pending Actions */}
                    {activeTab === 'outgoing' && isPending && (
                      <button
                        type="button"
                        onClick={() => handleCancel(swap.id)}
                        className="btn btn-secondary btn-sm text-[#274245]/80 hover:text-[#274245]"
                      >
                        Cancel Request
                      </button>
                    )}

                    {/* Accepted Actions -> Schedule Session or View Scheduled Session + Mark Completed */}
                    {isAccepted && !isCompleted && (
                      <>
                        {!hasSession ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSwapForSchedule(swap);
                              setScheduleModalOpen(true);
                            }}
                            className="btn btn-primary btn-sm shadow-sm"
                          >
                            <Calendar className="h-4 w-4" />
                            <span>Schedule Session</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(ROUTES.SESSIONS)}
                            className="btn btn-secondary btn-sm"
                          >
                            <Calendar className="h-4 w-4 text-[#274245]" />
                            <span>View Session</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleMarkSwapCompleted(swap.id)}
                          className="btn btn-secondary btn-sm"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#274245]" />
                          <span>Mark Completed</span>
                        </button>
                      </>
                    )}

                    {isCompleted && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#DFD6AE] px-2.5 py-1 rounded-lg bg-[#274245]">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Exchange Completed</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Schedule Session Modal */}
      {scheduleModalOpen && selectedSwapForSchedule && (
        <ScheduleSessionModal
          isOpen={scheduleModalOpen}
          onClose={() => setScheduleModalOpen(false)}
          swap={selectedSwapForSchedule}
          onSuccess={() => {
            loadSwaps();
            navigate(ROUTES.SESSIONS);
          }}
        />
      )}

      {/* Reject Swap Modal */}
      {declineModalOpen && (
        <Modal
          isOpen={declineModalOpen}
          onClose={() => setDeclineModalOpen(false)}
          title="Reject Swap Request"
          maxWidth="max-w-md"
        >
          <form onSubmit={confirmRejectSwap} className="space-y-4">
            <div>
              <label className="label text-[#274245]">Reason for declining (optional)</label>
              <textarea
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                rows={3}
                placeholder="Let your peer know if your schedule is full or if you prefer a different topic..."
                className="input"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeclineModalOpen(false)}
                className="btn btn-secondary btn-sm"
                disabled={declining}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-danger btn-sm"
                disabled={declining}
              >
                <span>{declining ? 'Rejecting...' : 'Confirm Reject'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default SwapsPage;
