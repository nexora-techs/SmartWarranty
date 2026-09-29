import React from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { StatusBadge, CategoryBadge } from '../common/Badge';
import { Eye, Edit, Trash2, FileText } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export const WarrantyTableRow = ({ warranty, onViewDetail, onEdit }) => {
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

  return (
    <tr className="border-b border-slate-200 dark:border-slate-800/60 hover:bg-teal-50/70 dark:hover:bg-teal-950/30 transition-colors text-xs">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-600 dark:text-teal-400 font-bold text-xs shrink-0">
            {warranty.brand.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <span 
              onClick={() => onViewDetail(warranty)}
              className="font-bold text-slate-900 dark:text-slate-200 hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer block"
            >
              {warranty.productName}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              S/N: {warranty.serialNumber || 'N/A'}
            </span>
          </div>
        </div>
      </td>
      <td className="py-3 px-4">
        <CategoryBadge category={warranty.category} />
      </td>
      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
        {formattedPurchaseDate}
      </td>
      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
        {formattedExpiryDate}
      </td>
      <td className="py-3 px-4">
        <StatusBadge status={computedStatus} daysLeft={daysLeft} />
      </td>
      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-200">
        ₹{Number(warranty.price || 0).toLocaleString('en-IN')}
      </td>
      <td className="py-3 px-4 text-right">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => onViewDetail(warranty)}
            className="icon-hover-pop p-1.5 text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 rounded-lg transition-colors"
            title="View Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => onEdit(warranty)}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Edit Warranty"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => deleteWarranty(warranty.id)}
            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};
