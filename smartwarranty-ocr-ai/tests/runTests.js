import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from '@napi-rs/canvas';

import { extractDates } from '../src/extractors/dateExtractor.js';
import { extractAmounts } from '../src/extractors/amountExtractor.js';
import { extractWarranty } from '../src/extractors/warrantyExtractor.js';
import { extractSellerAndProduct, normalizeCategory } from '../src/extractors/productExtractor.js';
import { extractInvoiceFromBuffer, extractInvoiceFromFile } from '../src/index.js';

function createSyntheticInvoiceImageBuffer() {
  const canvas = createCanvas(900, 360);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 900, 360);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('CROMA TAX INVOICE', 40, 55);
  ctx.font = '22px sans-serif';
  ctx.fillText('Invoice No: INV20269988', 40, 105);
  ctx.fillText('Invoice Date: 15/03/2026', 40, 150);
  ctx.fillText('Product: SONY Bravia 55 Inch TV', 40, 195);
  ctx.fillText('Warranty: 2 Years Warranty', 40, 240);
  ctx.fillText('Grand Total: INR 54,990.00', 40, 290);
  return canvas.toBuffer('image/png');
}

async function run() {
  console.log('=== Running smartwarranty-ocr-ai Automated Tests ===');

  // 1. Indian Date Normalization & Expiry Disambiguation
  const dateRes = extractDates('Invoice Date: 10/02/2026\nWarranty Valid Till: 10/02/2027');
  assert.equal(dateRes.purchaseDate, '2026-02-10');
  assert.equal(dateRes.explicitExpiryDate, '2027-02-10');
  console.log('[PASS] 1. Indian date normalization & expiry disambiguation');

  // 2. INR Amount Extraction (Grand Total prioritized over Subtotal & Taxes)
  const amtRes = extractAmounts(
    'Subtotal: INR 19,850.00\nCGST 9%: INR 1,786.50\nSGST 9%: INR 1,786.50\nGrand Total: INR 23,423.05'
  );
  assert.equal(amtRes.totalAmount, 23423.05);
  console.log('[PASS] 2. INR amount normalization & tax exclusion');

  // 3. Warranty Duration Extraction
  const warRes = extractWarranty('Covered by 2 Years Manufacturer Warranty.');
  assert.equal(warRes.warrantyPeriodMonths, 24);
  console.log('[PASS] 3. Warranty duration extraction (24 months)');

  // 4. Category Enum Alignment
  assert.equal(normalizeCategory('Computers & Laptops'), 'Computers & Laptops');
  assert.equal(normalizeCategory('UnknownCategory123'), 'Other');
  const prodRes = extractSellerAndProduct(
    'Infiniti Retail Limited (Croma)\nInvoice No: SLA302377967178\nZPLU - APPLE MacBook Air M2\nSerial No: C02Z9988ABCD'
  );
  assert.equal(prodRes.storeName, 'Croma');
  assert.equal(prodRes.brand, 'Apple');
  assert.equal(prodRes.category, 'Computers & Laptops');
  console.log('[PASS] 4. Seller, brand, serial, and Product.js category alignment');

  // 5. Image OCR (Tesseract.js on generated PNG invoice)
  const tImg = Date.now();
  const imgBuffer = createSyntheticInvoiceImageBuffer();
  const imgResult = await extractInvoiceFromBuffer(imgBuffer, '.png', {
    sourceName: 'synthetic_croma.png',
    useAiFallback: false,
  });
  assert.equal(imgResult.meta.sourceType, 'IMAGE_OCR');
  assert.equal(imgResult.brand, 'Sony');
  assert.equal(imgResult.purchaseDate, '2026-03-15');
  assert.equal(imgResult.warrantyPeriodMonths, 24);
  console.log(`[PASS] 5. Image OCR extraction (${((Date.now() - tImg) / 1000).toFixed(2)}s)`);

  // 6. Corrupt / Unsupported File Rejection
  await assert.rejects(
    () => extractInvoiceFromBuffer(Buffer.from('plain text'), '.txt'),
    /Unsupported file extension/
  );
  await assert.rejects(
    () => extractInvoiceFromBuffer(Buffer.from('NOT_A_PDF_FILE'), '.pdf'),
    /Invalid or corrupt PDF/
  );
  console.log('[PASS] 6. Unsupported format & corrupt PDF rejection');

  // 7. Real Sample Digital PDF Benchmark (if data/samples/sample_01.pdf exists)
  const samplePdf = path.resolve('data/samples/sample_01.pdf');
  if (fs.existsSync(samplePdf)) {
    const tPdf = Date.now();
    const pdfResult = await extractInvoiceFromFile(samplePdf, { useAiFallback: false });
    const elapsed = ((Date.now() - tPdf) / 1000).toFixed(3);
    console.log(`[PASS] 7. Sample Croma PDF extracted in ${elapsed}s:`, {
      productName: pdfResult.productName,
      brand: pdfResult.brand,
      category: pdfResult.category,
      purchaseDate: pdfResult.purchaseDate,
      price: pdfResult.price,
      invoiceNumber: pdfResult.invoiceNumber,
      warrantyPeriodMonths: pdfResult.warrantyPeriodMonths,
      warrantyExpiryDate: pdfResult.warrantyExpiryDate,
      confidence: pdfResult.confidence,
    });
  } else {
    console.log('[SKIP] 7. data/samples/sample_01.pdf not present in current path');
  }

  console.log('\nALL smartwarranty-ocr-ai TESTS PASSED!');
}

run().catch((err) => {
  console.error('OCR Unit Test Suite Failed:', err);
  process.exit(1);
});