import React, { useState } from 'react';
import { AddEditWarrantyModal } from '../components/warranties/AddEditWarrantyModal';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FileUp, 
  Sparkles, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  Clock,
  ArrowRight,
  ShieldCheck,
  Zap,
  Lock
} from 'lucide-react';

export const UploadDocumentPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('manual'); // default 'manual'
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setUploadedFileName(e.dataTransfer.files[0].name);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
          <FileUp className="w-6 h-6 text-teal-600 dark:text-teal-400" />
          Document Upload & Vault Backup
        </h1>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
          Upload bills, purchase receipts, and warranty cards safely to your encrypted vault.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 w-full sm:w-fit shadow-sm overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('manual')}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
            activeTab === 'manual'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-md'
              : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <UploadCloud className="w-4 h-4" />
          <span>Upload & Register Warranty</span>
        </button>

        <button
          onClick={() => setActiveTab('ai')}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all relative shrink-0 ${
            activeTab === 'ai'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-md'
              : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          <span>AI Invoice Extractor</span>
          <span className="px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full border border-amber-500/30">
            Coming Soon
          </span>
        </button>
      </div>

      {/* Active Tab View */}
      {activeTab === 'ai' ? (
        /* Coming Soon Teaser View */
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 md:p-12 rounded-3xl bg-slate-900 dark:bg-gradient-to-br dark:from-neutral-900 dark:via-neutral-950 dark:to-teal-950/40 border border-slate-800 dark:border-teal-500/20 text-center space-y-6 relative overflow-hidden text-white shadow-sm"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold">
              <Clock className="w-4 h-4" />
              <span>Feature In Active Development</span>
            </div>

            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-teal-600 via-cyan-500 to-cyan-400 text-white flex items-center justify-center mx-auto shadow-xl shadow-teal-500/25 animate-pulse">
              <Sparkles className="w-8 h-8" />
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-white">
              AI Automatic Invoice Scanning is Coming Soon! 🚀
            </h2>

            <p className="text-xs md:text-sm text-neutral-300 leading-relaxed">
              We are building an intelligent OCR & Gemini AI engine that will automatically scan uploaded receipts, extract purchase dates, serial numbers, price, and warranty coverage periods in seconds.
            </p>

            {/* Upcoming Feature Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 text-left">
              <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
                <Zap className="w-4 h-4 text-amber-400" />
                <h4 className="text-xs font-bold text-neutral-200">1-Click Auto OCR</h4>
                <p className="text-[11px] text-neutral-400">Extracts fields from bills instantly.</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-bold text-neutral-200">Date Detection</h4>
                <p className="text-[11px] text-neutral-400">Calculates expiry date automatically.</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
                <Lock className="w-4 h-4 text-teal-400" />
                <h4 className="text-xs font-bold text-neutral-200">Secure Backup</h4>
                <p className="text-[11px] text-neutral-400">Encrypted document storage.</p>
              </div>
            </div>

            <div className="pt-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveTab('manual')}
                className="btn-shine inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 rounded-xl shadow-lg shadow-teal-600/30 transition-all"
              >
                <span>Use Manual Document Upload</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      ) : (
        /* Manual Document Upload View */
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 md:p-8 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-6 shadow-sm"
        >
          {/* File Drag and Drop Zone */}
          <motion.div
            whileHover={{ scale: 1.01 }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`p-6 sm:p-10 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
              dragOver
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/10 scale-[1.01]'
                : 'border-slate-300 dark:border-neutral-800 hover:border-teal-400 dark:hover:border-neutral-700 bg-slate-50 dark:bg-neutral-950/60'
            }`}
          >
            <UploadCloud className="w-12 h-12 text-teal-600 dark:text-teal-400 mx-auto mb-3 animate-bounce" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-200">
              Drag & Drop Invoice or Warranty Card Here
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Supports PDF, PNG, JPG, JPEG files (up to 25MB)
            </p>

            <div className="mt-4 inline-block">
              <label className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-white bg-slate-200 dark:bg-neutral-800 hover:bg-slate-300 dark:hover:bg-neutral-700 rounded-xl cursor-pointer transition-colors active:scale-95 inline-block">
                Browse Local Files
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && setUploadedFileName(e.target.files[0].name)}
                />
              </label>
            </div>

            {uploadedFileName && (
              <div className="mt-4 p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-500/30 inline-flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
                <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Selected Document: {uploadedFileName}</span>
              </div>
            )}
          </motion.div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsManualModalOpen(true)}
              className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 rounded-xl shadow-lg shadow-teal-600/30 transition-all"
            >
              <span>Fill Product & Warranty Details</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>
        </motion.div>
      )}

      {isManualModalOpen && (
        <AddEditWarrantyModal
          isOpen={isManualModalOpen}
          onClose={() => setIsManualModalOpen(false)}
        />
      )}
    </div>
  );
};
