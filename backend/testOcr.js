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
  const fs = require('fs');
  const path = require('path');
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