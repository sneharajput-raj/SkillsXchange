import React, { useState, useEffect } from 'react';
import * as profileApi from '../../api/profileApi';
import * as skillApi from '../../api/skillApi';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  PROFICIENCY_LEVEL,
  PROFICIENCY_LABELS,
  PRIORITY,
  PRIORITY_LABELS,
} from '../../utils/constants';
import { Plus, Trash2, Pencil } from 'lucide-react';

/**
 * MySkillsPage: Allows a user to Add, Edit, and Remove:
 * - Skills they can teach (proficiency level, months experience, notes)
 * - Skills they want to learn (target proficiency, priority, learning goal notes)
 */
export function MySkillsPage() {
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [masterSkills, setMasterSkills] = useState([]);

  // Add / Edit Teach Skill Modal State
  const [teachModalOpen, setTeachModalOpen] = useState(false);
  const [editingTeachSkill, setEditingTeachSkill] = useState(null);
  const [teachSkillId, setTeachSkillId] = useState('');
  const [proficiencyLevel, setProficiencyLevel] = useState(PROFICIENCY_LEVEL.INTERMEDIATE);
  const [experienceMonths, setExperienceMonths] = useState(6);
  const [proofDescription, setProofDescription] = useState('');
  const [submittingTeach, setSubmittingTeach] = useState(false);

  // Add / Edit Learn Skill Modal State
  const [learnModalOpen, setLearnModalOpen] = useState(false);
  const [editingLearnSkill, setEditingLearnSkill] = useState(null);
  const [learnSkillId, setLearnSkillId] = useState('');
  const [targetProficiencyLevel, setTargetProficiencyLevel] = useState(PROFICIENCY_LEVEL.ADVANCED);
  const [priority, setPriority] = useState(PRIORITY.HIGH);
  const [learningGoalNotes, setLearningGoalNotes] = useState('');
  const [submittingLearn, setSubmittingLearn] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [profRes, skillsRes] = await Promise.all([
        profileApi.getMyProfile(),
        skillApi.getSkills(),
      ]);
      setProfile(profRes?.data);
      const allSkills = skillsRes?.data || [];
      setMasterSkills(allSkills);
      if (allSkills.length > 0 && !teachSkillId) {
        setTeachSkillId(allSkills[0].id);
        setLearnSkillId(allSkills[0].id);
      }
    } catch {
      toast.error('Failed to load skills inventory');
    } finally {
      setLoading(false);
    }
  }

  function openAddTeachModal() {
    setEditingTeachSkill(null);
    if (masterSkills.length > 0) setTeachSkillId(masterSkills[0].id);
    setProficiencyLevel(PROFICIENCY_LEVEL.INTERMEDIATE);
    setExperienceMonths(6);
    setProofDescription('');
    setTeachModalOpen(true);
  }

  function openEditTeachModal(ts) {
    setEditingTeachSkill(ts);
    setTeachSkillId(ts.skillId || ts.id);
    setProficiencyLevel(ts.proficiencyLevel || PROFICIENCY_LEVEL.INTERMEDIATE);
    setExperienceMonths(ts.experienceMonths ?? 6);
    setProofDescription(ts.proofDescription || '');
    setTeachModalOpen(true);
  }

  // Save (Add or Edit) Teach Skill
  async function handleSaveTeach(e) {
    e.preventDefault();
    if (!teachSkillId) return;

    setSubmittingTeach(true);
    try {
      const payload = {
        skillId: Number(teachSkillId),
        proficiencyLevel,
        experienceMonths: Number(experienceMonths),
        proofDescription: proofDescription.trim(),
      };

      if (editingTeachSkill) {
        await profileApi.updateTeachSkill(editingTeachSkill.skillId || editingTeachSkill.id, payload);
        toast.success('Teaching skill updated!');
      } else {
        await profileApi.addTeachSkill(payload);
        toast.success('Skill added to your teaching repertoire!');
      }
      setTeachModalOpen(false);
      setEditingTeachSkill(null);
      setProofDescription('');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save taught skill');
    } finally {
      setSubmittingTeach(false);
    }
  }

  // Delete Teach Skill
  async function handleDeleteTeach(skillId) {
    try {
      await profileApi.deleteTeachSkill(skillId);
      toast.info('Teaching skill removed');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove skill');
    }
  }

  function openAddLearnModal() {
    setEditingLearnSkill(null);
    if (masterSkills.length > 0) setLearnSkillId(masterSkills[0].id);
    setTargetProficiencyLevel(PROFICIENCY_LEVEL.ADVANCED);
    setPriority(PRIORITY.HIGH);
    setLearningGoalNotes('');
    setLearnModalOpen(true);
  }

  function openEditLearnModal(ls) {
    setEditingLearnSkill(ls);
    setLearnSkillId(ls.skillId || ls.id);
    setTargetProficiencyLevel(ls.targetProficiencyLevel || PROFICIENCY_LEVEL.ADVANCED);
    setPriority(ls.priority || PRIORITY.HIGH);
    setLearningGoalNotes(ls.learningGoalNotes || '');
    setLearnModalOpen(true);
  }

  // Save (Add or Edit) Learn Skill
  async function handleSaveLearn(e) {
    e.preventDefault();
    if (!learnSkillId) return;

    setSubmittingLearn(true);
    try {
      const payload = {
        skillId: Number(learnSkillId),
        targetProficiencyLevel,
        priority,
        learningGoalNotes: learningGoalNotes.trim(),
      };

      if (editingLearnSkill) {
        await profileApi.updateLearnSkill(editingLearnSkill.skillId || editingLearnSkill.id, payload);
        toast.success('Learning goal updated!');
      } else {
        await profileApi.addLearnSkill(payload);
        toast.success('Skill added to your learning goals!');
      }
      setLearnModalOpen(false);
      setEditingLearnSkill(null);
      setLearningGoalNotes('');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save learning goal');
    } finally {
      setSubmittingLearn(false);
    }
  }

  // Delete Learn Skill
  async function handleDeleteLearn(skillId) {
    try {
      await profileApi.deleteLearnSkill(skillId);
      toast.info('Learning goal removed');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to remove learning goal');
    }
  }

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading skills inventory..." className="min-h-[50vh]" />;
  }

  const teachCount = profile?.teachSkills?.length || 0;
  const learnCount = profile?.learnSkills?.length || 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">My Skills Inventory</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          Add, edit, or remove skills you can teach and skills you want to learn from peers.
        </p>
      </div>

      {/* Grid: Teach vs Learn */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Teach Column */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#C8BD90]/50 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#274245]">Skills I Can Teach</h3>
                <p className="text-[11px] text-[#274245]/60">{teachCount}/10 max skills</p>
              </div>

              <button
                type="button"
                onClick={openAddTeachModal}
                disabled={teachCount >= 10}
                className="btn btn-primary btn-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add Skill</span>
              </button>
            </div>

            {teachCount === 0 ? (
              <div className="py-8 text-center text-xs text-[#274245]/60">
                You haven&apos;t added any skills to teach yet. Click &ldquo;Add Skill&rdquo; to get started!
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {profile.teachSkills.map((ts) => (
                  <div
                    key={ts.id || ts.skillId}
                    className="rounded-xl border border-[#C8BD90]/50 bg-[#EDE7CB]/60 p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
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

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditTeachModal(ts)}
                        className="rounded-lg p-1.5 text-[#274245]/70 hover:bg-[#EDE7CB] hover:text-[#274245] transition-colors cursor-pointer"
                        title="Edit taught skill"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeach(ts.skillId || ts.id)}
                        className="rounded-lg p-1.5 text-[#274245]/70 hover:bg-[#EDE7CB] hover:text-[#274245] transition-colors cursor-pointer"
                        title="Remove taught skill"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Learn Column */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
            <div className="flex items-center justify-between border-b border-[#C8BD90]/50 pb-4">
              <div>
                <h3 className="text-base font-bold text-[#274245]">Skills I Want to Learn</h3>
                <p className="text-[11px] text-[#274245]/60">{learnCount}/10 max goals</p>
              </div>

              <button
                type="button"
                onClick={openAddLearnModal}
                disabled={learnCount >= 10}
                className="btn btn-secondary btn-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add Goal</span>
              </button>
            </div>

            {learnCount === 0 ? (
              <div className="py-8 text-center text-xs text-[#274245]/60">
                You haven&apos;t set any learning goals. Click &ldquo;Add Goal&rdquo; to add what you want to learn!
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {profile.learnSkills.map((ls) => (
                  <div
                    key={ls.id || ls.skillId}
                    className="rounded-xl border border-[#C8BD90]/50 bg-[#EDE7CB]/60 p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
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

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditLearnModal(ls)}
                        className="rounded-lg p-1.5 text-[#274245]/70 hover:bg-[#EDE7CB] hover:text-[#274245] transition-colors cursor-pointer"
                        title="Edit learning goal"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLearn(ls.skillId || ls.id)}
                        className="rounded-lg p-1.5 text-[#274245]/70 hover:bg-[#EDE7CB] hover:text-[#274245] transition-colors cursor-pointer"
                        title="Remove learning goal"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Add / Edit Teach Skill */}
      <Modal
        isOpen={teachModalOpen}
        onClose={() => setTeachModalOpen(false)}
        title={editingTeachSkill ? `Edit Teaching Skill: ${editingTeachSkill.skillName}` : 'Add Skill You Can Teach'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveTeach} className="space-y-4">
          <div>
            <label className="label text-[#274245]">Select Master Skill</label>
            <select
              value={teachSkillId}
              onChange={(e) => setTeachSkillId(e.target.value)}
              className="input"
              required
              disabled={Boolean(editingTeachSkill)}
            >
              {masterSkills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category?.name || 'Skill'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label text-[#274245]">Your Proficiency Level</label>
            <select
              value={proficiencyLevel}
              onChange={(e) => setProficiencyLevel(e.target.value)}
              className="input"
            >
              {Object.entries(PROFICIENCY_LEVEL).map(([k, v]) => (
                <option key={k} value={v}>
                  {PROFICIENCY_LABELS[k] || v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label text-[#274245]">Months of Practical Experience</label>
            <input
              type="number"
              value={experienceMonths}
              onChange={(e) => setExperienceMonths(e.target.value)}
              min={1}
              max={120}
              className="input"
              required
            />
          </div>

          <div>
            <label className="label text-[#274245]">Experience Notes / Description</label>
            <textarea
              value={proofDescription}
              onChange={(e) => setProofDescription(e.target.value)}
              placeholder="e.g. Built 3 full-stack projects, certified in Spring Boot..."
              className="input"
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTeachModalOpen(false)}
              className="btn btn-secondary btn-sm"
              disabled={submittingTeach}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submittingTeach}
            >
              <span>{submittingTeach ? 'Saving...' : editingTeachSkill ? 'Save Changes' : 'Add to Teach Repertoire'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add / Edit Learn Skill */}
      <Modal
        isOpen={learnModalOpen}
        onClose={() => setLearnModalOpen(false)}
        title={editingLearnSkill ? `Edit Learning Goal: ${editingLearnSkill.skillName}` : 'Add Learning Goal'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveLearn} className="space-y-4">
          <div>
            <label className="label text-[#274245]">Select Master Skill</label>
            <select
              value={learnSkillId}
              onChange={(e) => setLearnSkillId(e.target.value)}
              className="input"
              required
              disabled={Boolean(editingLearnSkill)}
            >
              {masterSkills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category?.name || 'Skill'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label text-[#274245]">Target Proficiency Level</label>
            <select
              value={targetProficiencyLevel}
              onChange={(e) => setTargetProficiencyLevel(e.target.value)}
              className="input"
            >
              {Object.entries(PROFICIENCY_LEVEL).map(([k, v]) => (
                <option key={k} value={v}>
                  {PROFICIENCY_LABELS[k] || v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label text-[#274245]">Learning Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="input"
            >
              {Object.entries(PRIORITY).map(([k, v]) => (
                <option key={k} value={v}>
                  {PRIORITY_LABELS[k] || v}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label text-[#274245]">Learning Goal Notes</label>
            <textarea
              value={learningGoalNotes}
              onChange={(e) => setLearningGoalNotes(e.target.value)}
              placeholder="e.g. Preparing for technical interview, want hands-on project guidance..."
              className="input"
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLearnModalOpen(false)}
              className="btn btn-secondary btn-sm"
              disabled={submittingLearn}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submittingLearn}
            >
              <span>{submittingLearn ? 'Saving...' : editingLearnSkill ? 'Save Changes' : 'Add Learning Goal'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default MySkillsPage;
