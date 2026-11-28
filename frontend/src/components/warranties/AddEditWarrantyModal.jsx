import React, { useState, useEffect } from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { X, ShieldCheck, Sparkles, UploadCloud } from 'lucide-react';
import { format } from 'date-fns';

export const PRODUCT_CATEGORIES = [
  'Electronics',
  'Home Appliances',
  'Computers & Laptops',
  'Mobile & Tablets',
  'Audio & Video',
  'Automotive',
  'Fitness & Sports',
  'Furniture',
  'Other',
];

export const AddEditWarrantyModal = ({
  isOpen,
  onClose,
  initialData = null,
  onConfirmOcr = null,
}) => {
  const { addWarranty, updateWarranty } = useWarranty();
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    productName: '',
    brand: '',
    category: 'Electronics',
    serialNumber: '',
    modelNumber: '',
    purchaseDate: format(new Date(), 'yyyy-MM-dd'),
    warrantyPeriodMonths: 12,
    price: '',
    storeName: '',
    invoiceNumber: '',
    invoiceFileName: '',
    notes: '',
  });

  useEffect(() => {
    if (initialData) {
      const normalizedCat = PRODUCT_CATEGORIES.includes(initialData.category)
        ? initialData.category
        : 'Other';

      setFormData({
        productName: initialData.productName || '',
        brand: initialData.brand || '',
        category: normalizedCat,
        serialNumber: initialData.serialNumber || '',
        modelNumber: initialData.modelNumber || '',
        purchaseDate: initialData.purchaseDate || format(new Date(), 'yyyy-MM-dd'),
        warrantyPeriodMonths: Number(initialData.warrantyPeriodMonths || initialData.warrantyDuration || 12),
        price: initialData.price !== null && initialData.price !== undefined ? initialData.price : '',
        storeName: initialData.storeName || initialData.seller || '',
        invoiceNumber: initialData.invoiceNumber || '',
        invoiceFileName: initialData.invoiceFileName || '',
        notes: initialData.notes || '',
      });
    }
  }, [initialData]);

  if (!isOpen) return null;

  const isOcrVerification = Boolean(onConfirmOcr);
  const isEditingExisting = Boolean(initialData && initialData.id && !isOcrVerification);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.productName || !formData.brand || submitting) return;

    setSubmitting(true);
    try {
      if (isOcrVerification) {
        await onConfirmOcr(formData);
      } else if (isEditingExisting) {
        await updateWarranty(initialData.id, formData);
      } else {
        await addWarranty(formData);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8 text-slate-900 dark:text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
              {isOcrVerification ? <Sparkles className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isOcrVerification
                  ? 'Verify Extracted Invoice Details'
                  : isEditingExisting
                    ? 'Edit Warranty Details'
                    : 'Register New Warranty'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isOcrVerification
                  ? 'Review and edit any missing or inaccurate fields before saving.'
                  : 'Keep your bills and warranty specs safely backed up.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Confidence Banner */}
        {isOcrVerification && initialData?.confidence !== undefined && (
          <div className="px-6 py-2.5 bg-teal-500/10 border-b border-teal-500/20 flex items-center justify-between text-xs">
            <span className="font-medium text-teal-700 dark:text-teal-300">
              OCR Extraction Confidence: <strong>{Math.round(initialData.confidence * 100)}%</strong>
              {initialData.invoiceNumber ? ` • Invoice #${initialData.invoiceNumber}` : ''}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Editable before saving
            </span>
          </div>
        )}

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Product Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                placeholder="e.g. MacBook Pro 16"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Brand / Manufacturer <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="e.g. Apple, Samsung, LG"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Serial Number
              </label>
              <input
                type="text"
                value={formData.serialNumber}
                onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                placeholder="e.g. C02G87KLMD6R"
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Purchase Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.purchaseDate}
                onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Warranty Period
              </label>
              <select
                value={formData.warrantyPeriodMonths}
                onChange={(e) => setFormData({ ...formData, warrantyPeriodMonths: Number(e.target.value) })}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              >
                <option value={6}>6 Months</option>
                <option value={12}>1 Year (12 Mo)</option>
                <option value={18}>18 Months</option>
                <option value={24}>2 Years (24 Mo)</option>
                <option value={36}>3 Years (36 Mo)</option>
                <option value={60}>5 Years (60 Mo)</option>
                <option value={120}>10 Years (120 Mo)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Price (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Retailer / Store Name
              </label>
              <input
                type="text"
                value={formData.storeName}
                onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                placeholder="e.g. Croma, Reliance Digital, Amazon"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Invoice File Attachment
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.invoiceFileName}
                  onChange={(e) => setFormData({ ...formData, invoiceFileName: e.target.value })}
                  placeholder="e.g. Receipt_2026.pdf"
                  className="w-full pl-8 pr-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                />
                <UploadCloud className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-2.5 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Coverage & Additional Notes
            </label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="e.g. Covered for screen damage & motor replacement..."
              className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-shine px-5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 disabled:opacity-50 rounded-xl shadow-lg shadow-teal-600/25 transition-all"
            >
              {submitting
                ? 'Saving...'
                : isOcrVerification
                  ? 'Confirm & Save Warranty'
                  : isEditingExisting
                    ? 'Save Changes'
                    : 'Register Warranty'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};