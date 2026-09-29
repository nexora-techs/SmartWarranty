import React, { useState } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { Toast } from '../common/Toast';
import { AddEditWarrantyModal } from '../warranties/AddEditWarrantyModal';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';

export const MainLayout = ({ children }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#f3faf8] text-slate-900 dark:bg-[#041416] dark:text-teal-50 transition-colors duration-200 relative selection:bg-teal-500/20 selection:text-teal-600 dark:selection:text-teal-300">
      <Toast />

      {/* Modern Top Header Navigation */}
      <Navbar onOpenAddModal={() => setIsAddModalOpen(true)} />

      {/* Centered Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 md:py-8 space-y-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Modern Anchored Footer */}
      <Footer />

      {/* Mobile Floating Action Button (FAB) */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsAddModalOpen(true)}
        className="btn-shine fixed bottom-6 right-6 z-40 flex sm:hidden items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-2xl shadow-teal-600/50 border border-white/20 active:scale-95"
        aria-label="Add New Warranty"
      >
        <Plus className="w-7 h-7" />
      </motion.button>

      {/* Global Add Warranty Modal */}
      {isAddModalOpen && (
        <AddEditWarrantyModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}
    </div>
  );
};
