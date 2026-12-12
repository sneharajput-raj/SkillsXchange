import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ROUTES } from '../../utils/constants';
import SkillSwapLogo from '../../components/common/SkillSwapLogo';
import { Lock, Mail, ArrowRight } from 'lucide-react';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || ROUTES.DASHBOARD;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email address and password');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('Welcome back to SkillsXchange!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Invalid credentials. Please verify and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(demoEmail) {
    setEmail(demoEmail);
    setPassword('Password@123');
    setSubmitting(true);
    try {
      await login(demoEmail.trim(), 'Password@123');
      toast.success('Welcome back to SkillsXchange!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Demo login failed. Please try manual login.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#DFD6AE] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to={ROUTES.LANDING} className="inline-flex items-center gap-2.5 mb-4">
          <SkillSwapLogo className="h-10 w-10" />
          <span className="text-2xl font-extrabold text-[#274245]">SkillsXchange</span>
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-[#274245]">
          Sign in to your SkillsXchange account
        </h2>
        <p className="mt-1 text-xs text-[#274245]/70">
          Enter your credentials to access your swaps and sessions.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label text-[#274245]">Email Address</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Mail className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com, outlook.com, company.com..."
                  required
                  className="input pl-9"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label text-[#274245]">Password</label>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="input pl-9"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={submitting}
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* One-Click Demo Login (Seeded Accounts) */}
          <div className="mt-6 border-t border-[#C8BD90]/50 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#274245]/70 text-center mb-2.5">
              Quick Test Accounts (Seeded)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('rohan@example.com')}
                className="rounded-lg border border-[#C8BD90] bg-[#EDE7CB] p-2 text-center text-[10px] text-[#274245] hover:bg-[#DFD6AE] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                disabled={submitting}
              >
                <span className="font-bold block truncate">Sneha</span>
                <span className="text-[9px] text-[#274245]/60 block">Python &amp; Design</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('priya@example.com')}
                className="rounded-lg border border-[#C8BD90] bg-[#EDE7CB] p-2 text-center text-[10px] text-[#274245] hover:bg-[#DFD6AE] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                disabled={submitting}
              >
                <span className="font-bold block truncate">Priya</span>
                <span className="text-[9px] text-[#274245]/60 block">Web Developer</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('rohit@example.com')}
                className="rounded-lg border border-[#C8BD90] bg-[#EDE7CB] p-2 text-center text-[10px] text-[#274245] hover:bg-[#DFD6AE] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                disabled={submitting}
              >
                <span className="font-bold block truncate">Rohit</span>
                <span className="text-[9px] text-[#274245]/60 block">Visual Designer</span>
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('admin@example.com')}
                className="rounded-lg border border-[#C8BD90] bg-[#EDE7CB] p-2 text-center text-[10px] text-[#274245] hover:bg-[#DFD6AE] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                disabled={submitting}
              >
                <span className="font-bold block truncate">Admin</span>
                <span className="text-[9px] text-[#274245]/60 block">Staff Console</span>
              </button>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-[#274245]/70">
            Don&apos;t have an account yet?{' '}
            <Link to={ROUTES.REGISTER} className="font-bold text-[#274245] hover:underline">
              Register here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
