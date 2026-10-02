import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPin, 
  Phone, 
  Mail, 
  Clock, 
  Star, 
  CheckCircle2, 
  ExternalLink,
  Navigation
} from 'lucide-react';

export const ServiceCenterCard = ({ center, onRequestBook }) => {
  const [showMapModal, setShowMapModal] = useState(false);

  return (
    <>
      <motion.div 
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        whileTap={{ scale: 0.98 }}
        className="hover-glow flex flex-col justify-between p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-400/60 dark:hover:border-teal-500/40 transition-all shadow-sm"
      >
        <div>
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                {center.brand} Authorized Center
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-1">{center.name}</h3>
            </div>
            
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{center.rating}</span>
            </div>
          </div>

          {/* Supported Categories */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {center.supportedCategories.map(cat => (
              <span key={cat} className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md">
                {cat}
              </span>
            ))}
          </div>

          {/* Info Details */}
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 mb-4">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{center.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              <span>{center.hours}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {center.phone && (
              <a
                href={`tel:${center.phone}`}
                className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors active:scale-90"
                title="Call Service Center"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
            {center.email && (
              <a
                href={`mailto:${center.email}`}
                className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors active:scale-90"
                title="Send Email"
              >
                <Mail className="w-4 h-4" />
              </a>
            )}
            <button
              onClick={() => setShowMapModal(true)}
              className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors active:scale-90"
              title="View Directions"
            >
              <Navigation className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </button>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onRequestBook(center)}
            className="btn-shine px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-xl transition-colors"
          >
            Book Visit
          </motion.button>
        </div>
      </motion.div>

      {/* Map Directions Modal */}
      {showMapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{center.name} Location</h3>
              <button onClick={() => setShowMapModal(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">✕</button>
            </div>
            
            <div className="h-64 w-full bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center relative overflow-hidden">
              <div className="text-center p-4 space-y-2">
                <MapPin className="w-8 h-8 text-rose-500 mx-auto animate-bounce" />
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{center.address}</p>
                <span className="text-[10px] text-slate-500 block">Coordinates: {center.latitude}, {center.longitude}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(center.address)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 rounded-xl hover:bg-teal-500 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open in Google Maps
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
