import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as profileApi from '../../api/profileApi';
import { LEARNING_MODE, LEARNING_MODE_LABELS } from '../../utils/constants';
import { getInitials } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  User,
  Mail,
  Briefcase,
  Building2,
  MapPin,
  Globe,
  Languages,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Universal profile fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [headline, setHeadline] = useState('');
  const [occupation, setOccupation] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [languagesSpoken, setLanguagesSpoken] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [preferredLearningMode, setPreferredLearningMode] = useState(LEARNING_MODE.HYBRID);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setLoading(true);
    try {
      const res = await profileApi.getMyProfile();
      const p = res?.data;
      if (p) {
        setFullName(p.fullName || user?.fullName || '');
        setEmail(p.email || user?.email || '');
        setHeadline(p.headline || '');
        setOccupation(p.occupation || '');
        setOrganization(p.organization || '');
        setCity(p.city || '');
        setCountry(p.country || '');
        setLanguagesSpoken(p.languagesSpoken || '');
        setGraduationYear(p.graduationYear || '');
        setBio(p.bio || '');
        setAvatarUrl(p.avatarUrl || '');
        setPortfolioUrl(p.portfolioUrl || '');
        setPreferredLearningMode(p.preferredLearningMode || LEARNING_MODE.HYBRID);
      }
    } catch {
      toast.error('Failed to load profile details');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Full name cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        headline: headline.trim() || null,
        occupation: occupation.trim() || null,
        organization: organization.trim() || null,
        city: city.trim() || null,
        country: country.trim() || null,
        languagesSpoken: languagesSpoken.trim() || null,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim() || null,
        portfolioUrl: portfolioUrl.trim() || null,
        preferredLearningMode,
        graduationYear: graduationYear ? Number(graduationYear) : null,
      };

      await profileApi.updateMyProfile(payload);
      updateUser({
        fullName: fullName.trim(),
        occupation: occupation.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
      });
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingSpinner size="lg" message="Loading your profile..." className="min-h-[50vh]" />;
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#274245]">My Profile</h1>
        <p className="mt-1 text-xs text-[#274245]/70">
          Update your name, bio, role, location, and preferred learning mode.
        </p>
      </div>

      <div className="rounded-2xl bg-[#F7F4E1] border border-[#C8BD90] p-6 sm:p-8 shadow-2xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Preview */}
          <div className="flex items-center gap-5 pb-6 border-b border-[#C8BD90]/50">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#C8BD90] shadow"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#274245] text-xl font-bold text-[#DFD6AE] shadow">
                {getInitials(fullName)}
              </div>
            )}
            <div className="flex-1">
              <label className="label text-[#274245]">Avatar Image URL (Optional)</label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="input"
              />
              <p className="mt-1 text-[11px] text-[#274245]/60">
                Direct image URL (or leave blank to display your initials avatar)
              </p>
            </div>
          </div>

          {/* Account Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label text-[#274245]">Full Name</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <User className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input pl-9"
                  required
                  maxLength={100}
                />
              </div>
            </div>

            <div>
              <label className="label text-[#274245]">Verified Email</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Mail className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="email"
                  value={email}
                  disabled
                  className="input pl-9 bg-[#EDE7CB]/50 cursor-not-allowed text-[#274245]/60"
                />
              </div>
            </div>
          </div>

          {/* Headline */}
          <div>
            <label className="label text-[#274245]">Headline / Tagline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full-Stack Developer &amp; Acoustic Guitar Mentor"
              className="input"
              maxLength={150}
            />
          </div>

          {/* Occupation & Organization */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label text-[#274245]">Occupation / Role (Optional)</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Briefcase className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g. Student, Designer, Software Engineer"
                  className="input pl-9"
                />
              </div>
            </div>

            <div>
              <label className="label text-[#274245]">Company / Organization / College (Optional)</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Building2 className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. Studio Pixel, Independent, University"
                  className="input pl-9"
                />
              </div>
            </div>
          </div>

          {/* Location & Languages */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label text-[#274245]">City (Optional)</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <MapPin className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru"
                  className="input pl-9"
                />
              </div>
            </div>

            <div>
              <label className="label text-[#274245]">Country (Optional)</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. India"
                className="input"
              />
            </div>

            <div>
              <label className="label text-[#274245]">Languages Spoken</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Languages className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="text"
                  value={languagesSpoken}
                  onChange={(e) => setLanguagesSpoken(e.target.value)}
                  placeholder="e.g. English, Hindi"
                  className="input pl-9"
                />
              </div>
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="label text-[#274245]">About Me (Bio)</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              placeholder="Share your background, skills you love teaching, and what you're excited to learn..."
              className="input"
              maxLength={1000}
            />
          </div>

          {/* Preferred Learning Mode & Optional Graduation Year */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label text-[#274245]">Preferred Session Mode</label>
              <select
                value={preferredLearningMode}
                onChange={(e) => setPreferredLearningMode(e.target.value)}
                className="input"
              >
                {Object.entries(LEARNING_MODE).map(([k, v]) => (
                  <option key={k} value={v}>
                    {LEARNING_MODE_LABELS[k] || v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label text-[#274245]">Graduation Year (Optional)</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <GraduationCap className="h-4 w-4 text-[#274245]/50" />
                </div>
                <input
                  type="number"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  placeholder="Leave blank if not applicable"
                  min={1980}
                  max={2035}
                  className="input pl-9"
                />
              </div>
            </div>
          </div>

          {/* Portfolio Link */}
          <div>
            <label className="label text-[#274245]">Portfolio or GitHub URL (Optional)</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Globe className="h-4 w-4 text-[#274245]/50" />
              </div>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://github.com/yourhandle"
                className="input pl-9"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProfilePage;
