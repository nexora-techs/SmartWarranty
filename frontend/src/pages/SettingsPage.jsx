import React, { useState } from 'react';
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
  CheckCircle2
} from 'lucide-react';

export const SettingsPage = () => {
  const { user, updateUserProfile } = useAuth();
  const { themeMode, setThemeMode, accentColor, setAccentColor, ACCENT_COLORS } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saved, setSaved] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateUserProfile({ name, email });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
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
