import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Tesseract from 'tesseract.js';
import PDFParser from 'pdf2json';

import { extractDates } from './extractors/dateExtractor.js';
import { extractAmounts } from './extractors/amountExtractor.js';
import { extractWarranty } from './extractors/warrantyExtractor.js';
import { extractSellerAndProduct, normalizeCategory } from './extractors/productExtractor.js';
import { enhanceWithGemini } from './ai/geminiFallback.js';

const SUPPORTED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);
const MAX_SCANNED_PDF_PAGES = 2;

function extractDigitalTextFromPdfBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, 1);
    pdfParser.on('pdfParser_dataError', (errData) => {
      reject(new Error(errData?.parserError?.message || 'Corrupt or unreadable PDF file'));
    });
    pdfParser.on('pdfParser_dataReady', () => {
      resolve(pdfParser.getRawTextContent() || '');
    });
    pdfParser.parseBuffer(buffer);
  });
}

/**
 * Secondary fast digital-text extractor using pdfjs-dist.
 * Handles valid digital PDFs whose XRef stream headers cause pdf2json to throw.
 */
async function extractDigitalTextWithPdfJs(buffer) {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
  });
  const pdfDoc = await loadingTask.promise;
  const allLines = [];

  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const content = await page.getTextContent();

    let currentY = null;
    let currentLine = [];

    for (const item of content.items) {
      if (!item.str) continue;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : currentY;
      if (currentY !== null && y !== null && Math.abs(y - currentY) > 3) {
        allLines.push(currentLine.join(' ').trim());
        currentLine = [];
      }
      currentY = y;
      currentLine.push(item.str);
    }
    if (currentLine.length > 0) {
      allLines.push(currentLine.join(' ').trim());
    }
  }

  return allLines.filter(Boolean).join('\n').trim();
}

/**
 * Renders PDF pages to PNG buffers using pdfjs-dist + @napi-rs/canvas and runs Tesseract OCR.
 * Used only when a PDF has no embedded digital text layer (scanned/image-based PDF).
 */
async function ocrScannedPdfBuffer(buffer) {
  let pdfjsLib;
  let canvasLib;
  try {
    pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    canvasLib = await import('@napi-rs/canvas');
  } catch (depErr) {
    const err = new Error(
      `Scanned PDF detected, but PDF-to-image renderer is unavailable (${depErr.message}). Please upload a PNG/JPG image of the invoice.`
    );
    err.code = 'SCANNED_PDF_UNSUPPORTED';
    throw err;
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
  });

  const pdfDoc = await loadingTask.promise;
  const pageCount = Math.min(pdfDoc.numPages || 1, MAX_SCANNED_PDF_PAGES);
  const pageTexts = [];
  let confidenceSum = 0;

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = canvasLib.createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const context = canvas.getContext('2d');

    await page.render({ canvasContext: context, viewport }).promise;
    const pngBuffer = canvas.toBuffer('image/png');

    const ocrResult = await Tesseract.recognize(pngBuffer, 'eng');
    pageTexts.push(ocrResult?.data?.text || '');
    confidenceSum += ocrResult?.data?.confidence || 0;
  }

  const combinedText = pageTexts.join('\n').trim();
  if (combinedText.replace(/\s+/g, '').length < 15) {
    const err = new Error(
      'Scanned PDF contained no readable text after OCR. Please upload a higher-resolution PNG or JPG image.'
    );
    err.code = 'SCANNED_PDF_UNSUPPORTED';
    throw err;
  }

  return {
    text: combinedText,
    confidence: Number(Math.max(0, Math.min(1, confidenceSum / pageCount / 100)).toFixed(2)),
    sourceType: 'SCANNED_PDF_OCR',
  };
}

async function extractTextFromPdfBuffer(buffer) {
  let rawText = '';
  let pdf2JsonError = null;

  try {
    rawText = await extractDigitalTextFromPdfBuffer(buffer);
  } catch (parseErr) {
    pdf2JsonError = parseErr;
    const header = buffer.subarray(0, 8).toString('latin1');
    if (!header.startsWith('%PDF-')) {
      throw new Error(`Invalid or corrupt PDF document: ${parseErr.message}`);
    }
  }

  // Fast digital text fallback via pdfjs-dist before engaging image rendering + Tesseract OCR
  if (rawText.replace(/\s+/g, '').length < 20) {
    try {
      rawText = await extractDigitalTextWithPdfJs(buffer);
    } catch (pdfJsErr) {
      if (pdf2JsonError) {
        throw new Error(`Invalid or corrupt PDF document: ${pdfJsErr.message}`);
      }
    }
  }

  if (rawText.replace(/\s+/g, '').length >= 20) {
    return {
      text: rawText,
      confidence: 0.98,
      sourceType: 'DIGITAL_PDF',
    };
  }

  // Digital text layer is empty/sparse -> render pages and run Tesseract OCR
  try {
    return await ocrScannedPdfBuffer(buffer);
  } catch (scannedErr) {
    if (scannedErr.code === 'SCANNED_PDF_UNSUPPORTED') {
      throw scannedErr;
    }
    const err = new Error(
      `Unable to extract text from scanned or corrupt PDF: ${scannedErr.message}`
    );
    err.code = 'SCANNED_PDF_UNSUPPORTED';
    throw err;
  }
}

async function extractTextFromImageBuffer(buffer) {
  try {
    const ret = await Tesseract.recognize(buffer, 'eng');
    const text = ret?.data?.text || '';
    const ocrConf = Math.max(0, Math.min(1, (ret?.data?.confidence || 0) / 100));

    if (text.replace(/\s+/g, '').length < 10) {
      throw new Error('Could not detect readable text in the uploaded image. Please upload a clearer photo.');
    }

    return {
      text,
      confidence: Number(ocrConf.toFixed(2)),
      sourceType: 'IMAGE_OCR',
    };
  } catch (err) {
    throw new Error(`Image OCR failed: ${err.message}`);
  }
}

function calculateExpiryDate(purchaseDateStr, warrantyMonths) {
  if (!purchaseDateStr || !warrantyMonths || warrantyMonths <= 0) return null;
  const start = new Date(`${purchaseDateStr}T00:00:00.000Z`);
  if (isNaN(start.getTime())) return null;
  start.setUTCMonth(start.getUTCMonth() + Number(warrantyMonths));
  return start.toISOString().split('T')[0];
}

function computeOverallConfidence(ocrConfidence, fields) {
  const trackedKeys = ['productName', 'brand', 'purchaseDate', 'price', 'storeName', 'invoiceNumber'];
  const presentCount = trackedKeys.filter(
    (k) => fields[k] !== null && fields[k] !== '' && fields[k] !== undefined
  ).length;
  const fieldCompleteness = presentCount / trackedKeys.length;
  const score = ocrConfidence * 0.45 + fieldCompleteness * 0.55;
  return Number(Math.max(0.1, Math.min(0.99, score)).toFixed(2));
}

/**
 * Primary in-memory extraction entry point (works directly with Multer memoryStorage req.file.buffer).
 * @param {Buffer} buffer - File contents buffer
 * @param {string} extension - File extension (e.g. '.pdf', '.png', '.jpg')
 * @param {Object} options - Optional { sourceName?: string, useAiFallback?: boolean }
 */
export async function extractInvoiceFromBuffer(buffer, extension = '.pdf', options = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Uploaded invoice buffer is empty or invalid.');
  }

  const safeExt = extension.startsWith('.') ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
  if (!SUPPORTED_EXTENSIONS.has(safeExt)) {
    throw new Error(`Unsupported file extension: ${safeExt}. Supported formats: PDF, PNG, JPG, JPEG, WEBP.`);
  }

  const startTime = Date.now();
  const extraction =
    safeExt === '.pdf'
      ? await extractTextFromPdfBuffer(buffer)
      : await extractTextFromImageBuffer(buffer);

  const rawText = extraction.text;

  // Step 1: Deterministic extraction
  const dateInfo = extractDates(rawText);
  const amountInfo = extractAmounts(rawText);
  const warrantyInfo = extractWarranty(rawText);
  const productInfo = extractSellerAndProduct(rawText);

  let merged = {
    productName: productInfo.productName || null,
    brand: productInfo.brand || null,
    category: normalizeCategory(productInfo.category),
    purchaseDate: dateInfo.purchaseDate || null,
    warrantyPeriodMonths: warrantyInfo.warrantyPeriodMonths ?? null,
    warrantyExpiryDate: null,
    price: amountInfo.totalAmount ?? null,
    serialNumber: productInfo.serialNumber || null,
    modelNumber: productInfo.modelNumber || null,
    storeName: productInfo.storeName || null,
    invoiceNumber: productInfo.invoiceNumber || null,
  };

  // Step 2: Optional Gemini AI fallback when core fields are missing
  const missingCoreField = !merged.productName || !merged.brand || !merged.purchaseDate || merged.price === null;
  let aiAssisted = false;

  if (options.useAiFallback !== false && missingCoreField && process.env.GEMINI_API_KEY) {
    const aiFields = await enhanceWithGemini(rawText, merged);
    if (aiFields) {
      aiAssisted = true;
      merged = {
        productName: merged.productName || aiFields.productName || null,
        brand: merged.brand || aiFields.brand || null,
        category: merged.category !== 'Other' ? merged.category : normalizeCategory(aiFields.category),
        purchaseDate: merged.purchaseDate || aiFields.purchaseDate || null,
        warrantyPeriodMonths: merged.warrantyPeriodMonths ?? aiFields.warrantyPeriodMonths ?? null,
        warrantyExpiryDate: null,
        price: merged.price ?? aiFields.price ?? null,
        serialNumber: merged.serialNumber || aiFields.serialNumber || null,
        modelNumber: merged.modelNumber || aiFields.modelNumber || null,
        storeName: merged.storeName || aiFields.storeName || null,
        invoiceNumber: merged.invoiceNumber || aiFields.invoiceNumber || null,
      };
    }
  }

  // Step 3: Expiry calculation only when purchaseDate and warrantyPeriodMonths are present
  if (dateInfo.explicitExpiryDate) {
    merged.warrantyExpiryDate = dateInfo.explicitExpiryDate;
  } else if (merged.purchaseDate && merged.warrantyPeriodMonths) {
    merged.warrantyExpiryDate = calculateExpiryDate(merged.purchaseDate, merged.warrantyPeriodMonths);
  }

  const confidence = computeOverallConfidence(extraction.confidence, merged);
  const executionTimeSeconds = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return {
    ...merged,
    confidence,
    meta: {
      sourceDocument: options.sourceName || `invoice${safeExt}`,
      sourceType: extraction.sourceType,
      ocrConfidence: extraction.confidence,
      aiAssisted,
      executionTimeSeconds,
      rawTextPreview: rawText.slice(0, 1000),
      candidates: {
        dates: dateInfo.candidates,
        amounts: amountInfo.candidates,
        warranties: warrantyInfo.candidates,
      },
    },
  };
}

/**
 * Convenience wrapper for extracting from a file path on disk (CLI & file tests).
 */
export async function extractInvoiceFromFile(filePath, options = {}) {
  const resolvedPath = path.resolve(filePath);
  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Invoice file not found at: ${resolvedPath}`);
  }
  const buffer = await fs.promises.readFile(resolvedPath);
  const ext = path.extname(resolvedPath).toLowerCase();
  return extractInvoiceFromBuffer(buffer, ext, {
    ...options,
    sourceName: path.basename(resolvedPath),
  });
}

// CLI execution when run directly: `node src/index.js data/samples/sample_01.pdf`
const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isDirectRun) {
  (async () => {
    let defaultTarget = 'data/samples/sample_01.pdf';
    if (!fs.existsSync(defaultTarget)) {
      if (fs.existsSync('data/samples/sample_01.png')) defaultTarget = 'data/samples/sample_01.png';
      else if (fs.existsSync('data/samples/sample_01.jpg')) defaultTarget = 'data/samples/sample_01.jpg';
    }

    const targetFile = process.argv[2] || defaultTarget;
    try {
      const result = await extractInvoiceFromFile(targetFile);
      const outDir = path.resolve('data', 'outputs');
      if (fs.existsSync(outDir)) {
        const baseName = path.parse(targetFile).name;
        fs.writeFileSync(path.join(outDir, `${baseName}_result.json`), JSON.stringify(result, null, 2), 'utf-8');
      }
      console.log(JSON.stringify(result, null, 2));
    } catch (err) {
      console.error(`OCR Extraction Error: ${err.message}`);
      process.exitCode = 1;
    }
  })();
}