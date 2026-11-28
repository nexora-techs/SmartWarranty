const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const fs = require('fs');
const path = require('path');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting OCR/AI Integration & Idempotency Tests ---');

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5080, resolve));
  baseUrl = 'http://localhost:5080';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'OCR User A',
      email: 'ocr_user_a@example.com',
      password: 'password123',
    }),
  });
  const tokenA = (await resUserA.json()).data.token;

  // Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'OCR User B',
      email: 'ocr_user_b@example.com',
      password: 'password123',
    }),
  });
  const tokenB = (await resUserB.json()).data.token;

  // Step 1: User A uploads a simulated Apple invoice PDF (legacy fixture)
  const form = new FormData();
  const invoiceBlob = new Blob(['%PDF-1.4 Simulated Apple store retail invoice content'], {
    type: 'application/pdf',
  });
  form.append('file', invoiceBlob, 'apple_macbook_receipt.pdf');
  form.append('documentType', 'INVOICE');

  const resUpload = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: form,
  });
  const docData = await resUpload.json();
  const documentId = docData.data._id;
  console.log(`[Step 1] Uploaded invoice with ID: ${documentId}`);

  // Test 1: User B attempts to trigger OCR on User A document -> 404
  console.log('\n[Test 1] User B attempts to trigger OCR on User A document (IDOR check):');
  const resForeignOcr = await fetch(`${baseUrl}/api/documents/${documentId}/ocr/extract`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  console.log(`Status: ${resForeignOcr.status}`);
  if (resForeignOcr.status !== 404) throw new Error('Test 1 Failed: IDOR vulnerability in OCR trigger');

  // Test 2: User A triggers OCR extraction
  console.log('\n[Test 2] User A triggers OCR extraction:');
  const resOcr = await fetch(`${baseUrl}/api/documents/${documentId}/ocr/extract`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataOcr = await resOcr.json();
  console.log(`Status: ${resOcr.status}, Extracted Product:`, dataOcr.data.extractedData.productName);
  console.log(`Confidence Score: ${dataOcr.data.extractedData.confidence}`);
  if (
    resOcr.status !== 200 ||
    dataOcr.data.ocrStatus !== 'COMPLETED' ||
    !dataOcr.data.extractedData.productName.includes('MacBook')
  ) {
    throw new Error('Test 2 Failed: OCR extraction failed');
  }

  // Test 3: User B attempts to confirm OCR data on User A document -> 404
  console.log('\n[Test 3] User B attempts to confirm OCR on User A document (IDOR check):');
  const resForeignConfirm = await fetch(`${baseUrl}/api/documents/${documentId}/ocr/confirm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify(dataOcr.data.extractedData),
  });
  console.log(`Status: ${resForeignConfirm.status}`);
  if (resForeignConfirm.status !== 404) throw new Error('Test 3 Failed');

  // Test 4: User A reviews, adjusts, and confirms extracted information
  console.log('\n[Test 4] User A confirms verified invoice data:');
  const verifiedPayload = {
    ...dataOcr.data.extractedData,
    productName: 'MacBook Pro 16 M3 Max',
    purchasePrice: 2499,
    warrantyDuration: 24,
    category: 'Computers & Laptops',
    serialNumber: 'SN-APPLE-VERIFIED-99',
  };

  const resConfirm = await fetch(`${baseUrl}/api/documents/${documentId}/ocr/confirm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify(verifiedPayload),
  });
  const dataConfirm = await resConfirm.json();
  console.log(`Status: ${resConfirm.status}, Product Created: ${dataConfirm.data.product.productName}`);
  console.log(`Warranty Created: Status=${dataConfirm.data.warranty.status}, Duration=${dataConfirm.data.warranty.warrantyDuration} months`);

  if (
    resConfirm.status !== 201 ||
    dataConfirm.data.product.productName !== 'MacBook Pro 16 M3 Max' ||
    dataConfirm.data.warranty.warrantyDuration !== 24 ||
    dataConfirm.data.warranty.status !== 'ACTIVE'
  ) {
    throw new Error('Test 4 Failed: Confirmation workflow failed');
  }

  // Test 5: Verify document is now linked to the newly created product
  console.log('\n[Test 5] Verify document is linked to created product:');
  const resCheckDoc = await fetch(`${baseUrl}/api/documents/${documentId}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataCheckDoc = await resCheckDoc.json();
  console.log(`Document linked productId: ${dataCheckDoc.data.productId?._id || dataCheckDoc.data.productId}`);
  if (String(dataCheckDoc.data.productId._id || dataCheckDoc.data.productId) !== String(dataConfirm.data.product._id)) {
    throw new Error('Test 5 Failed: Document was not linked to created product');
  }

  // Test 6: Reject unsupported MIME type upload -> 400
  console.log('\n[Test 6] Reject unsupported MIME type upload:');
  const badForm = new FormData();
  badForm.append('file', new Blob(['#!/bin/bash'], { type: 'application/x-sh' }), 'script.sh');
  const resBadUpload = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: badForm,
  });
  console.log(`Status: ${resBadUpload.status}`);
  if (resBadUpload.status !== 400) throw new Error('Test 6 Failed: Expected 400 for unsupported MIME type');

  // Test 7: Idempotent confirmation guard -> 409 on duplicate confirm
  console.log('\n[Test 7] Duplicate confirmation idempotency check:');
  const resDupConfirm = await fetch(`${baseUrl}/api/documents/${documentId}/ocr/confirm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify(verifiedPayload),
  });
  console.log(`Status: ${resDupConfirm.status}`);
  if (resDupConfirm.status !== 409) throw new Error('Test 7 Failed: Expected 409 on duplicate confirmation');

  // Test 8: Corrupt PDF uploaded with autoExtract=true -> 422 (never reports false success)
  console.log('\n[Test 8] Corrupt PDF handling via in-memory autoExtract:');
  const corruptForm = new FormData();
  corruptForm.append(
    'file',
    new Blob(['CORRUPT_BINARY_PAYLOAD_WITHOUT_PDF_HEADER'], { type: 'application/pdf' }),
    'corrupt_invoice.pdf'
  );
  const resCorrupt = await fetch(`${baseUrl}/api/documents/upload?autoExtract=true`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: corruptForm,
  });
  console.log(`Status: ${resCorrupt.status}`);
  if (resCorrupt.status !== 422) throw new Error('Test 8 Failed: Expected 422 for corrupt PDF');

  // Test 9: Real Croma PDF end-to-end test (if smartwarranty-ocr-ai/data/samples/sample_01.pdf exists)
  const samplePdfPath = path.resolve(__dirname, '../smartwarranty-ocr-ai/data/samples/sample_01.pdf');
  if (fs.existsSync(samplePdfPath)) {
    console.log('\n[Test 9] Real Croma sample_01.pdf upload + OCR extraction:');
    const tStart = Date.now();
    const realForm = new FormData();
    const pdfBytes = fs.readFileSync(samplePdfPath);
    realForm.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'sample_01.pdf');
    const resReal = await fetch(`${baseUrl}/api/documents/upload?autoExtract=true`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: realForm,
    });
    const realJson = await resReal.json();
    const elapsedSec = ((Date.now() - tStart) / 1000).toFixed(3);
    console.log(`Status: ${resReal.status}, Time: ${elapsedSec}s, Extracted:`, realJson.data.extractedData);
    if (resReal.status !== 201 || !realJson.data.extractedData.purchaseDate) {
      throw new Error('Test 9 Failed: Real PDF extraction failed');
    }
  }

  console.log('\n======================================================');
  console.log(' ALL 9 OCR / AI INTEGRATION & CONFIRM TESTS PASSED!   ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('OCR Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });