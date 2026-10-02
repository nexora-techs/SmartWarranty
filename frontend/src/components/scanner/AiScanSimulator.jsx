import React, { useState } from 'react';
import { useWarranty } from '../../context/WarrantyContext';
import { sampleAiInvoices } from '../../data/initialData';
import { 
  Sparkles, 
  UploadCloud, 
  CheckCircle2, 
  FileText, 
  ArrowRight, 
  RefreshCw,
  ScanLine,
  Zap,
  ShieldCheck,
  Building
} from 'lucide-react';
import { motion } from 'framer-motion';

export const AiScanSimulator = ({ onCompleteScan }) => {
  const { addWarranty } = useWarranty();
  const [selectedPreset, setSelectedPreset] = useState(sampleAiInvoices[0]);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStepText, setScanStepText] = useState('');
  const [extractedResult, setExtractedResult] = useState(null);

  const startScan = (preset = selectedPreset) => {
    setScanning(true);
    setScanProgress(10);
    setExtractedResult(null);
    setScanStepText('Analyzing document structure...');

    setTimeout(() => {
      setScanProgress(35);
      setScanStepText('Detecting store, line items & total amount...');
    }, 1000);

    setTimeout(() => {
      setScanProgress(70);
      setScanStepText('Extracting product name, brand & serial number...');
    }, 2000);

    setTimeout(() => {
      setScanProgress(95);
      setScanStepText('Parsing warranty terms & calculating expiry date...');
    }, 2800);

    setTimeout(() => {
      setScanProgress(100);
      setScanning(false);
      setExtractedResult(preset);
    }, 3500);
  };

  const handleConfirmAdd = () => {
    if (!extractedResult) return;
    addWarranty({
      productName: extractedResult.productName,
      brand: extractedResult.brand,
      category: extractedResult.category,
      serialNumber: extractedResult.serialNumber,
      purchaseDate: extractedResult.purchaseDate,
      warrantyPeriodMonths: extractedResult.warrantyPeriodMonths,
      price: extractedResult.price,
      storeName: extractedResult.storeName,
      invoiceFileName: extractedResult.filename,
      notes: `[AI Extracted] ${extractedResult.notes}`,
    });
    if (onCompleteScan) onCompleteScan();
  };

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-teal-900/60 via-slate-900 to-emerald-950/40 border border-teal-500/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              AI Powered Feature
            </div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white">
              Instant AI Invoice & Receipt Extractor
            </h2>
            <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
              Upload any bill, receipt, or invoice. SmartWarranty AI automatically scans the product details, purchase date, serial number, and warranty period in seconds!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Sample Presets:</span>
            {sampleAiInvoices.map((preset, idx) => (
              <button
                key={preset.name}
                onClick={() => {
                  setSelectedPreset(preset);
                  startScan(preset);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                  selectedPreset.name === preset.name
                    ? 'bg-teal-600 text-white border-teal-400 shadow-md'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                Sample #{idx + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Upload / Receipt Beam Card */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex-1 p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col justify-between relative overflow-hidden">
            <div>
              <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center justify-between">
                <span>Selected Document Preview</span>
                <span className="text-xs text-teal-400 font-normal">{selectedPreset.filename}</span>
              </h3>

              {/* Document Container with Scanning Laser Beam effect */}
              <div className="relative w-full h-80 rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between overflow-hidden shadow-inner">
                {/* Simulated Invoice Document Graphic */}
                <div className="space-y-3 opacity-90">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <Building className="w-5 h-5 text-teal-400" />
                      <span className="text-xs font-bold text-white uppercase tracking-wider">{selectedPreset.storeName}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">TAX INVOICE</span>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-300 font-mono">
                    <p><span className="text-slate-500">DATE:</span> {selectedPreset.purchaseDate}</p>
                    <p><span className="text-slate-500">ITEM:</span> {selectedPreset.productName}</p>
                    <p><span className="text-slate-500">SERIAL:</span> {selectedPreset.serialNumber}</p>
                    <p><span className="text-slate-500">WARRANTY:</span> {selectedPreset.warrantyPeriodMonths} MONTHS</p>
                    <p className="font-bold text-emerald-400"><span className="text-slate-500">TOTAL:</span> ₹{selectedPreset.price}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
                  <span>OCR Ready</span>
                  <span>100% Encrypted</span>
                </div>

                {/* Animated Scan Beam */}
                {scanning && (
                  <div 
                    className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] transition-all duration-300 animate-scan"
                  />
                )}
              </div>
            </div>

            {/* Scan Action Button */}
            <div className="mt-4">
              <button
                onClick={() => startScan(selectedPreset)}
                disabled={scanning}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 text-white font-bold text-xs shadow-lg shadow-teal-600/30 transition-all disabled:opacity-50"
              >
                {scanning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>AI Extracting Details ({scanProgress}%)...</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="w-4 h-4" />
                    <span>Run AI Extraction on Document</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Extracted Fields & Results Card */}
        <div className="lg:col-span-7">
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  AI Extracted Metadata
                </h3>
                {extractedResult && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Confidence: {extractedResult.confidence}
                  </span>
                )}
              </div>

              {scanning ? (
                <div className="py-16 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-400 flex items-center justify-center mx-auto">
                    <RefreshCw className="w-6 h-6 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">{scanStepText}</h4>
                    <p className="text-xs text-slate-400 mt-1">SmartWarranty Gemini AI is parsing bill parameters</p>
                  </div>
                  <div className="w-48 bg-slate-800 h-2 rounded-full mx-auto overflow-hidden">
                    <div className="bg-gradient-to-r from-teal-500 to-cyan-400 h-full transition-all duration-300" style={{ width: `${scanProgress}%` }} />
                  </div>
                </div>
              ) : extractedResult ? (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Extracted Product</span>
                      <span className="font-bold text-slate-100">{extractedResult.productName}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Brand / Manufacturer</span>
                      <span className="font-bold text-slate-100">{extractedResult.brand}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Serial Number</span>
                      <span className="font-bold font-mono text-teal-300">{extractedResult.serialNumber}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Purchase Date</span>
                      <span className="font-bold text-slate-100">{extractedResult.purchaseDate}</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Warranty Period</span>
                      <span className="font-bold text-emerald-400">{extractedResult.warrantyPeriodMonths} Months</span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <span className="text-[10px] text-slate-500 block">Total Amount Paid</span>
                      <span className="font-bold text-slate-100">₹{extractedResult.price}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-teal-950/20 border border-teal-500/20 text-xs">
                    <span className="font-semibold text-teal-300 block mb-0.5">AI Analysis Note:</span>
                    <p className="text-slate-400">{extractedResult.notes}</p>
                  </div>
                </div>
              ) : (
                <div className="py-16 text-center space-y-3">
                  <UploadCloud className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400">
                    Click <span className="font-semibold text-teal-400">Run AI Extraction</span> to scan the bill and automatically extract warranty data.
                  </p>
                </div>
              )}
            </div>

            {/* Confirmation CTA */}
            {extractedResult && !scanning && (
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">Ready to save to vault</span>
                <button
                  onClick={handleConfirmAdd}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-600/25 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save to SmartWarranty Vault</span>
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
