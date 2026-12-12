import React, { useState, useEffect } from 'react';
import * as walletApi from '../../api/walletApi';
import { useWallet } from '../../context/WalletContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/formatters';
import {
  TRANSACTION_TYPE,
  TRANSACTION_TYPE_LABELS,
} from '../../utils/constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  Coins,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';

export function WalletPage() {
  const { summary, refreshBalance } = useWallet();
  const toast = useToast();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWalletData();
  }, []);

  async function loadWalletData() {
    setLoading(true);
    try {
      await refreshBalance();
      const res = await walletApi.getTransactions({ page: 0, size: 20 });
      setTransactions(res?.data?.content || []);
    } catch {
      toast.error('Failed to load wallet ledger');
    } finally {
      setLoading(false);
    }
  }

  const transactionTypeBadges = {
    [TRANSACTION_TYPE.SIGNUP_BONUS]: 'bg-[#274245] text-[#DFD6AE]',
    [TRANSACTION_TYPE.SESSION_EARNED]: 'bg-[#274245] text-[#DFD6AE]',
    SESSION_EARNING: 'bg-[#274245] text-[#DFD6AE]',
    [TRANSACTION_TYPE.SESSION_SPENT]: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    SESSION_SPEND: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    [TRANSACTION_TYPE.ESCROW_HOLD]: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    [TRANSACTION_TYPE.ESCROW_RELEASE]: 'bg-[#274245] text-[#DFD6AE]',
    ESCROW_REFUND: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    [TRANSACTION_TYPE.REFUND]: 'bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]',
    [TRANSACTION_TYPE.ADMIN_ADJUSTMENT]: 'bg-[#274245] text-[#DFD6AE]',
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">Skill Credit Wallet</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          Double-entry ledger currency powering peer tutoring sessions across the platform.
        </p>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Available Balance */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#274245] uppercase tracking-wider">Available Balance</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#274245] text-[#DFD6AE] shadow-sm">
              <Coins className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#274245]">{summary?.balance ?? 0}</span>
            <span className="text-xs font-semibold text-[#274245]/70">Credits</span>
          </div>
          <p className="mt-1 text-[11px] text-[#274245]/70">Ready to book study sessions</p>
        </div>

        {/* Escrow Balance */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#274245] uppercase tracking-wider">Locked in Escrow</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#274245]">{summary?.escrowBalance ?? 0}</span>
            <span className="text-xs font-semibold text-[#274245]/70">Credits</span>
          </div>
          <p className="mt-1 text-[11px] text-[#274245]/70">Held for scheduled sessions</p>
        </div>

        {/* Lifetime Earned */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Lifetime Earned</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]">
              <ArrowDownLeft className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#274245]">{summary?.lifetimeEarned ?? 0}</span>
            <span className="text-xs font-semibold text-[#274245]/60">Credits</span>
          </div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Earned from mentoring peers</p>
        </div>

        {/* Lifetime Spent */}
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#274245]/70 uppercase tracking-wider">Lifetime Spent</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDE7CB] text-[#274245] border border-[#C8BD90]">
              <ArrowUpRight className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#274245]">{summary?.lifetimeSpent ?? 0}</span>
            <span className="text-xs font-semibold text-[#274245]/60">Credits</span>
          </div>
          <p className="mt-1 text-[11px] text-[#274245]/60">Invested in learning sessions</p>
        </div>
      </div>

      {/* Credit Economics Explainer */}
      <div className="rounded-2xl border border-[#C8BD90] bg-[#EDE7CB]/80 p-5 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#274245] text-[#DFD6AE] shrink-0 mt-0.5">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#274245]">How the Skill Credit System Works</h3>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#274245]/85">
              <div>
                <strong className="block text-[#274245] mb-0.5">1. Welcome Grant (+3)</strong>
                Every verified member starts with 3 credits to explore and learn immediately without teaching first.
              </div>
              <div>
                <strong className="block text-[#274245] mb-0.5">2. Secure Escrow Hold</strong>
                Booking a session locks 1 credit in escrow. If the mentor cancels, your credit is immediately refunded.
              </div>
              <div>
                <strong className="block text-[#274245] mb-0.5">3. Verification Release</strong>
                Completing a tutoring session via mutual OTP transfers the 1 escrow credit directly to the mentor.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History Ledger */}
      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 shadow-2xs">
        <h3 className="text-base font-bold text-[#274245] mb-4">Transaction Ledger History</h3>

        {loading ? (
          <LoadingSpinner size="md" message="Loading transaction logs..." />
        ) : transactions.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#274245]/60">
            No transactions recorded yet in your wallet ledger.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#C8BD90] bg-[#EDE7CB] text-[#274245] font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C8BD90]/40">
                {transactions.map((txn) => {
                  const isPositive = txn.amount > 0;
                  const txnType = txn.transactionType || txn.type;
                  return (
                    <tr key={txn.id} className="hover:bg-[#EDE7CB]/40 transition-colors">
                      <td className="py-3 px-4 text-[#274245]/70 whitespace-nowrap">
                        {formatDateTime(txn.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-bold ${transactionTypeBadges[txnType] || 'bg-[#EDE7CB] text-[#274245]'} text-[10px]`}>
                          {TRANSACTION_TYPE_LABELS[txnType] || txnType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#274245] font-medium">
                        {txn.description}
                      </td>
                      <td className="py-3 px-4 text-right font-bold whitespace-nowrap">
                        <span className="text-[#274245]">
                          {isPositive ? `+${txn.amount}` : txn.amount} Credits
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-[#274245]/70 font-mono whitespace-nowrap">
                        {txn.balanceAfter}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default WalletPage;
