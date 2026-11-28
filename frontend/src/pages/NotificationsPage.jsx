import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Info,
  CheckCheck,
  RefreshCw,
  Trash2,
  ArrowLeft,
  Check,
  Clock,
  Loader2,
} from 'lucide-react';
import { useWarranty } from '../context/WarrantyContext';

const TYPE_META = {
  warning: {
    label: 'Expiring Soon',
    icon: AlertTriangle,
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
    iconBgClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  warranty_expiring: {
    label: 'Expiring Soon',
    icon: AlertTriangle,
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25',
    iconBgClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  warranty_expired: {
    label: 'Expired',
    icon: AlertOctagon,
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25',
    iconBgClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  },
  danger: {
    label: 'Expired',
    icon: AlertOctagon,
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/25',
    iconBgClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  },
  success: {
    label: 'Success',
    icon: CheckCircle2,
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    iconBgClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  service_update: {
    label: 'Service Update',
    icon: Info,
    badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
    iconBgClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
  },
  info: {
    label: 'System',
    icon: Info,
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/25',
    iconBgClass: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
  },
  system: {
    label: 'System',
    icon: Info,
    badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/25',
    iconBgClass: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
  },
};

export const NotificationsPage = () => {
  const {
    notifications,
    unreadNotificationCount,
    notificationsLoading,
    notificationsError,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    runReminderScan,
  } = useWarranty();

  const [activeFilter, setActiveFilter] = useState('all');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('token')) {
      refreshNotifications();
    }
  }, [refreshNotifications]);

  const unreadCount = unreadNotificationCount;

  const expiringCount = useMemo(
    () =>
      notifications.filter(
        (n) => n.type === 'warning' || n.type === 'warranty_expiring'
      ).length,
    [notifications]
  );

  const expiredCount = useMemo(
    () =>
      notifications.filter(
        (n) => n.type === 'danger' || n.type === 'warranty_expired'
      ).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (activeFilter === 'unread') return !n.read;
      if (activeFilter === 'expiring') {
        return n.type === 'warning' || n.type === 'warranty_expiring';
      }
      if (activeFilter === 'expired') {
        return n.type === 'danger' || n.type === 'warranty_expired';
      }
      if (activeFilter === 'system') {
        return (
          n.type !== 'warning' &&
          n.type !== 'warranty_expiring' &&
          n.type !== 'danger' &&
          n.type !== 'warranty_expired'
        );
      }
      return true;
    });
  }, [notifications, activeFilter]);

  const handleRunScan = async () => {
    setScanning(true);
    try {
      await runReminderScan();
    } finally {
      setScanning(false);
    }
  };

  const filterTabs = [
    { id: 'all', label: 'All', count: notifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
    { id: 'expiring', label: 'Expiring Soon', count: expiringCount },
    { id: 'expired', label: 'Expired', count: expiredCount },
    {
      id: 'system',
      label: 'System & Updates',
      count: notifications.length - expiringCount - expiredCount,
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            <span>Notifications & Alerts</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-extrabold bg-rose-500 text-white rounded-full">
                {unreadCount} Unread
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated warranty expiry warnings, expired alerts, and activity updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleRunScan}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 rounded-xl shadow-md shadow-teal-600/20 disabled:opacity-60 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
            <span>{scanning ? 'Scanning...' : 'Run Expiry Check'}</span>
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/25 rounded-xl transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Mark All Read</span>
            </button>
          )}

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              activeFilter === tab.id
                ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/40 shadow-sm'
                : 'bg-white dark:bg-neutral-900 text-slate-600 dark:text-neutral-400 border-slate-200 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-neutral-800/60'
            }`}
          >
            <span>{tab.label}</span>
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Error State */}
      {notificationsError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>{notificationsError}</span>
          </div>
          <button
            onClick={refreshNotifications}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 rounded-xl transition-colors self-start sm:self-center"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Notification List / Loading / Empty */}
      {notificationsLoading && notifications.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-3 shadow-sm">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
            Loading notifications...
          </h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Fetching your latest warranty alerts from SmartWarranty.
          </p>
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-3 shadow-sm">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
            <Bell className="w-6 h-6" />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
            No notifications in this view
          </h2>
          <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-md mx-auto">
            Click &ldquo;Run Expiry Check&rdquo; above to scan your tracked warranties for upcoming or past expirations.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notif, idx) => {
            const meta = TYPE_META[(notif.type || 'info').toLowerCase()] || TYPE_META.info;
            const Icon = meta.icon;

            return (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${
                  notif.read
                    ? 'bg-white/80 dark:bg-neutral-900/70 border-slate-200 dark:border-neutral-800'
                    : 'bg-white dark:bg-neutral-900 border-teal-500/40 ring-1 ring-teal-500/15'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`p-2.5 rounded-xl border shrink-0 ${meta.iconBgClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notif.read && (
                        <span
                          className="w-2 h-2 rounded-full bg-teal-500 shrink-0"
                          title="Unread"
                        />
                      )}
                      <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
                        {notif.title}
                      </h3>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed">
                      {notif.message}
                    </p>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-neutral-500 pt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{notif.date}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {!notif.read && (
                    <button
                      onClick={() => markNotificationRead(notif.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 bg-teal-500/10 hover:bg-teal-500/20 rounded-xl border border-teal-500/25 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}

                  <button
                    onClick={() => deleteNotification(notif.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-colors"
                    aria-label="Dismiss notification"
                    title="Dismiss"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
