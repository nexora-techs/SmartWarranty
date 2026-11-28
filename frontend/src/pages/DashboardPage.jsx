import React, { useState } from 'react';
import { useWarranty } from '../context/WarrantyContext';
import { useAuth } from '../context/AuthContext';
import { WarrantyCard } from '../components/warranties/WarrantyCard';
import { WarrantyDetailModal } from '../components/warranties/WarrantyDetailModal';
import { AddEditWarrantyModal } from '../components/warranties/AddEditWarrantyModal';
import { WarrantyAnalyticsSection } from '../components/dashboard/WarrantyAnalyticsSection';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  AlertTriangle, 
  Clock, 
  IndianRupee, 
  Sparkles, 
  Plus, 
  ArrowRight, 
  FileUp,
  MapPin,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';

export const DashboardPage = () => {
  const { user } = useAuth();
  const { warranties, stats, calculateWarrantyStatus } = useWarranty();
  const navigate = useNavigate();

  const [selectedWarranty, setSelectedWarranty] = useState(null);
  const [editingWarranty, setEditingWarranty] = useState(null);

  // Expiring soon items for urgent banner
  const expiringSoonItems = warranties.filter(w => {
    const { computedStatus } = calculateWarrantyStatus(w.purchaseDate, w.warrantyPeriodMonths);
    return computedStatus === 'expiring_soon';
  });

  const kpiCards = [
    {
      title: 'Total Tracked',
      value: stats.total,
      badge: `${stats.active} Active Warranties`,
      badgeColor: 'text-emerald-600 dark:text-emerald-400',
      icon: ShieldCheck,
      iconBg: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
      badgeIcon: CheckCircle2,
    },
    {
      title: 'Expiring in 30 Days',
      value: stats.expiringSoon,
      badge: 'Action recommended',
      badgeColor: 'text-amber-600 dark:text-amber-400/80',
      icon: AlertTriangle,
      iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      valueColor: 'text-amber-600 dark:text-amber-400',
    },
    {
      title: 'Expired Warranties',
      value: stats.expired,
      badge: 'Historical records kept',
      badgeColor: 'text-slate-400 dark:text-neutral-500',
      icon: Clock,
      iconBg: 'bg-slate-100 dark:bg-neutral-800 text-slate-500 dark:text-neutral-400 border-slate-200 dark:border-slate-800',
    },
    {
      title: 'Protected Asset Value',
      value: `₹${stats.totalValue.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`,
      badge: '100% Backed up',
      badgeColor: 'text-emerald-600 dark:text-emerald-400/80',
      icon: IndianRupee,
      iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      valueColor: 'text-emerald-600 dark:text-emerald-400',
      badgeIcon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 dark:from-neutral-900 dark:via-teal-950/50 dark:to-neutral-900 border border-slate-800 dark:border-neutral-800 relative overflow-hidden text-white shadow-md"
      >
        <div className="absolute right-0 top-0 w-80 h-80 bg-teal-600/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
        
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-extrabold text-white">
              Welcome back, {user?.name || 'Dhruvil'}! 👋
            </h1>
            <p className="text-xs md:text-sm text-slate-300 dark:text-neutral-400 mt-1">
              Your SmartWarranty vault is currently protecting <span className="text-teal-400 font-bold">{stats.total} products</span> valued at <span className="text-emerald-400 font-bold">₹{stats.totalValue.toLocaleString('en-IN')}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/upload')}
              className="btn-shine inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 rounded-xl shadow-lg shadow-teal-600/25 transition-all"
            >
              <FileUp className="w-4 h-4" />
              <span>Upload Bill Document</span>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          const BadgeIcon = card.badgeIcon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className="hover-glow p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 flex items-center justify-between shadow-sm cursor-default"
            >
              <div>
                <span className="text-xs text-slate-500 dark:text-neutral-400 font-medium block">{card.title}</span>
                <p className={`text-2xl font-black mt-1 ${card.valueColor || 'text-slate-900 dark:text-neutral-100'}`}>
                  {card.value}
                </p>
                <span className={`text-[11px] font-semibold mt-1 flex items-center gap-1 ${card.badgeColor}`}>
                  {BadgeIcon && <BadgeIcon className="w-3.5 h-3.5" />}
                  {card.badge}
                </span>
              </div>
              <div className={`p-3 rounded-2xl border ${card.iconBg}`}>
                <Icon className="w-6 h-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Urgent Expiry Warning Banner (If any expiring soon) */}
      {expiringSoonItems.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-800 dark:text-amber-300">
                {expiringSoonItems.length} Product Warranties Expiring Soon!
              </h3>
              <p className="text-xs text-slate-700 dark:text-neutral-300 mt-0.5">
                {expiringSoonItems.map(i => i.productName).join(', ')} warranty period ends within 30 days. File claims or extend coverage.
              </p>
            </div>
          </div>

          <Link
            to="/warranties"
            className="px-4 py-2 text-xs font-bold text-amber-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors shrink-0"
          >
            Review Expiring Warranties
          </Link>
        </motion.div>
      )}

      {/* NAT Analytics & Coverage Insights */}
      <WarrantyAnalyticsSection />

      {/* Main Grid: Recent Warranties & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Recent Warranties */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-neutral-100">Recent Protected Purchases</h2>
            <Link
              to="/warranties"
              className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 group"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {warranties.slice(0, 4).map(warranty => (
              <WarrantyCard
                key={warranty.id}
                warranty={warranty}
                onViewDetail={setSelectedWarranty}
                onEdit={setEditingWarranty}
              />
            ))}
          </div>
        </div>

        {/* Right: Quick Features Panel */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* AI Extractor Teaser Card */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="hover-glow p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-3 relative overflow-hidden shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Sparkles className="w-4 h-4 animate-spin-slow" />
                <span>AI Invoice Extractor</span>
              </div>
              <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/20">
                Coming Soon
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">
              Automatic Gemini AI extraction of purchase dates, prices, and warranty terms directly from uploaded bills is coming soon!
            </p>
            <button
              onClick={() => navigate('/upload')}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold text-slate-700 dark:text-neutral-300 bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 rounded-xl transition-all group"
            >
              <span>Preview Upcoming Feature</span>
              <ArrowRight className="w-4 h-4 text-slate-400 dark:text-neutral-400 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>

          {/* Service Centers Finder Shortcut */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="hover-glow p-5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-3 shadow-sm"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-teal-600 dark:text-teal-400">
              <MapPin className="w-4 h-4" />
              <span>Service Center Directory</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">
              Locate authorized repair hubs for Apple, Samsung, LG, Sony, Dyson, and Bosch in Vadodara, Gujarat.
            </p>
            <Link
              to="/service-centers"
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold text-slate-800 dark:text-neutral-200 bg-slate-100 dark:bg-neutral-800 hover:bg-slate-200 dark:hover:bg-neutral-700 rounded-xl transition-all group"
            >
              <span>Find Repair Center</span>
              <ArrowRight className="w-4 h-4 text-slate-400 dark:text-neutral-400 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>

        </div>

      </div>

      {/* Modals */}
      {selectedWarranty && (
        <WarrantyDetailModal
          warranty={selectedWarranty}
          isOpen={!!selectedWarranty}
          onClose={() => setSelectedWarranty(null)}
          onEdit={setEditingWarranty}
        />
      )}

      {editingWarranty && (
        <AddEditWarrantyModal
          initialData={editingWarranty}
          isOpen={!!editingWarranty}
          onClose={() => setEditingWarranty(null)}
        />
      )}
    </div>
  );
};
