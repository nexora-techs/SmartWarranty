import React, { useState } from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { StatusBadge, CategoryBadge } from '../common/Badge';
import { ClaimModal } from './ClaimModal';
import { 
  X, 
  ShieldCheck, 
  Calendar, 
  IndianRupee, 
  MapPin, 
  Tag, 
  FileText, 
  ExternalLink,
  Download,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Share2,
  Trash2,
  Edit,
  ShieldAlert,
  Phone,
  Mail,
  Building,
  Copy,
  Check
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

export const WarrantyDetailModal = ({ warranty, isOpen, onClose, onEdit }) => {
  const { calculateWarrantyStatus } = useWarranty();
  const [copied, setCopied] = useState(false);
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);

  if (!isOpen || !warranty) return null;

  const { expiryDateStr, daysLeft, computedStatus } = calculateWarrantyStatus(
    warranty.purchaseDate,
    warranty.warrantyPeriodMonths
  );

  const formattedPurchaseDate = warranty.purchaseDate 
    ? format(parseISO(warranty.purchaseDate), 'MMMM dd, yyyy')
    : 'N/A';

  const formattedExpiryDate = expiryDateStr 
    ? format(parseISO(expiryDateStr), 'MMMM dd, yyyy')
    : 'N/A';

  const copySerial = () => {
    if (warranty.serialNumber) {
      navigator.clipboard.writeText(warranty.serialNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md overflow-y-auto">
        <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200 text-slate-900 dark:text-slate-100">
          
          {/* Top Banner Accent */}
          <div className={`h-3 w-full ${
            computedStatus === 'expired' ? 'bg-rose-500' :
            computedStatus === 'expiring_soon' ? 'bg-amber-400' : 'bg-emerald-400'
          }`} />

          {/* Modal Header */}
          <div className="flex items-start justify-between p-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  {warranty.brand}
                </span>
                <CategoryBadge category={warranty.category} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{warranty.productName}</h2>
              <div className="mt-2">
                <StatusBadge status={computedStatus} daysLeft={daysLeft} />
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
            {/* Key Grid Details */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  Purchase Date
                </span>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">{formattedPurchaseDate}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Expiry Date
                </span>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">{formattedExpiryDate}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 col-span-2 sm:col-span-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-1 font-medium">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Purchase Price
                </span>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                  ₹{Number(warranty.price || 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* Serial Number & Store */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Serial Number</span>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-slate-200">
                  {warranty.serialNumber || 'Not provided'}
                </span>
              </div>
              {warranty.serialNumber && (
                <button
                  onClick={copySerial}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Serial'}</span>
                </button>
              )}
            </div>

            {/* Notes & Coverage */}
            {warranty.notes && (
              <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-500/20">
                <h4 className="text-xs font-bold text-teal-700 dark:text-teal-300 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Coverage Terms & Notes
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{warranty.notes}</p>
              </div>
            )}

            {/* Invoice & Document Section */}
            <div>
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Uploaded Invoice & Warranty Card
              </h4>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                      {warranty.invoiceFileName || `${warranty.brand}_Bill_Invoice.pdf`}
                    </p>
                    <span className="text-[10px] text-slate-500">
                      Verified Document • Encrypted Vault Backup
                    </span>
                  </div>
                </div>

                <a
                  href={warranty.invoiceUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Bill</span>
                </a>
              </div>
            </div>

            {/* Attached Service Center */}
            {warranty.serviceCenter && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  Authorized Service Center
                </h4>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-slate-900 dark:text-slate-200">{warranty.serviceCenter.name}</p>
                  <p className="text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <Building className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    {warranty.serviceCenter.address}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-1">
                    {warranty.serviceCenter.phone && (
                      <a href={`tel:${warranty.serviceCenter.phone}`} className="text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {warranty.serviceCenter.phone}
                      </a>
                    )}
                    {warranty.serviceCenter.email && (
                      <a href={`mailto:${warranty.serviceCenter.email}`} className="text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {warranty.serviceCenter.email}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-between p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
            <button
              onClick={() => {
                onClose();
                onEdit(warranty);
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 rounded-xl transition-colors"
            >
              Edit Specs
            </button>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsClaimModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 rounded-xl shadow-lg shadow-emerald-600/20 transition-all"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>File Warranty Claim</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* File Claim Sub-Modal */}
      {isClaimModalOpen && (
        <ClaimModal
          warranty={warranty}
          isOpen={isClaimModalOpen}
          onClose={() => setIsClaimModalOpen(false)}
        />
      )}
    </>
  );
};
