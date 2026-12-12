import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEPARTMENTS, ROUTES } from '../../utils/constants';
import { isValidEmail, isStrongPassword } from '../../utils/validators';
import SkillSwapLogo from '../../components/common/SkillSwapLogo';
import { Mail, Lock, User, Briefcase, MapPin, Building2, ArrowRight } from 'lucide-react';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [occupation, setOccupation] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [existingAccountInfo, setExistingAccountInfo] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setExistingAccountInfo(null);

    if (!fullName.trim()) {
      toast.error('Please enter your full name');
      return;
    }

    if (!isValidEmail(email)) {
      toast.error('Please enter a valid email address (e.g. Gmail, Outlook, Yahoo, work, or university email)');
      return;
    }

    if (!isStrongPassword(password)) {
      toast.error('Password must be at least 8 characters and include at least one letter and one number');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        occupation: occupation.trim() || null,
        organization: organization.trim() || null,
        city: city.trim() || null,
        country: country.trim() || null,
        departmentId: departmentId ? Number(departmentId) : null,
      });

      const mockCode = res?.data?.mockVerificationCode;
      toast.success(res?.message || 'Registration successful! Please verify your email OTP.');
      navigate(ROUTES.VERIFY_EMAIL, {
        state: {
          email: email.trim(),
          mockVerificationCode: mockCode,
        },
      });
    } catch (err) {
      const errorMsg = err.message || '';
      const isDuplicate =
        err.status === 409 ||
        err.errorCode === 'EMAIL_ALREADY_EXISTS' ||
        errorMsg.toLowerCase().includes('already exist') ||
        errorMsg.toLowerCase().includes('already registered');

      if (isDuplicate) {
        setExistingAccountInfo({
          email: email.trim(),
          message: errorMsg || `An account with email ${email.trim()} is already registered.`,
        });
        toast.error('This email is already registered. You can sign in directly or reset it below.');
      } else {
        toast.error(errorMsg || 'Registration failed. Please check your information and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecreateAccount() {
    setSubmitting(true);
    try {
      const res = await register({
        fullName: fullName.trim() || 'SkillsXchange Member',
        email: email.trim(),
        password: password || 'Password@123',
        occupation: occupation.trim() || null,
        organization: organization.trim() || null,
        city: city.trim() || null,
        country: country.trim() || null,
        departmentId: departmentId ? Number(departmentId) : null,
        overwrite: true,
      });

      const mockCode = res?.data?.mockVerificationCode;
      toast.success('Account reset! Please verify with your new OTP code.');
      navigate(ROUTES.VERIFY_EMAIL, {
        state: {
          email: email.trim(),
          mockVerificationCode: mockCode,
        },
      });
    } catch (err) {
      toast.error(err.message || 'Unable to reset account. Please sign in directly.');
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
          Create your SkillsXchange account
        </h2>
        <p className="mt-1 text-xs text-[#274245]/70">
          Open to everyone — sign up with any personal, work, or institutional email.
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="label text-[#274245]">Full Name <span className="text-[#274245]">*</span></label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <User className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Alex Rivera"
                  required
                  className="input pl-9"
                  autoFocus
                />
              </div>
            </div>

            {/* Email (Any domain accepted) */}
            <div>
              <label className="label text-[#274245]">Email Address <span className="text-[#274245]">*</span></label>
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
                />
              </div>
              <p className="mt-1 text-[11px] text-[#274245]/60">
                Gmail, Outlook, Yahoo, personal, professional, and university emails are all supported.
              </p>
            </div>

            {/* Password */}
            <div>
              <label className="label text-[#274245]">Password <span className="text-[#274245]">*</span></label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, at least 1 letter & 1 number"
                  required
                  className="input pl-9"
                />
              </div>
            </div>

            {/* Optional Universal Profile Fields */}
            <div className="pt-2 border-t border-[#C8BD90]/50">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#274245]/70 mb-3">
                Optional Background Info
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label text-[#274245]">Role / Occupation</label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                      <Briefcase className="h-4 w-4 text-[#274245]/50" />
                    </div>
                    <input
                      type="text"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="e.g. Designer, Developer"
                      className="input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="label text-[#274245]">Company / Organization</label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                      <Building2 className="h-4 w-4 text-[#274245]/50" />
                    </div>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Optional"
                      className="input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="label text-[#274245]">City</label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                      <MapPin className="h-4 w-4 text-[#274245]/50" />
                    </div>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Bengaluru, London"
                      className="input pl-9"
                    />
                  </div>
                </div>

                <div>
                  <label className="label text-[#274245]">Primary Field (Optional)</label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="input"
                  >
                    <option value="">Not specified</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {existingAccountInfo && (
              <div className="rounded-xl border border-[#C8BD90] bg-[#EDE7CB] p-4 text-xs text-[#274245] space-y-3 shadow-sm">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 rounded-lg bg-[#274245] text-[#DFD6AE] shrink-0 mt-0.5">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#274245]">Account Already Exists</p>
                    <p className="text-[#274245]/80 mt-1 leading-relaxed">
                      An account with <strong className="font-semibold text-[#274245]">{existingAccountInfo.email}</strong> is already registered on SkillsXchange.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#C8BD90]/60">
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.LOGIN, { state: { email: existingAccountInfo.email } })}
                    className="btn btn-primary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Sign In With This Email</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.VERIFY_EMAIL, { state: { email: existingAccountInfo.email } })}
                    className="btn btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                  >
                    <span>Verify OTP Code</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRecreateAccount}
                    className="text-xs text-[#274245] hover:underline font-semibold px-2 py-1 ml-auto"
                  >
                    Re-create Account
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={submitting}
            >
              <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-[#274245]/70">
            Already registered?{' '}
            <Link to={ROUTES.LOGIN} className="font-bold text-[#274245] hover:underline">
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
