import React, { useState } from 'react';
import { AddEditWarrantyModal } from '../components/warranties/AddEditWarrantyModal';
import { documentService } from '../api/services';
import { useWarranty } from '../context/WarrantyContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileUp,
  Sparkles,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

export const UploadDocumentPage = () => {
  const navigate = useNavigate();
  const { showToast } = useWarranty();

  const [activeTab, setActiveTab] = useState('ai');
  const [dragOver, setDragOver] = useState(false);

  // Manual tab state
  const [manualFileName, setManualFileName] = useState('');
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  // AI OCR tab state
  const [selectedFile, setSelectedFile] = useState(null);
  const [ocrStage, setOcrStage] = useState('IDLE'); // IDLE | UPLOADING | EXTRACTING | READY | CONFIRMED | ERROR
  const [ocrError, setOcrError] = useState('');
  const [uploadedDocId, setUploadedDocId] = useState(null);
  const [extractedPreview, setExtractedPreview] = useState(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  const validateFile = (file) => {
    if (!file) return 'No file selected.';
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `Unsupported file type (${file.type || 'unknown'}). Allowed: PDF, JPG, PNG, WEBP.`;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'File exceeds the 10MB maximum upload limit.';
    }
    return null;
  };

  const handleSelectAiFile = (file) => {
    const validationError = validateFile(file);
    if (validationError) {
      setOcrError(validationError);
      setOcrStage('ERROR');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setOcrError('');
    setOcrStage('IDLE');
    setExtractedPreview(null);
    setUploadedDocId(null);
  };

  const handleRunOcrExtraction = async () => {
    if (!selectedFile) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setOcrError('Please log in to upload and extract invoices.');
      setOcrStage('ERROR');
      return;
    }

    try {
      setOcrError('');
      setOcrStage('UPLOADING');

      const uploadRes = await documentService.uploadDocument(selectedFile, {
        documentType: 'INVOICE',
      });
      const doc = uploadRes?.data || uploadRes;
      const docId = doc?._id;
      if (!docId) {
        throw new Error('Document upload succeeded but no document ID was returned.');
      }

      setUploadedDocId(docId);
      setOcrStage('EXTRACTING');

      const ocrRes = await documentService.triggerOcr(docId);
      const payload = ocrRes?.data || ocrRes;
      const extracted = payload?.extractedData;

      if (!extracted) {
        throw new Error('OCR completed without returning structured fields.');
      }

      setExtractedPreview({
        ...extracted,
        invoiceFileName: selectedFile.name,
        invoiceUrl: doc.fileUrl || '',
      });
      setOcrStage('READY');
      setIsConfirmModalOpen(true);
    } catch (err) {
      const serverMessage =
        err?.response?.data?.message || err?.message || 'Invoice extraction failed. Please try again.';
      setOcrError(serverMessage);
      setOcrStage('ERROR');
    }
  };

  const handleConfirmExtractedData = async (verifiedFormData) => {
    if (!uploadedDocId) return;

    try {
      await documentService.confirmOcrData(uploadedDocId, {
        productName: verifiedFormData.productName,
        brand: verifiedFormData.brand,
        category: verifiedFormData.category,
        modelNumber: verifiedFormData.modelNumber,
        serialNumber: verifiedFormData.serialNumber,
        purchaseDate: verifiedFormData.purchaseDate,
        price: Number(verifiedFormData.price || 0),
        purchasePrice: Number(verifiedFormData.price || 0),
        storeName: verifiedFormData.storeName,
        seller: verifiedFormData.storeName,
        warrantyPeriodMonths: Number(verifiedFormData.warrantyPeriodMonths || 12),
        warrantyDuration: Number(verifiedFormData.warrantyPeriodMonths || 12),
        notes: verifiedFormData.notes,
      });

      setOcrStage('CONFIRMED');
      showToast(`Verified & registered warranty for ${verifiedFormData.productName}!`);
      navigate('/warranties');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to confirm warranty.';
      setOcrError(msg);
      setOcrStage('ERROR');
      throw err;
    }
  };

  const handleResetAi = () => {
    setSelectedFile(null);
    setOcrStage('IDLE');
    setOcrError('');
    setExtractedPreview(null);
    setUploadedDocId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-neutral-100 flex items-center gap-2">
          <FileUp className="w-6 h-6 text-teal-600 dark:text-teal-400" />
          Document Upload & AI Invoice Extractor
        </h1>
        <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
          Upload an invoice PDF or image to extract warranty fields, verify details, and save to your vault.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 w-full sm:w-fit shadow-sm overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('ai')}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
            activeTab === 'ai'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-md'
              : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Invoice Extractor</span>
        </button>

        <button
          onClick={() => setActiveTab('manual')}
          className={`flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all shrink-0 ${
            activeTab === 'manual'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-500 text-white shadow-md'
              : 'text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <UploadCloud className="w-4 h-4" />
          <span>Manual Entry</span>
        </button>
      </div>

      {activeTab === 'ai' ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 md:p-8 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-6 shadow-sm"
        >
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files?.[0]) {
                handleSelectAiFile(e.dataTransfer.files[0]);
              }
            }}
            className={`p-6 sm:p-10 rounded-2xl border-2 border-dashed text-center transition-all ${
              dragOver
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/10'
                : 'border-slate-300 dark:border-neutral-800 hover:border-teal-400 bg-slate-50 dark:bg-neutral-950/60'
            }`}
          >
            <UploadCloud className="w-12 h-12 text-teal-600 dark:text-teal-400 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-200">
              Drop Tax Invoice or Receipt Here
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Supports Digital PDF, Scanned PDF, PNG, JPG, JPEG, WEBP (max 10MB)
            </p>

            <div className="mt-4 inline-block">
              <label className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-white bg-slate-200 dark:bg-neutral-800 hover:bg-slate-300 dark:hover:bg-neutral-700 rounded-xl cursor-pointer transition-colors inline-block">
                Select Invoice File
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleSelectAiFile(e.target.files[0])}
                />
              </label>
            </div>

            {selectedFile && (
              <div className="mt-4 p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-500/30 inline-flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
                <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>
                  {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              </div>
            )}
          </div>

          {/* Processing Status */}
          {(ocrStage === 'UPLOADING' || ocrStage === 'EXTRACTING') && (
            <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-500/30 flex items-center gap-3 text-xs text-teal-800 dark:text-teal-200">
              <Loader2 className="w-5 h-5 animate-spin text-teal-600 dark:text-teal-400 shrink-0" />
              <div>
                <p className="font-bold">
                  {ocrStage === 'UPLOADING'
                    ? 'Uploading invoice securely to server...'
                    : 'Running OCR & AI field extraction...'}
                </p>
                <p className="text-[11px] opacity-80">
                  Extracting product name, brand, purchase date, INR amount, and warranty period.
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {ocrStage === 'ERROR' && ocrError && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 flex items-start justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Extraction Could Not Complete</p>
                  <p className="mt-0.5">{ocrError}</p>
                </div>
              </div>
              <button
                onClick={handleResetAi}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-100 dark:bg-rose-900/50 hover:bg-rose-200 shrink-0"
              >
                Reset
              </button>
            </div>
          )}

          {/* Extracted Preview Summary */}
          {ocrStage === 'READY' && extractedPreview && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-emerald-900 dark:text-emerald-200">
                    Extraction Ready ({Math.round((extractedPreview.confidence || 0) * 100)}% Confidence)
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-300">
                    {extractedPreview.productName || 'Unnamed Product'} •{' '}
                    {extractedPreview.brand || 'Unknown Brand'} • ₹
                    {Number(extractedPreview.price || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsConfirmModalOpen(true)}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors"
              >
                Review & Confirm Details
              </button>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
            {selectedFile && (
              <button
                type="button"
                onClick={handleResetAi}
                disabled={ocrStage === 'UPLOADING' || ocrStage === 'EXTRACTING'}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 rounded-xl transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRunOcrExtraction}
              disabled={!selectedFile || ocrStage === 'UPLOADING' || ocrStage === 'EXTRACTING'}
              className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 disabled:opacity-50 rounded-xl shadow-lg shadow-teal-600/30 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {ocrStage === 'UPLOADING' || ocrStage === 'EXTRACTING'
                  ? 'Processing Invoice...'
                  : 'Extract Invoice Details'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 md:p-8 rounded-3xl bg-white dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800 space-y-6 shadow-sm"
        >
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files?.[0]) {
                setManualFileName(e.dataTransfer.files[0].name);
              }
            }}
            className={`p-6 sm:p-10 rounded-2xl border-2 border-dashed text-center transition-all ${
              dragOver
                ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/10'
                : 'border-slate-300 dark:border-neutral-800 hover:border-teal-400 bg-slate-50 dark:bg-neutral-950/60'
            }`}
          >
            <UploadCloud className="w-12 h-12 text-teal-600 dark:text-teal-400 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-neutral-200">
              Manual Warranty Registration
            </h3>
            <p className="text-xs text-slate-500 dark:text-neutral-400 mt-1">
              Attach a receipt filename and fill out the product & warranty form manually.
            </p>

            <div className="mt-4 inline-block">
              <label className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-white bg-slate-200 dark:bg-neutral-800 hover:bg-slate-300 dark:hover:bg-neutral-700 rounded-xl cursor-pointer transition-colors inline-block">
                Browse Local Files
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && setManualFileName(e.target.files[0].name)}
                />
              </label>
            </div>

            {manualFileName && (
              <div className="mt-4 p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-500/30 inline-flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
                <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Selected Document: {manualFileName}</span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-neutral-800">
            <button
              onClick={() => setIsManualModalOpen(true)}
              className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 rounded-xl shadow-lg shadow-teal-600/30 transition-all"
            >
              <span>Fill Product & Warranty Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {isConfirmModalOpen && extractedPreview && (
        <AddEditWarrantyModal
          isOpen={isConfirmModalOpen}
          onClose={() => setIsConfirmModalOpen(false)}
          initialData={extractedPreview}
          onConfirmOcr={handleConfirmExtractedData}
        />
      )}

      {isManualModalOpen && (
        <AddEditWarrantyModal
          isOpen={isManualModalOpen}
          onClose={() => setIsManualModalOpen(false)}
          initialData={manualFileName ? { invoiceFileName: manualFileName } : null}
        />
      )}
    </div>
  );
};