import React, { useState, useEffect } from 'react';
import * as profileApi from '../../api/profileApi';
import * as adminApi from '../../api/adminApi';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Modal from '../../components/common/Modal';
import { Search } from 'lucide-react';

export function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalTarget, setModalTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadUsers();
  }, [search]);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await profileApi.searchStudents({ query: search || undefined, size: 50 });
      setUsers(res?.data?.content || []);
    } catch {
      toast.error('Failed to load user directory');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmStatusChange(e) {
    e.preventDefault();
    if (!modalTarget) return;
    const nextActive = modalTarget.active === false ? true : false;
    const actionLabel = nextActive ? 'activated' : 'suspended';

    setSubmitting(true);
    try {
      await adminApi.updateUserStatus(modalTarget.userId, {
        active: nextActive,
        reason: reason.trim() || `Admin moderation: ${actionLabel}`,
      });
      setUsers((prev) =>
        prev.map((u) => (u.userId === modalTarget.userId ? { ...u, active: nextActive } : u))
      );
      toast.success(`User account ${actionLabel}`);
      setModalTarget(null);
      setReason('');
    } catch (err) {
      toast.error(err.message || 'Failed to update account status');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">Member Account Moderation</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          Manage platform accounts, review compliance, and handle suspension or reactivation actions.
        </p>
      </div>

      {/* Search */}
      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 shadow-2xs">
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-[#274245]/50" />
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members by name, email, skill, or role..."
            className="input pl-9"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
        {loading ? (
          <LoadingSpinner size="md" message="Loading members..." />
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#274245]/60">No members found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#C8BD90] bg-[#EDE7CB] text-[#274245] font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Role / Field</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Completed Sessions</th>
                  <th className="py-3 px-4 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C8BD90]/40">
                {users.map((student) => {
                  const isActive = student.active !== false;
                  return (
                    <tr key={student.userId} className="hover:bg-[#EDE7CB]/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {student.avatarUrl ? (
                            <img
                              src={student.avatarUrl}
                              alt={student.fullName}
                              className="h-8 w-8 rounded-full object-cover ring-1 ring-[#C8BD90]"
                            />
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#274245] text-xs font-bold text-[#DFD6AE]">
                              {getInitials(student.fullName)}
                            </div>
                          )}
                          <div>
                            <span className="font-bold text-[#274245] block">{student.fullName}</span>
                            <span className="text-[11px] text-[#274245]/70">{student.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#274245]">
                        {student.occupation || student.departmentName || 'Member'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-[#274245]">
                          {student.averageRating ? Number(student.averageRating).toFixed(1) : '5.0'} ★
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#274245]">
                        {student.totalSessionsCompleted || 0} sessions
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setModalTarget(student);
                            setReason('');
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          {isActive ? 'Suspend Account' : 'Reactivate Account'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalTarget && (
        <Modal
          isOpen={Boolean(modalTarget)}
          onClose={() => setModalTarget(null)}
          title={`${modalTarget.active === false ? 'Reactivate' : 'Suspend'} ${modalTarget.fullName}`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleConfirmStatusChange} className="space-y-4">
            <div>
              <label className="label text-[#274245]">Audit Reason</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="input"
                placeholder="Provide reason for the audit log..."
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                className="btn btn-secondary btn-sm"
                disabled={submitting}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                {submitting ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default AdminUsersPage;
