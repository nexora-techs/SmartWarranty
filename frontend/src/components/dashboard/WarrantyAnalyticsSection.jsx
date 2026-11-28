import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  PieChart,
  CalendarClock,
  Layers,
  Loader2,
  AlertOctagon,
  RefreshCw,
} from 'lucide-react';
import { useWarranty } from '../../context/WarrantyContext';
import { useAuth } from '../../context/AuthContext';
import { dashboardService } from '../../api/services';

export const WarrantyAnalyticsSection = () => {
  const { authVersion, isBackendConnected } = useAuth();
  const { warranties, stats, calculateWarrantyStatus } = useWarranty();
  const [backendData, setBackendData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isAuthenticatedMode = isBackendConnected || Boolean(localStorage.getItem('token'));

  const fetchDashboardAnalytics = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setBackendData(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await dashboardService.getDashboardSummary();
      if (res?.data) {
        setBackendData(res.data);
      } else {
        setBackendData(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard analytics from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardAnalytics();
  }, [fetchDashboardAnalytics, warranties.length, authVersion]);

  const analytics = useMemo(() => {
    // When authenticated, strictly use backend analytics data
    if (isAuthenticatedMode && backendData) {
      const total = backendData.summary?.totalWarranties ?? 0;
      const active = backendData.summary?.activeWarranties ?? 0;
      const expiringSoon = backendData.summary?.expiringSoon ?? 0;
      const expired = backendData.summary?.expiredWarranties ?? 0;
      const totalValue = backendData.summary?.totalAssetValue ?? 0;
      const categoryBreakdown = Array.isArray(backendData.analytics?.categoryBreakdown)
        ? backendData.analytics.categoryBreakdown
        : [];
      const expiryTimeline = backendData.analytics?.expiryTimeline || {
        expired: 0,
        within7Days: 0,
        within30Days: 0,
        within90Days: 0,
        beyond90Days: 0,
      };
      const activeRate = total > 0 ? Math.round(((active + expiringSoon) / total) * 100) : 0;

      return {
        total,
        active,
        expiringSoon,
        expired,
        totalValue,
        activeRate,
        categoryBreakdown,
        expiryTimeline,
        modeLabel: 'Live API (/api/dashboard)',
      };
    }

    // Local / Demo Mode fallback when unauthenticated
    const map = new Map();
    warranties.forEach((w) => {
      const cat = w.category || 'Other';
      const prev = map.get(cat) || { category: cat, count: 0, totalValue: 0 };
      prev.count += 1;
      prev.totalValue += Number(w.price || 0);
      map.set(cat, prev);
    });
    const categoryBreakdown = Array.from(map.values()).sort(
      (a, b) => b.totalValue - a.totalValue || b.count - a.count
    );

    const expiryTimeline = {
      expired: 0,
      within7Days: 0,
      within30Days: 0,
      within90Days: 0,
      beyond90Days: 0,
    };
    warranties.forEach((w) => {
      const { daysLeft } = calculateWarrantyStatus(
        w.purchaseDate,
        w.warrantyPeriodMonths
      );
      if (daysLeft <= 0) expiryTimeline.expired += 1;
      else if (daysLeft <= 7) expiryTimeline.within7Days += 1;
      else if (daysLeft <= 30) expiryTimeline.within30Days += 1;
      else if (daysLeft <= 90) expiryTimeline.within90Days += 1;
      else expiryTimeline.beyond90Days += 1;
    });

    const activeRate =
      stats.total > 0
        ? Math.round(((stats.active + stats.expiringSoon) / stats.total) * 100)
        : 0;

    return {
      total: stats.total,
      active: stats.active,
      expiringSoon: stats.expiringSoon,
      expired: stats.expired,
      totalValue: stats.totalValue,
      activeRate,
      categoryBreakdown,
      expiryTimeline,
      modeLabel: 'Local / Demo Mode',
    };
  }, [isAuthenticatedMode, backendData, stats, warranties, calculateWarrantyStatus]);

  // SVG Donut ring math (radius = 42, circumference = ~263.89)
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = analytics.total || 1;
  const activeLen = (analytics.active / safeTotal) * circumference;
  const expiringLen = (analytics.expiringSoon / safeTotal) * circumference;
  const expiredLen = (analytics.expired / safeTotal) * circumference;

  const timelineBuckets = [
    {
      label: '≤ 7 Days',
      count: analytics.expiryTimeline.within7Days,
      barClass: 'bg-rose-500',
      textClass: 'text-rose-600 dark:text-rose-400',
    },
    {
      label: '8–30 Days',
      count: analytics.expiryTimeline.within30Days,
      barClass: 'bg-amber-500',
      textClass: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: '31–90 Days',
      count: analytics.expiryTimeline.within90Days,
      barClass: 'bg-cyan-500',
      textClass: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      label: '> 90 Days',
      count: analytics.expiryTimeline.beyond90Days,
      barClass: 'bg-emerald-500',
      textClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Expired',
      count: analytics.expiryTimeline.expired,
      barClass: 'bg-slate-400 dark:bg-neutral-600',
      textClass: 'text-slate-600 dark:text-neutral-400',
    },
  ];

  const maxTimelineCount = Math.max(1, ...timelineBuckets.map((b) => b.count));
  const isEmpty =
    !loading &&
    !error &&
    analytics.total === 0 &&
    analytics.categoryBreakdown.length === 0;

  return (
    <section aria-label="Warranty Analytics" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">
            Vault Analytics &amp; Coverage Insights
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
            {analytics.modeLabel}
          </span>
          {isAuthenticatedMode && (
            <button
              onClick={fetchDashboardAnalytics}
              disabled={loading}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-neutral-300 bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 rounded-lg hover:bg-slate-50 dark:hover:bg-neutral-800 disabled:opacity-60 transition-colors"
              title="Refresh analytics"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {/* Error State (Authenticated Mode) */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={fetchDashboardAnalytics}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 rounded-xl transition-colors self-start sm:self-center"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !backendData ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-2 shadow-sm">
          <Loader2 className="w-6 h-6 animate-spin text-teal-500 mx-auto" />
          <p className="text-xs font-semibold text-slate-700 dark:text-neutral-200">
            Loading dashboard analytics...
          </p>
        </div>
      ) : isEmpty ? (
        /* Empty State */
        <div className="p-8 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 text-center space-y-2 shadow-sm">
          <BarChart3 className="w-7 h-7 text-teal-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
            No analytics data yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-md mx-auto">
            Add products and warranties to view status distribution, category asset values, and expiry timelines.
          </p>
        </div>
      ) : (
        /* 3 Responsive Charts Grid */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Chart 1: Warranty Status Distribution */}
          <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-teal-500" />
                Status Distribution
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                {analytics.total} total
              </span>
            </div>

            <div className="flex items-center justify-center gap-5 sm:gap-6 py-1">
              <div className="relative w-28 h-28 shrink-0">
                <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                  <circle
                    cx="55"
                    cy="55"
                    r={radius}
                    fill="none"
                    strokeWidth="12"
                    className="stroke-slate-100 dark:stroke-neutral-800"
                  />
                  {analytics.total > 0 && (
                    <>
                      <circle
                        cx="55"
                        cy="55"
                        r={radius}
                        fill="none"
                        strokeWidth="12"
                        strokeDasharray={`${activeLen} ${circumference}`}
                        strokeDashoffset={0}
                        className="stroke-emerald-500 transition-all duration-500"
                      />
                      <circle
                        cx="55"
                        cy="55"
                        r={radius}
                        fill="none"
                        strokeWidth="12"
                        strokeDasharray={`${expiringLen} ${circumference}`}
                        strokeDashoffset={-activeLen}
                        className="stroke-amber-500 transition-all duration-500"
                      />
                      <circle
                        cx="55"
                        cy="55"
                        r={radius}
                        fill="none"
                        strokeWidth="12"
                        strokeDasharray={`${expiredLen} ${circumference}`}
                        strokeDashoffset={-(activeLen + expiringLen)}
                        className="stroke-rose-500 transition-all duration-500"
                      />
                    </>
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-slate-900 dark:text-white">
                    {analytics.activeRate}%
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-neutral-400">
                    Covered
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-neutral-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    Active
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">{analytics.active}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-neutral-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    Expiring
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {analytics.expiringSoon}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-neutral-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                    Expired
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">{analytics.expired}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Chart 2: Product Count and Asset Value by Category */}
          <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-cyan-500" />
                Asset Value by Category
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                {analytics.categoryBreakdown.length} categories
              </span>
            </div>

            <div className="space-y-3">
              {analytics.categoryBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  No category records found.
                </p>
              ) : (
                analytics.categoryBreakdown.slice(0, 4).map((cat) => {
                  const pct =
                    analytics.totalValue > 0
                      ? Math.round((cat.totalValue / analytics.totalValue) * 100)
                      : 0;
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-neutral-200 truncate">
                          {cat.category} ({cat.count})
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white shrink-0">
                          ₹{Number(cat.totalValue || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-500"
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Chart 3: Warranty Expiry Timeline (7, 30, 90 days) */}
          <div className="p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-amber-500" />
                Expiry Horizon
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                7 / 30 / 90 Days
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 items-end h-28 pt-2">
              {timelineBuckets.map((bucket) => {
                const heightPct = Math.max(12, Math.round((bucket.count / maxTimelineCount) * 100));
                return (
                  <div
                    key={bucket.label}
                    className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                  >
                    <span className={`text-xs font-extrabold ${bucket.textClass}`}>
                      {bucket.count}
                    </span>
                    <div className="w-full flex-1 flex items-end bg-slate-100 dark:bg-neutral-800/70 rounded-lg overflow-hidden p-1">
                      <div
                        className={`w-full rounded-md ${bucket.barClass} transition-all duration-500`}
                        style={{ height: `${bucket.count === 0 ? 8 : heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-neutral-400 text-center leading-tight">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
