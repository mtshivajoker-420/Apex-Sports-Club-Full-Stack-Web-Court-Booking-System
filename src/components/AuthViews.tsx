import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Shield, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import type { AdminUser, MemberUser } from '../types';
import { CourtImage } from './CourtImage';

const HERO_IMG = '/src/assets/images/badminton_court_1797267357847.jpg';

interface AuthViewsProps {
  initialMode: 'member-login' | 'register' | 'admin-login';
  onBackHome: () => void;
  onMemberAuthenticated: (token: string, user: MemberUser) => void;
  onAdminAuthenticated: (token: string, admin: AdminUser) => void;
}

export function AuthViews({
  initialMode,
  onBackHome,
  onMemberAuthenticated,
  onAdminAuthenticated,
}: AuthViewsProps) {
  const [mode, setMode] = useState<'member-login' | 'register' | 'forgot' | 'admin-login'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Member Login
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Member Register
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot Password
  const [fpUsername, setFpUsername] = useState('');
  const [fpEmail, setFpEmail] = useState('');
  const [fpNewPassword, setFpNewPassword] = useState('');

  // Admin Login / First-Run Claim
  const [adminRequiresSetup, setAdminRequiresSetup] = useState(false);
  const [adminModeHint, setAdminModeHint] = useState<'env_passcode' | 'claim_required' | 'claimed'>('claimed');
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setNotice(null);
  }, [initialMode]);

  useEffect(() => {
    if (mode === 'admin-login') {
      api
        .getAdminStatus()
        .then((res) => {
          setAdminRequiresSetup(res.requiresSetup);
          setAdminModeHint(res.mode);
        })
        .catch(() => {
          // ignore
        });
    }
  }, [mode]);

  const clearMessages = () => {
    setError(null);
    setNotice(null);
  };

  const handleMemberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      const res = await api.loginMember(loginUsername, loginPassword);
      onMemberAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    if (regPassword !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.registerMember({
        fullName,
        email,
        phone,
        username: regUsername,
        password: regPassword,
      });
      onMemberAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      const res = await api.forgotPassword(fpUsername, fpEmail, fpNewPassword);
      setNotice(res.message);
      setMode('member-login');
      setLoginUsername(fpUsername);
      setLoginPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    setLoading(true);
    try {
      if (adminRequiresSetup) {
        const res = await api.claimAdmin({
          fullName: adminFullName,
          username: adminUsername,
          email: adminEmail,
          password: adminPassword,
        });
        onAdminAuthenticated(res.token, res.admin);
      } else {
        const res = await api.loginAdmin(adminUsername, adminPassword);
        onAdminAuthenticated(res.token, res.admin);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] grid lg:grid-cols-12">
      {/* Left Visual Column */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F2942] text-white overflow-hidden flex-col justify-between p-10">
        <CourtImage
          src={HERO_IMG}
          alt="Indoor Badminton Court"
          sportType="BADMINTON"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-white/90 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Club Home</span>
          </button>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <div className="font-display text-4xl font-bold leading-tight">
            Apex Sports Club Court Portal
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            Book Badminton and Tennis courts online with instant slot availability verification,
            digital booking IDs, and streamlined schedule management.
          </p>
          <div className="pt-2 border-t border-white/15 text-xs text-slate-200 space-y-1">
            <div className="font-semibold text-emerald-300">Sample Member Credentials</div>
            <div className="font-mono">alex_morgan / Member@123</div>
            <div className="font-mono">priya_nair / Member@123</div>
          </div>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-6">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F2942] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Club Home</span>
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-white border border-slate-200 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                clearMessages();
                setMode('member-login');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'member-login' || mode === 'forgot'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-[#5C6E80] hover:text-[#0F2942]'
              }`}
            >
              Member Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                clearMessages();
                setMode('register');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#109E59] text-white'
                  : 'text-[#5C6E80] hover:text-[#0F2942]'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                clearMessages();
                setMode('admin-login');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'admin-login'
                  ? 'bg-[#0F2942] text-white'
                  : 'text-[#5C6E80] hover:text-[#0F2942]'
              }`}
            >
              Admin Portal
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-7">
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {notice && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {notice}
              </div>
            )}

            {mode === 'member-login' && (
              <form onSubmit={handleMemberLogin} className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F2942]">Member Sign In</h2>
                  <p className="text-xs text-[#5C6E80] mt-1">
                    Access your Badminton &amp; Tennis court dashboard.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="e.g. alex_morgan"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">Password</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      clearMessages();
                      setMode('forgot');
                    }}
                    className="text-[#109E59] font-semibold hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginUsername('alex_morgan');
                      setLoginPassword('Member@123');
                    }}
                    className="text-[#0F2942] font-semibold hover:underline cursor-pointer"
                  >
                    Fill Demo Member
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {loading ? 'Signing In...' : 'Login to Dashboard'}
                </button>

                <div className="text-center text-xs text-[#5C6E80] pt-2">
                  New to the club?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      clearMessages();
                      setMode('register');
                    }}
                    className="text-[#0F2942] font-semibold hover:underline cursor-pointer"
                  >
                    Register an account
                  </button>
                </div>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="flex items-center gap-2 text-[#0F2942]">
                  <KeyRound className="w-5 h-5 text-[#109E59]" />
                  <h2 className="font-display text-2xl font-bold">Reset Member Password</h2>
                </div>
                <p className="text-xs text-[#5C6E80]">
                  Verify your username and registered email address to set a new password.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    value={fpUsername}
                    onChange={(e) => setFpUsername(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">Registered Email</label>
                  <input
                    type="email"
                    required
                    value={fpEmail}
                    onChange={(e) => setFpEmail(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1.5">
                    New Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={fpNewPassword}
                    onChange={(e) => setFpNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      clearMessages();
                      setMode('member-login');
                    }}
                    className="flex-1 py-2.5 text-sm font-semibold text-[#0F2942] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg cursor-pointer"
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="flex items-center gap-2 text-[#0F2942]">
                  <UserPlus className="w-5 h-5 text-[#109E59]" />
                  <h2 className="font-display text-2xl font-bold">Member Registration</h2>
                </div>
                <p className="text-xs text-[#5C6E80]">
                  Create your club profile to book Badminton and Tennis courts online.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Carter"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#122438] mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jordan@example.com"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#122438] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1-555-777-9900"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">
                    Username (4–30 letters, numbers, underscores)
                  </label>
                  <input
                    type="text"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="jordan_carter"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#122438] mb-1">Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#122438] mb-1">Confirm Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#109E59]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {loading ? 'Creating Account...' : 'Register Member Account'}
                </button>
              </form>
            )}

            {mode === 'admin-login' && (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div className="flex items-center gap-2 text-[#0F2942]">
                  <Shield className="w-5 h-5 text-[#109E59]" />
                  <h2 className="font-display text-2xl font-bold">
                    {adminRequiresSetup ? 'Claim Administrator Account' : 'Administrator Sign In'}
                  </h2>
                </div>
                <p className="text-xs text-[#5C6E80]">
                  {adminRequiresSetup
                    ? 'First-run setup: create the club administrator credentials stored securely on the server.'
                    : adminModeHint === 'env_passcode'
                      ? 'Enter the administrator username and configured ADMIN_PASSCODE.'
                      : 'Sign in with your claimed administrator credentials.'}
                </p>

                {adminRequiresSetup && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#122438] mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={adminFullName}
                        onChange={(e) => setAdminFullName(e.target.value)}
                        placeholder="Club Director"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#122438] mb-1">Admin Email</label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@apexsportsclub.com"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">Admin Username</label>
                  <input
                    type="text"
                    required
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#122438] mb-1">
                    {adminRequiresSetup ? 'Choose Admin Password (min 6 chars)' : 'Admin Password / Passcode'}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={adminRequiresSetup ? 6 : 1}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F2942] hover:bg-[#183A5C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {loading
                    ? 'Processing...'
                    : adminRequiresSetup
                      ? 'Initialize & Enter Admin Console'
                      : 'Login to Admin Console'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
