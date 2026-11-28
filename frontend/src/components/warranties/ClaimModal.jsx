import React, { useState } from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { X, ShieldAlert, CheckCircle2, FileText, Send } from 'lucide-react';

export const ClaimModal = ({ warranty, isOpen, onClose }) => {
  const { showToast } = useWarranty();
  const [issueType, setIssueType] = useState('Hardware Failure');
  const [description, setDescription] = useState('');
  const [preferredContact, setPreferredContact] = useState('Email');
  const [submitted, setSubmitted] = useState(false);
  const [ticketRef, setTicketRef] = useState('');

  if (!isOpen || !warranty) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const generatedTicket = `#CLM-${Math.floor(100000 + Math.random() * 900000)}`;
    setTicketRef(generatedTicket);
    setSubmitted(true);
    showToast(`Claim request for ${warranty.productName} submitted successfully! Reference Ticket: ${generatedTicket}`, 'success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Submit Warranty Claim</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{warranty.productName} ({warranty.brand})</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-slate-100">Claim File Submitted!</h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xs mx-auto">
              Your ticket reference <span className="font-mono text-teal-600 dark:text-teal-400">{ticketRef}</span> has been routed to {warranty.brand} Support along with your verified invoice.
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2 text-xs font-bold text-white bg-teal-600 rounded-xl"
            >
              Close Window
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Type of Defect / Issue</label>
              <select
                value={issueType}
                onChange={e => setIssueType(e.target.value)}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100"
              >
                <option value="Hardware Failure">Hardware / Component Failure</option>
                <option value="Display / Screen Defect">Display / Screen Defect</option>
                <option value="Power / Battery Issue">Power / Battery Issue</option>
                <option value="Accidental Damage (Covered)">Accidental Damage</option>
                <option value="Software / Firmware Lock">Software / Firmware Lock</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Issue Description</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe what happened, error code, or physical condition..."
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Attached Verified Invoice:</span>
              <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">{warranty.invoiceFileName || 'Invoice_Attached.pdf'}</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-600/20"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Claim to Service Center
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
