import fs from 'fs';
import path from 'path';
import Tesseract from 'tesseract.js';
import PDFParser from 'pdf2json';

import { extractDates } from './extractors/dateExtractor.js';
import { extractAmounts } from './extractors/amountExtractor.js';
import { extractWarranty } from './extractors/warrantyExtractor.js';
import { extractSellerAndProduct } from './extractors/productExtractor.js';

function extractTextFromPDF(pdfPath) {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, 1);
    pdfParser.on('pdfParser_dataError', (errData) => reject(errData.parserError));
    pdfParser.on('pdfParser_dataReady', () => {
      resolve({
        text: pdfParser.getRawTextContent(),
        confidence: 100
      });
    });
    pdfParser.loadPDF(pdfPath);
  });
}

async function extractTextFromImage(imagePath) {
  const ret = await Tesseract.recognize(imagePath, 'eng');
  return {
    text: ret.data.text,
    confidence: Math.round(ret.data.confidence)
  };
}

async function processDocument(relativeFilePath) {
  const resolvedPath = path.resolve(relativeFilePath);

  if (!fs.existsSync(resolvedPath)) {
    console.error(`\n❌ Error: File not found at: ${resolvedPath}`);
    return;
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const fileName = path.basename(resolvedPath);

  console.log(`\n==============================================`);
  console.log(`      SMARTWARRANTY DOCUMENT ENGINE           `);
  console.log(`==============================================`);
  console.log(`[1/3] Target File: ${fileName} (${ext.toUpperCase()})`);

  const startTime = Date.now();
  let rawText = '';
  let confidence = 0;

  if (ext === '.pdf') {
    const res = await extractTextFromPDF(resolvedPath);
    rawText = res.text;
    confidence = res.confidence;
  } else if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
    const res = await extractTextFromImage(resolvedPath);
    rawText = res.text;
    confidence = res.confidence;
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`[2/3] Text extracted in ${duration}s.`);

  console.log(`[3/3] Parsing Metadata & Business Fields...`);
  const dates = extractDates(rawText);
  const amounts = extractAmounts(rawText);
  const warranties = extractWarranty(rawText);
  const metadata = extractSellerAndProduct(rawText);

  const purchaseDate = dates.length > 0 ? dates[0].normalized_date : null;
  const warrantyMonths = warranties.length > 0 ? warranties[0].period_months : 12; // default to 12 months standard if extended

  let calculatedEndDate = null;
  if (purchaseDate && warrantyMonths) {
    const end = new Date(purchaseDate);
    end.setMonth(end.getMonth() + warrantyMonths);
    calculatedEndDate = end.toISOString().split('T')[0];
  }

  const payload = {
    source_document: fileName,
    execution_time_seconds: parseFloat(duration),
    overall_confidence: confidence,
    extracted_fields: {
      seller_name: metadata.seller,
      product_name: metadata.product_name,
      invoice_number: metadata.invoice_number,
      purchase_date: purchaseDate,
      total_amount: amounts.length > 0 ? amounts[0].value : null,
      warranty_period_months: warrantyMonths,
      calculated_expiry_date: calculatedEndDate
    },
    raw_candidates: {
      dates,
      amounts,
      warranties
    }
  };

  const baseName = path.parse(resolvedPath).name;
  const textOut = path.resolve('data', 'outputs', `${baseName}_raw.txt`);
  const jsonOut = path.resolve('data', 'outputs', `${baseName}_result.json`);

  fs.writeFileSync(textOut, rawText, 'utf-8');
  fs.writeFileSync(jsonOut, JSON.stringify(payload, null, 2), 'utf-8');

  console.log(`\n================ SUCCESS ================`);
  console.log(`JSON Result Saved: ${jsonOut}`);
  console.log(`\nExtracted Payload Preview:`);
  console.log(JSON.stringify(payload.extracted_fields, null, 2));
  console.log(`=========================================\n`);
}

let defaultTarget = 'data/samples/sample_01.pdf';
if (!fs.existsSync(defaultTarget)) {
  if (fs.existsSync('data/samples/sample_01.png')) defaultTarget = 'data/samples/sample_01.png';
  else if (fs.existsSync('data/samples/sample_01.jpg')) defaultTarget = 'data/samples/sample_01.jpg';
}

const targetFile = process.argv[2] || defaultTarget;
processDocument(targetFile);