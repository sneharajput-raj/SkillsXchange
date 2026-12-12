import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { useToast } from '../../context/ToastContext';
import * as swapApi from '../../api/swapApi';
import * as profileApi from '../../api/profileApi';
import { LEARNING_MODE, LEARNING_MODE_LABELS } from '../../utils/constants';
import { ArrowLeftRight } from 'lucide-react';

export function SwapRequestModal({ isOpen, onClose, targetStudent, onSuccess }) {
  const toast = useToast();

  const [myTeachSkills, setMyTeachSkills] = useState([]);
  const [targetTeachSkills, setTargetTeachSkills] = useState([]);
  const [requestedSkillId, setRequestedSkillId] = useState('');
  const [offeredSkillId, setOfferedSkillId] = useState('');
  const [proposedMode, setProposedMode] = useState(LEARNING_MODE.ONLINE);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingSkills, setLoadingSkills] = useState(false);

  useEffect(() => {
    if (isOpen && targetStudent) {
      loadSkills();
    }
  }, [isOpen, targetStudent]);

  async function loadSkills() {
    setLoadingSkills(true);
    try {
      const myRes = await profileApi.getMyProfile();
      const myTeaches = myRes?.data?.teachSkills || [];
      setMyTeachSkills(myTeaches);
      if (myTeaches.length > 0) {
        setOfferedSkillId(String(myTeaches[0].skillId || myTeaches[0].id));
      }

      const targetUserId = targetStudent.userId || targetStudent.id;
      const targetRes = await profileApi.getStudentProfile(targetUserId);
      const theirTeaches = targetRes?.data?.teachSkills || [];
      setTargetTeachSkills(theirTeaches);

      if (theirTeaches.length > 0) {
        setRequestedSkillId(String(theirTeaches[0].skillId || theirTeaches[0].id));
      }
    } catch {
      toast.error('Failed to load skills for swap proposal');
    } finally {
      setLoadingSkills(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!requestedSkillId) {
      toast.error('Please choose a skill you want to learn');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        receiverId: targetStudent.userId || targetStudent.id,
        requestedSkillId: Number(requestedSkillId),
        offeredSkillId: offeredSkillId ? Number(offeredSkillId) : null,
        proposedMode,
        message: message.trim() || 'Hi! Would love to exchange skills and learn together.',
      };

      await swapApi.createSwap(payload);
      toast.success('Skill swap request sent!');
      onClose();
      if (onSuccess) onSuccess();
    } catch (err) {
      toast.error(err.message || 'Failed to send swap request');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Send Swap Request to ${targetStudent?.fullName || targetStudent?.candidateName || 'Peer'}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Requested Skill */}
        <div>
          <label className="label text-[#274245]">
            Skill you want to learn <span className="text-[#274245]">*</span>
          </label>
          <select
            value={requestedSkillId}
            onChange={(e) => setRequestedSkillId(e.target.value)}
            className="input"
            required
            disabled={loadingSkills}
          >
            {targetTeachSkills.map((ts) => (
              <option key={ts.skillId || ts.id} value={ts.skillId || ts.id}>
                {ts.skillName || ts.name} ({ts.proficiencyLevel || 'Proficient'})
              </option>
            ))}
            {targetTeachSkills.length === 0 && (
              <option value="">No taught skills listed by peer</option>
            )}
          </select>
        </div>

        {/* Offered Skill */}
        <div>
          <label className="label">
            Skill you offer to teach in exchange
          </label>
          <select
            value={offeredSkillId}
            onChange={(e) => setOfferedSkillId(e.target.value)}
            className="input"
            disabled={loadingSkills}
          >
            {myTeachSkills.map((ts) => (
              <option key={ts.skillId || ts.id} value={ts.skillId || ts.id}>
                Teach {ts.skillName || ts.name}
              </option>
            ))}
            <option value="">Open / Flexible Skill Exchange</option>
          </select>
        </div>

        {/* Learning Mode */}
        <div>
          <label className="label">Preferred Session Mode</label>
          <select
            value={proposedMode}
            onChange={(e) => setProposedMode(e.target.value)}
            className="input"
          >
            {Object.entries(LEARNING_MODE).map(([key, value]) => (
              <option key={key} value={value}>
                {LEARNING_MODE_LABELS[key] || value}
              </option>
            ))}
          </select>
        </div>

        {/* Personal Message */}
        <div>
          <label className="label">Message to Peer</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="input"
            placeholder="Introduce yourself and mention what topics or schedule works best for you..."
            maxLength={500}
          />
        </div>

        {/* Actions */}
        <div className="pt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={submitting || loadingSkills}
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span>{submitting ? 'Sending...' : 'Send Swap Request'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default SwapRequestModal;
