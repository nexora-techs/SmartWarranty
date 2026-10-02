import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWarranty } from '../../context/WarrantyContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigate, NavLink, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Bell, 
  Plus, 
  Sparkles, 
  LogOut, 
  Menu, 
  ShieldCheck,
  ChevronDown,
  Sun,
  Moon,
  X,
  LayoutDashboard,
  FileUp,
  MapPin,
  Settings,
  HardDrive,
  Rocket,
  CheckCircle2,
  Cloud
} from 'lucide-react';

export const Navbar = ({ onOpenAddModal }) => {
  const { user, logout } = useAuth();
  const { warranties, stats, searchTerm, setSearchTerm } = useWarranty();
  const { resolvedTheme, toggleThemeMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showStorageMenu, setShowStorageMenu] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showComingSoonModal, setShowComingSoonModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Warranties', path: '/warranties', icon: ShieldCheck, badge: stats.total },
    { label: 'Upload & Vault', path: '/upload', icon: FileUp, aiBadge: true },
    { label: 'Service Centers', path: '/service-centers', icon: MapPin },
    { label: 'Notifications', path: '/notifications', icon: Bell, comingSoonBadge: true },
  ];

  const handleNavClick = (e, item) => {
    if (item.path === '/notifications') {
      e.preventDefault();
      setShowComingSoonModal(true);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#041416]/80 border-b border-slate-200/80 dark:border-teal-900/30 backdrop-blur-xl transition-colors duration-200">
      
      {/* Mobile Search Overlay Input */}
      <AnimatePresence>
        {showMobileSearch && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute inset-0 z-50 bg-white dark:bg-[#041416] px-4 flex items-center gap-2 border-b border-slate-200 dark:border-neutral-800"
          >
            <Search className="w-4 h-4 text-slate-400 dark:text-neutral-500 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search warranties, serials, brands..."
              className="w-full py-2 text-sm bg-transparent text-slate-800 dark:text-neutral-200 placeholder-slate-400 dark:placeholder-neutral-500 focus:outline-none"
            />
            <button
              onClick={() => setShowMobileSearch(false)}
              className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        
        {/* Left Section: Brand Logo & Desktop Nav Links */}
        <div className="flex items-center gap-6 lg:gap-8">
          
          {/* Brand Logo */}
          <Link to="/dashboard" className="flex items-center gap-3 group shrink-0">
            <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-600 via-cyan-500 to-cyan-400 text-white shadow-lg shadow-teal-500/30 group-hover:scale-105 transition-transform duration-200">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  SmartWarranty
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-md border border-teal-500/20">
                  VAULT
                </span>
              </div>
              <p className="text-[10px] font-medium text-slate-500 dark:text-neutral-400">
                Intelligent Claim Vault
              </p>
            </div>
          </Link>

          {/* Desktop Nav Items */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={(e) => handleNavClick(e, item)}
                  className={({ isActive }) =>
                    `relative px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all duration-200 ${
                      isActive && !item.comingSoonBadge
                        ? 'bg-teal-500/10 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/30 shadow-sm'
                        : 'text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-teal-950/40'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>

                  {item.comingSoonBadge && (
                    <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-full border border-teal-500/20">
                      Soon
                    </span>
                  )}

                  {item.aiBadge && (
                    <span className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/25">
                      <Sparkles className="w-2.5 h-2.5" />
                      AI
                    </span>
                  )}

                  {item.badge && !item.aiBadge && !item.comingSoonBadge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-slate-200/80 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Right Section: Search, CTA, Storage, Theme, Profile */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* Search Input for Desktop */}
          <div className="hidden md:flex items-center relative w-48 xl:w-64">
            <Search className="absolute left-3 w-4 h-4 text-slate-400 dark:text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search warranties..."
              className="w-full pl-9 pr-7 py-1.5 text-xs bg-slate-100/90 dark:bg-neutral-900/90 border border-slate-200 dark:border-neutral-800 rounded-xl text-slate-800 dark:text-neutral-200 placeholder-slate-400 dark:placeholder-neutral-500 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Search Icon Button */}
          <button
            onClick={() => setShowMobileSearch(true)}
            className="p-2 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white rounded-xl md:hidden hover:bg-slate-100 dark:hover:bg-neutral-800/60 transition-colors"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Storage Meter Pill (Desktop & Tablet) */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => setShowStorageMenu(!showStorageMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-neutral-900/90 border border-slate-200 dark:border-neutral-800 text-slate-700 dark:text-neutral-300 hover:border-teal-500/40 transition-colors"
            >
              <HardDrive className="w-3.5 h-3.5 text-teal-500" />
              <span>{warranties.length}/50</span>
            </button>

            <AnimatePresence>
              {showStorageMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-64 p-4 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl z-50 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-neutral-200">
                    <span className="flex items-center gap-1.5">
                      <HardDrive className="w-4 h-4 text-teal-500" />
                      Vault Capacity
                    </span>
                    <span className="text-teal-600 dark:text-teal-400">{warranties.length} / 50</span>
                  </div>

                  <div className="w-full bg-slate-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-teal-600 to-cyan-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (warranties.length / 50) * 100)}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 leading-tight">
                    Cloud backup and OCR indexing enabled for all {warranties.length} documents.
                  </p>

                  <button
                    onClick={() => {
                      setShowStorageMenu(false);
                      setShowBackupModal(true);
                    }}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 text-xs font-semibold transition-colors border border-teal-500/20"
                  >
                    <span className="flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5" />
                      Cloud Data Backup
                    </span>
                    <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/20 rounded">
                      Soon
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quick Add Warranty CTA */}
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpenAddModal}
            className="btn-shine inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 text-white shadow-md shadow-teal-600/25 transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden xs:inline">Add Warranty</span>
          </motion.button>

          {/* Theme Switcher Toggle */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleThemeMode}
            className="icon-hover-pop p-2 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-teal-50 dark:hover:bg-teal-900/40 transition-colors"
            title={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-700" />
            )}
          </motion.button>

          {/* User Profile Menu */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-neutral-800/60 transition-colors"
            >
              <img
                src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={user?.name}
                className="w-8 h-8 rounded-lg object-cover ring-2 ring-teal-500/40"
              />
              <span className="hidden xl:inline-block text-xs font-semibold text-slate-700 dark:text-neutral-200 max-w-[90px] truncate">
                {user?.name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-neutral-400 hidden xl:block" />
            </motion.button>

            <AnimatePresence>
              {showProfileMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-60 py-2 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-2xl shadow-2xl z-50 max-w-[calc(100vw-2rem)]"
                >
                  <div className="px-4 py-2.5 border-b border-slate-100 dark:border-neutral-800">
                    <p className="text-sm font-semibold text-slate-800 dark:text-neutral-200">{user?.name}</p>
                    <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">{user?.email}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-teal-500/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 rounded-md">
                        {user?.accountType || 'Personal Plan'}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500 dark:text-neutral-400">
                        {warranties.length}/50 Vault
                      </span>
                    </div>
                  </div>

                  <Link
                    to="/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800/60"
                  >
                    <Settings className="w-4 h-4 text-slate-400 dark:text-neutral-400" />
                    Account Settings
                  </Link>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowBackupModal(true);
                    }}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800/60"
                  >
                    <span className="flex items-center gap-2.5">
                      <Cloud className="w-4 h-4 text-teal-500" />
                      Data Backup
                    </span>
                    <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/15 text-teal-600 dark:text-teal-400 rounded">
                      Soon
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors border-t border-slate-100 dark:border-neutral-800/80 mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white rounded-xl lg:hidden hover:bg-slate-100 dark:hover:bg-neutral-800/60 transition-colors ml-1"
            aria-label="Toggle Mobile Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-white/95 dark:bg-[#041416]/95 border-b border-slate-200 dark:border-teal-900/40 backdrop-blur-2xl overflow-hidden px-4 py-4 space-y-4 shadow-xl"
          >
            {/* Mobile Nav Links */}
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={(e) => handleNavClick(e, item)}
                    className={({ isActive }) =>
                      `flex items-center justify-between p-3 rounded-xl text-xs font-semibold transition-all ${
                        isActive && !item.comingSoonBadge
                          ? 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/30'
                          : 'bg-slate-100/70 dark:bg-neutral-900/60 text-slate-700 dark:text-neutral-300'
                      }`
                    }
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-teal-500" />
                      <span>{item.label}</span>
                    </div>

                    {item.comingSoonBadge && (
                      <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-teal-500/10 text-teal-600 dark:text-teal-400 rounded-full border border-teal-500/20">
                        Soon
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>

            {/* Mobile Vault Storage Bar */}
            <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-neutral-900/80 border border-slate-200 dark:border-neutral-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-neutral-300">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-teal-500" />
                  Vault Storage
                </span>
                <span>{warranties.length} / 50</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-teal-600 to-cyan-400 h-full rounded-full"
                  style={{ width: `${Math.min(100, (warranties.length / 50) * 100)}%` }}
                />
              </div>
            </div>

            {/* Mobile Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-neutral-800">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowBackupModal(true);
                }}
                className="flex items-center gap-2 text-xs font-semibold text-teal-600 dark:text-teal-400"
              >
                <Cloud className="w-4 h-4" />
                Data Backup (Soon)
              </button>

              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notifications Coming Soon Modal */}
      <AnimatePresence>
        {showComingSoonModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-[#081e21] border border-slate-200 dark:border-teal-500/30 rounded-3xl shadow-2xl p-6 sm:p-8 overflow-hidden text-center space-y-5"
            >
              <div className="absolute -top-20 -right-20 w-48 h-48 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />

              <button
                onClick={() => setShowComingSoonModal(false)}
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
                  Smart Notifications v2
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  We are building real-time WhatsApp alerts, SMS push reminders, and direct Google Calendar integration to notify you before any warranty expires!
                </p>
              </div>

              <div className="space-y-2 text-left bg-slate-50 dark:bg-neutral-900/60 p-4 rounded-2xl border border-slate-200/80 dark:border-neutral-800 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  <span>WhatsApp Expiry Reminders</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  <span>Automated Claim Assistance</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                  <span>Google & Apple Calendar Sync</span>
                </div>
              </div>

              <button
                onClick={() => setShowComingSoonModal(false)}
                className="w-full py-3 text-xs font-bold rounded-xl bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 text-white shadow-lg shadow-teal-600/30 transition-all"
              >
                Got It!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
                  We are building automated cloud sync & 1-click JSON vault backup export for SmartWarranty so your bills, receipts, and warranties can be safely exported and restored.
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
    </header>
  );
};
