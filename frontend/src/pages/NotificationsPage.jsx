import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Bell, 
  Rocket, 
  Sparkles, 
  MessageSquare, 
  Smartphone, 
  Calendar, 
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';

export const NotificationsPage = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto py-4">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Bell className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            Notifications & Alerts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time warranty expiry reminders & multi-channel alert engine.
          </p>
        </div>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-neutral-900 rounded-xl border border-slate-200 dark:border-neutral-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      {/* Main Coming Soon Banner */}
      <div className="p-8 md:p-12 rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 border border-slate-800 dark:border-teal-500/20 text-center space-y-6 relative overflow-hidden text-white shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 max-w-xl mx-auto space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white shadow-xl shadow-teal-500/30 animate-bounce">
            <Rocket className="w-8 h-8" />
          </div>

          <div>
            <span className="inline-block px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest bg-teal-500/20 text-teal-300 rounded-full border border-teal-500/30 mb-2">
              Coming Soon
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white">
              Smart Notification Hub v2
            </h2>
            <p className="text-xs md:text-sm text-slate-300 mt-2 leading-relaxed">
              We are enhancing SmartWarranty to deliver instant alerts directly where you need them — WhatsApp, SMS, push notifications, and automatic calendar sync before any warranty expires!
            </p>
          </div>

          {/* Feature Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-left">
            <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
              <div className="flex items-center gap-2 text-teal-400 font-bold text-xs">
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp Alerts</span>
              </div>
              <p className="text-[10px] text-slate-400">Direct reminders on WhatsApp before expiry.</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
                <Smartphone className="w-4 h-4" />
                <span>Push & SMS</span>
              </div>
              <p className="text-[10px] text-slate-400">Instant device notifications & SMS warnings.</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <Calendar className="w-4 h-4" />
                <span>Calendar Sync</span>
              </div>
              <p className="text-[10px] text-slate-400">Auto-add warranty expiry to Google/Apple calendar.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
