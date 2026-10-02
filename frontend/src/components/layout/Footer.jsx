import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="mt-auto border-t border-slate-200/80 dark:border-teal-900/30 bg-white/60 dark:bg-[#041416]/60 backdrop-blur-md transition-colors py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Brand & Tagline */}
        <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-600 to-cyan-400 text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="text-base font-bold text-slate-900 dark:text-white">
              SmartWarranty
            </span>
          </Link>
          <span className="hidden sm:inline text-slate-300 dark:text-neutral-700">•</span>
          <p className="text-xs text-slate-500 dark:text-neutral-400">
            Intelligent warranty tracking & AI claim vault.
          </p>
        </div>

        {/* Quick Nav Links */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-slate-600 dark:text-neutral-400">
          <Link to="/dashboard" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Dashboard
          </Link>
          <Link to="/warranties" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Warranties
          </Link>
          <Link to="/upload" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors inline-flex items-center gap-1">
            <span>AI Vault</span>
            <Sparkles className="w-3 h-3 text-amber-500" />
          </Link>
          <Link to="/service-centers" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Service Centers
          </Link>
          <Link to="/settings" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors">
            Settings
          </Link>
        </div>

        {/* System Status & Copyright */}
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-neutral-500">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-semibold text-[11px]">Vault Operational</span>
          </div>
          <span>© {new Date().getFullYear()}</span>
        </div>

      </div>
    </footer>
  );
};
