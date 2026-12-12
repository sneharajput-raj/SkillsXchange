import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import * as profileApi from '../../api/profileApi';
import * as skillApi from '../../api/skillApi';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import RatingStars from '../../components/common/RatingStars';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import SwapRequestModal from '../../components/domain/SwapRequestModal';
import UserAvatar from '../../components/common/UserAvatar';
import { Search, ArrowRight } from 'lucide-react';

export function DiscoverPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const initialQuery = searchParams.get('q') || '';
  const [students, setStudents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);

  // Swap modal
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const debouncedSearch = useDebounce(search, 350);

  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    if (urlQuery !== search) {
      setSearch(urlQuery);
    }
  }, [searchParams]);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    searchDirectory();
  }, [debouncedSearch, selectedCategory]);

  async function loadCategories() {
    try {
      const res = await skillApi.getCategories();
      setCategories(res?.data || []);
    } catch {
      // Non-blocking
    }
  }

  async function searchDirectory() {
    setLoading(true);
    try {
      const params = {};
      if (debouncedSearch.trim()) params.query = debouncedSearch.trim();
      if (selectedCategory) params.categoryId = Number(selectedCategory);

      const res = await profileApi.searchStudents(params);
      setStudents(res?.data?.content || []);
    } catch {
      setStudents([]);
      toast.error('Failed to search peer directory');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">Discover Peers</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          Search peers by skill, name, role, or city to find compatible mentors and learning partners.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 shadow-2xs">
        <div className="sm:col-span-2 relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-[#274245]/50" />
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              if (val.trim()) {
                setSearchParams({ q: val }, { replace: true });
              } else {
                setSearchParams({}, { replace: true });
              }
            }}
            placeholder="Search by skill, name, role, or city (e.g. Python, Figma, Guitar, Bengaluru)..."
            className="input pl-9"
          />
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input"
          >
            <option value="">All Skill Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <LoadingSpinner size="lg" message="Searching peer directory..." className="min-h-[40vh]" />
      ) : students.length === 0 ? (
        <EmptyState
          title="No members matched your search"
          description="Try broadening your keyword query or resetting category filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('');
                setSearchParams({}, { replace: true });
              }}
              className="btn btn-secondary btn-sm"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {students.map((student) => {
            const subtitle = [
              student.occupation || student.departmentName || 'Member',
              [student.city, student.country].filter(Boolean).join(', '),
            ]
              .filter(Boolean)
              .join(' • ');
            return (
              <div
                key={student.userId || student.id}
                className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 hover:shadow-md transition-shadow flex flex-col justify-between shadow-2xs"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        src={student.avatarUrl}
                        name={student.fullName}
                        className="h-12 w-12"
                        ringClassName="ring-2 ring-[#C8BD90]"
                      />
                      <div>
                        <h4
                          className="text-sm font-bold text-[#274245] hover:underline cursor-pointer"
                          onClick={() => navigate(`/students/${student.userId}`)}
                        >
                          {student.fullName}
                        </h4>
                        <p className="text-xs text-[#274245]/70">{subtitle}</p>
                      </div>
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-[#274245]/70">
                    <RatingStars rating={student.averageRating ?? 5.0} size="xs" />
                    <span className="font-semibold text-[#274245]">
                      {student.averageRating ? student.averageRating.toFixed(1) : '5.0'}
                    </span>
                    <span>
                      ({student.totalReviewsCount ?? 0} reviews &bull;{' '}
                      {student.totalSessionsCompleted ?? 0} sessions)
                    </span>
                  </div>

                  {/* Skills Teaches */}
                  <div className="mt-4">
                    <span className="text-[11px] font-bold text-[#274245]/70 uppercase tracking-wider block mb-1">
                      Can Teach:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {student.teachSkills && student.teachSkills.length > 0 ? (
                        student.teachSkills.map((s, idx) => (
                          <span key={idx} className="inline-flex items-center rounded-full bg-[#274245] px-2.5 py-0.5 text-[11px] font-semibold text-[#DFD6AE]">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#274245]/50 italic">None listed</span>
                      )}
                    </div>
                  </div>

                  {/* Skills Wants to Learn */}
                  <div className="mt-3">
                    <span className="text-[11px] font-bold text-[#274245]/70 uppercase tracking-wider block mb-1">
                      Wants to Learn:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {student.learnSkills && student.learnSkills.length > 0 ? (
                        student.learnSkills.map((s, idx) => (
                          <span key={idx} className="inline-flex items-center rounded-full bg-[#EDE7CB] border border-[#C8BD90] px-2.5 py-0.5 text-[11px] font-semibold text-[#274245]">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#274245]/50 italic">None listed</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-5 pt-3 border-t border-[#C8BD90]/50 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/students/${student.userId}`)}
                    className="text-xs font-semibold text-[#274245] hover:underline"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudent(student);
                      setSwapModalOpen(true);
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    <span>Send Swap Request</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Propose Swap Modal */}
      {swapModalOpen && selectedStudent && (
        <SwapRequestModal
          isOpen={swapModalOpen}
          onClose={() => setSwapModalOpen(false)}
          targetStudent={selectedStudent}
          onSuccess={() => toast.success('Swap request submitted!')}
        />
      )}
    </div>
  );
}

export default DiscoverPage;
