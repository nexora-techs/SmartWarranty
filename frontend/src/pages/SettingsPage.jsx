import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Settings, 
  User, 
  Download, 
  Check, 
  HardDrive,
  Palette,
  Sun,
  Moon,
  Monitor,
  Cloud,
  Rocket,
  X,
  CheckCircle2,
  ShieldCheck,
  LogIn,
  LogOut,
  UserPlus,
  AlertOctagon
} from 'lucide-react';

export const SettingsPage = () => {
  const {
    user,
    isBackendConnected,
    authLoading,
    login,
    register,
    logout,
    updateUserProfile,
  } = useAuth();
  const { themeMode, setThemeMode, accentColor, setAccentColor, ACCENT_COLORS } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saved, setSaved] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);

  // Optional Backend Account Sync (Sign In / Register)
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user?.name, user?.email]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateUserProfile({ name, email });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleBackendAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    const res =
      authMode === 'register'
        ? await register(authName, authEmail, authPassword)
        : await login(authEmail, authPassword);

    if (res.success) {
      setAuthSuccess(
        authMode === 'register'
          ? 'Account registered and synced with SmartWarranty backend.'
          : 'Signed in and synced with SmartWarranty backend.'
      );
      setAuthPassword('');
    } else {
      setAuthError(res.error || 'Authentication failed.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Settings className="w-6 h-6 text-teal-600 dark:text-teal-400" />
          Account & App Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage your personal profile, theme preferences, and vault data backups.
        </p>
      </div>

      {/* Theme & Appearance Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <Palette className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          Appearance & Theme Customization
        </h2>

        {/* Theme Mode Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Theme Mode
          </label>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            {[
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setThemeMode(id)}
                className={`hover-lift flex items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-semibold transition-all ${
                  themeMode === id
                    ? 'border-teal-500 bg-teal-500/10 text-teal-600 dark:text-teal-300 ring-2 ring-teal-500/30'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Accent Color Palette Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Color Accent Preset
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 max-w-2xl">
            {Object.entries(ACCENT_COLORS).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setAccentColor(key)}
                className={`hover-lift flex items-center gap-2.5 p-3 rounded-2xl border text-xs font-semibold transition-all ${
                  accentColor === key
                    ? 'border-teal-500 bg-slate-50 dark:bg-slate-800 ring-2 ring-teal-500/30 text-slate-900 dark:text-slate-100'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full shadow-sm shrink-0"
                  style={{ backgroundColor: config.primary }}
                />
                <span className="truncate">{config.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Profile Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <User className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          User Profile
        </h2>

        <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-xl transition-colors"
          >
            {saved ? <Check className="w-4 h-4 text-emerald-400" /> : null}
            <span>{saved ? 'Saved Changes!' : 'Update Profile'}</span>
          </button>
        </form>
      </div>

      {/* Backend Account & API Sync Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Backend Account &amp; API Sync
          </h2>
          <span
            className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full border ${
              isBackendConnected
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
            }`}
          >
            {isBackendConnected ? 'Live API Connected' : 'Local / Demo Mode'}
          </span>
        </div>

        {authError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {authSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{authSuccess}</span>
          </div>
        )}

        {isBackendConnected ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-slate-900 dark:text-slate-100">
                Signed in as {user?.name} ({user?.email})
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Warranties, Notifications, and Dashboard Analytics are synced with the Express + MongoDB backend.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                setAuthSuccess('Disconnected from backend. Switched to Local / Demo Mode.');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-xl transition-colors shrink-0 self-start sm:self-center"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect / Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 max-w-lg">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sign in or create an account on the SmartWarranty backend to persist products, warranties, notifications, and analytics in MongoDB.
            </p>

            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  authMode === 'login'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                  authMode === 'register'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleBackendAuth} className="space-y-3">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 rounded-xl disabled:opacity-60 transition-all"
              >
                {authMode === 'register' ? (
                  <UserPlus className="w-3.5 h-3.5" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>
                  {authLoading
                    ? 'Connecting...'
                    : authMode === 'register'
                      ? 'Register & Connect Backend'
                      : 'Sign In & Sync Backend'}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Data Backup & Cloud Sync (Coming Soon) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Data Backup & Vault Sync
          </h2>
          <span className="px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-full border border-teal-500/20">
            Coming Soon
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Local JSON data export and automated cloud vault backup (Google Drive & iCloud sync) are coming soon to SmartWarranty v2.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {/* Local JSON Backup (Coming Soon) */}
          <button
            onClick={() => setShowBackupModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-700 dark:text-neutral-200 bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 rounded-xl border border-slate-200 dark:border-neutral-700 transition-all"
          >
            <Download className="w-4 h-4 text-teal-500" />
            <span>Download Local JSON Backup</span>
            <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/20 text-teal-600 dark:text-teal-300 rounded">Soon</span>
          </button>

          {/* Cloud Backup Coming Soon */}
          <button
            onClick={() => setShowBackupModal(true)}
            className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-700 dark:text-neutral-200 bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 rounded-xl border border-slate-200 dark:border-neutral-700 transition-all"
          >
            <Cloud className="w-4 h-4 text-teal-500" />
            <span>Automated Cloud Backup</span>
            <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/20 text-teal-600 dark:text-teal-300 rounded">Soon</span>
          </button>
        </div>
      </div>

      {/* Cloud Data Backup Coming Soon Modal */}
      <AnimatePresence>
        {showBackupModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-[#081e21] border border-slate-200 dark:border-teal-500/30 rounded-3xl shadow-2xl p-6 sm:p-8 overflow-hidden text-center space-y-5"
            >
              <button
                onClick={() => setShowBackupModal(false)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl bg-slate-100 dark:bg-neutral-800/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white shadow-xl shadow-teal-500/30 animate-bounce">
                <Rocket className="w-8 h-8" />
              </div>

              <div>
                <span className="inline-block px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-full border border-teal-500/20 mb-2">
                  Coming Soon
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Data Backup & Vault Export
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  We are building automated cloud backup and local JSON vault export for SmartWarranty so your bills and warranties can be backed up seamlessly with 1 click.
                </p>
              </div>

              <div className="space-y-2 text-left bg-slate-50 dark:bg-neutral-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-neutral-800 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  <span>Local JSON Vault Export</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  <span>Google Drive & iCloud Auto-Sync</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  <span>AES-256 Encrypted Vault Backups</span>
                </div>
              </div>

              <button
                onClick={() => setShowBackupModal(false)}
                className="w-full py-3 text-xs font-bold rounded-xl bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 text-white shadow-lg shadow-teal-600/30 transition-all"
              >
                Got It!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
