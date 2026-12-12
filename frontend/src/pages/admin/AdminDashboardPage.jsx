import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import * as adminApi from '../../api/adminApi';
import { useToast } from '../../context/ToastContext';
import { ROUTES } from '../../utils/constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  ShieldAlert,
  TrendingUp,
  BarChart3,
} from 'lucide-react';

export function AdminDashboardPage() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  async function loadAnalytics() {
    setLoading(true);
    try {
      const res = await adminApi.getAnalytics();
      setAnalytics(res?.data);
    } catch {
      toast.error('Failed to load admin analytics');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading platform analytics..." className="min-h-[50vh]" />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE7CB] border border-[#C8BD90] px-3 py-1 text-xs font-bold text-[#274245] mb-1">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Staff Moderation &amp; Governance</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#274245]">
            Campus Administration Console
          </h1>
          <p className="mt-1 text-xs text-[#274245]/70">
            Platform metrics, skill supply/demand analytics, and dispute moderation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to={ROUTES.ADMIN_REPORTS} className="btn btn-secondary btn-sm">
            <span>Disputes Queue</span>
          </Link>
          <Link to={ROUTES.ADMIN_USERS} className="btn btn-secondary btn-sm">
            <span>Manage Users</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Total Students</span>
          <div className="mt-2 text-2xl font-extrabold text-[#274245]">{analytics?.totalStudents ?? 0}</div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Enrolled campus peers</p>
        </div>

        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Sessions Completed</span>
          <div className="mt-2 text-2xl font-extrabold text-[#274245]">{analytics?.totalSessionsCompleted ?? 0}</div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Total learning hours</p>
        </div>

        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Active Swaps</span>
          <div className="mt-2 text-2xl font-extrabold text-[#274245]">{analytics?.totalActiveSwaps ?? 0}</div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Pending or in progress</p>
        </div>

        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Open Disputes</span>
          <div className="mt-2 text-2xl font-extrabold text-[#274245]">{analytics?.openDisputesCount ?? 0}</div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Awaiting moderation</p>
        </div>

        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs col-span-2 lg:col-span-1">
          <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Completion Rate</span>
          <div className="mt-2 text-2xl font-extrabold text-[#274245]">
            {analytics?.sessionCompletionRate ?? 100}%
          </div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Session fulfillment</p>
        </div>
      </div>

      {/* Demand & Supply Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Demanded Skills */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-[#274245]" />
            <h3 className="text-base font-bold text-[#274245]">Highest In-Demand Skills</h3>
          </div>

          <div className="space-y-3">
            {analytics?.topDemandedSkills?.length === 0 ? (
              <p className="text-xs text-[#274245]/60">No skill demand data yet.</p>
            ) : (
              analytics?.topDemandedSkills?.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[#EDE7CB]/60 border border-[#C8BD90]/50">
                  <div>
                    <span className="text-xs font-bold text-[#274245]">{item.skillName}</span>
                    <span className="text-[11px] text-[#274245]/70 block">
                      Supply: {item.supplyCount} mentors available
                    </span>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-[#274245] px-2.5 py-0.5 text-xs font-bold text-[#DFD6AE]">
                    {item.demandCount} Learners Want
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Skill Deficits (High demand, low supply) */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-5 w-5 text-[#274245]" />
            <h3 className="text-base font-bold text-[#274245]">Campus Skill Deficits</h3>
          </div>

          <div className="space-y-3">
            {analytics?.deficitSkills?.length === 0 ? (
              <p className="text-xs text-[#274245]/60">No skill deficits detected.</p>
            ) : (
              analytics?.deficitSkills?.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[#EDE7CB]/60 border border-[#C8BD90]/50">
                  <div>
                    <span className="text-xs font-bold text-[#274245]">{item.skillName}</span>
                    <span className="text-[11px] text-[#274245]/70 block">
                      Demand: {item.demandCount} &bull; Supply: {item.supplyCount}
                    </span>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-[#EDE7CB] border border-[#C8BD90] px-2.5 py-0.5 text-xs font-bold text-[#274245]">
                    Deficit: {item.deficit > 0 ? `+${item.deficit}` : item.deficit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
