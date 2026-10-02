import React from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Toast = () => {
  const { toastMessage } = useWarranty();

  if (!toastMessage) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0" />,
    warning: <AlertCircle className="w-5 h-5 text-amber-500 dark:text-amber-400 shrink-0" />,
    info: <Info className="w-5 h-5 text-teal-500 dark:text-teal-400 shrink-0" />,
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        className="fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-xl shadow-2xl backdrop-blur-md max-w-md"
      >
        {icons[toastMessage.type] || icons.success}
        <p className="text-sm font-medium">{toastMessage.message}</p>
      </motion.div>
    </AnimatePresence>
  );
};
