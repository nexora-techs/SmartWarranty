import React from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { StatusBadge, CategoryBadge } from '../common/Badge';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  FileText, 
  ExternalLink, 
  MapPin, 
  ShieldAlert, 
  Eye, 
  Trash2,
  Clock
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export const WarrantyCard = ({ warranty, onViewDetail, onEdit }) => {
  const { deleteWarranty, calculateWarrantyStatus } = useWarranty();

  const { expiryDateStr, daysLeft, computedStatus } = calculateWarrantyStatus(
    warranty.purchaseDate,
    warranty.warrantyPeriodMonths
  );

  const formattedPurchaseDate = warranty.purchaseDate 
    ? format(parseISO(warranty.purchaseDate), 'MMM dd, yyyy')
    : 'N/A';

  const formattedExpiryDate = expiryDateStr 
    ? format(parseISO(expiryDateStr), 'MMM dd, yyyy')
    : 'N/A';

  // Calculate percentage of warranty period completed
  const totalDays = Number(warranty.warrantyPeriodMonths || 12) * 30.4;
  const daysPassed = Math.max(0, totalDays - daysLeft);
  const progressPercent = Math.min(100, Math.max(0, (daysPassed / totalDays) * 100));

  return (
    <motion.div 
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.98 }}
      className="hover-glow group relative flex flex-col justify-between p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-500/50 transition-all duration-200 shadow-sm"
    >
      <div>
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span className="text-[11px] font-bold tracking-wide uppercase text-teal-600 dark:text-teal-400">
              {warranty.brand}
            </span>
            <h3 
              onClick={() => onViewDetail(warranty)}
              className="text-base font-bold text-slate-900 dark:text-slate-100 hover:text-teal-600 dark:hover:text-teal-300 transition-colors cursor-pointer line-clamp-1 group-hover:translate-x-0.5 transition-transform"
            >
              {warranty.productName}
            </h3>
          </div>
          <StatusBadge status={computedStatus} daysLeft={daysLeft} />
        </div>

        {/* Category & Serial Number */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <CategoryBadge category={warranty.category} />
          {warranty.serialNumber && (
            <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded truncate max-w-[150px]">
              S/N: {warranty.serialNumber}
            </span>
          )}
        </div>

        {/* Remaining Time Gauge */}
        <div className="mb-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/60">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              Remaining Time
            </span>
            <span className={`font-bold ${
              computedStatus === 'expired' ? 'text-rose-600 dark:text-rose-400' :
              computedStatus === 'expiring_soon' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
            }`}>
              {computedStatus === 'expired' ? 'Expired' : `${daysLeft} Days`}
            </span>
          </div>

          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${computedStatus === 'expired' ? 100 : progressPercent}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={`h-full rounded-full ${
                computedStatus === 'expired' ? 'bg-rose-500' :
                computedStatus === 'expiring_soon' ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-500 mt-2">
            <span>Bought: {formattedPurchaseDate}</span>
            <span>Expires: {formattedExpiryDate}</span>
          </div>
        </div>

        {/* Store & Price Details */}
        <div className="grid grid-cols-2 gap-2 text-xs mb-4">
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/40">
            <span className="text-[10px] text-slate-500 dark:text-slate-500 block">Retailer / Store</span>
            <span className="font-semibold text-slate-800 dark:text-slate-300 truncate block">
              {warranty.storeName || 'Online Store'}
            </span>
          </div>
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/40">
            <span className="text-[10px] text-slate-500 dark:text-slate-500 block">Original Price</span>
            <span className="font-semibold text-slate-900 dark:text-slate-200">
              ₹{Number(warranty.price || 0).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Card Action Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800/80">
        <button
          onClick={() => onViewDetail(warranty)}
          className="icon-hover-pop inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-500 dark:hover:text-teal-300 transition-colors group/btn"
        >
          <Eye className="w-3.5 h-3.5 group-hover/btn:scale-110 transition-transform" />
          <span>View Details</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(warranty)}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors active:scale-90"
            title="Edit Warranty"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            onClick={() => deleteWarranty(warranty.id)}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors active:scale-90"
            title="Delete Warranty"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};
