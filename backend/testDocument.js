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
  console.log('--- Starting Phase 5 Document Management & File Upload Tests ---');

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5059, resolve));
  baseUrl = 'http://localhost:5059';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Doc User A',
      email: 'doc_user_a@example.com',
      password: 'password123',
    }),
  });
  const tokenA = (await resUserA.json()).data.token;

  // Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Doc User B',
      email: 'doc_user_b@example.com',
      password: 'password123',
    }),
  });
  const tokenB = (await resUserB.json()).data.token;

  // User A creates a product
  const resProdA = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productName: 'Dell XPS 15',
      brand: 'Dell',
      category: 'Computers & Laptops',
      purchaseDate: '2026-02-01',
    }),
  });
  const prodA = (await resProdA.json()).data;

  // Test 1: Upload without authentication -> 401
  console.log('\n[Test 1] Upload without auth token:');
  const resNoAuth = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
  });
  console.log(`Status: ${resNoAuth.status}`);
  if (resNoAuth.status !== 401) throw new Error('Test 1 Failed');

  // Test 2: Upload without file -> 400
  console.log('\n[Test 2] Upload without file:');
  const emptyForm = new FormData();
  emptyForm.append('documentType', 'INVOICE');
  const resNoFile = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: emptyForm,
  });
  const dataNoFile = await resNoFile.json();
  console.log(`Status: ${resNoFile.status}, Response:`, dataNoFile);
  if (resNoFile.status !== 400) throw new Error('Test 2 Failed');

  // Test 3: Upload unsupported file type (e.g., text/plain) -> 400
  console.log('\n[Test 3] Upload unsupported file type:');
  const invalidForm = new FormData();
  const badFile = new Blob(['sample script file content'], { type: 'text/plain' });
  invalidForm.append('file', badFile, 'script.sh');
  const resBadType = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: invalidForm,
  });
  const dataBadType = await resBadType.json();
  console.log(`Status: ${resBadType.status}, Response:`, dataBadType);
  if (resBadType.status !== 400 || !dataBadType.message.includes('Unsupported file type')) {
    throw new Error('Test 3 Failed: Accepted unsupported file type');
  }

  // Test 4: User B attempts to attach upload to User A's product -> 404
  console.log('\n[Test 4] User B attempts to attach document to User A product:');
  const foreignForm = new FormData();
  const pdfBlob = new Blob(['%PDF-1.4 simulated pdf document data'], { type: 'application/pdf' });
  foreignForm.append('file', pdfBlob, 'invoice_dell.pdf');
  foreignForm.append('productId', prodA._id);
  const resForeign = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenB}` },
    body: foreignForm,
  });
  console.log(`Status: ${resForeign.status}`);
  if (resForeign.status !== 404) throw new Error('Test 4 Failed: Cross-user product linkage permitted');

  // Test 5: User A uploads valid PDF invoice
  console.log('\n[Test 5] User A uploads valid PDF invoice for Dell XPS:');
  const validForm = new FormData();
  const invoiceBlob = new Blob(['%PDF-1.4 official purchase invoice content'], { type: 'application/pdf' });
  validForm.append('file', invoiceBlob, 'dell_official_invoice.pdf');
  validForm.append('productId', prodA._id);
  validForm.append('documentType', 'INVOICE');

  const resUpload = await fetch(`${baseUrl}/api/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
    body: validForm,
  });
  const dataUpload = await resUpload.json();
  console.log(`Status: ${resUpload.status}, File URL: ${dataUpload.data.fileUrl}`);
  if (resUpload.status !== 201 || !dataUpload.data.fileUrl || dataUpload.data.ocrStatus !== 'PENDING') {
    throw new Error('Test 5 Failed');
  }
  const documentId = dataUpload.data._id;
  const fileKey = dataUpload.data.fileKey;

  // Test 6: Verify file exists on disk
  const filePath = path.join(__dirname, 'uploads', fileKey);
  if (!fs.existsSync(filePath)) {
    throw new Error('Uploaded file not found on disk');
  }
  console.log(`✔ File successfully written to disk at uploads/${fileKey}`);

  // Test 7: User A lists documents
  console.log('\n[Test 7] User A lists documents:');
  const resList = await fetch(`${baseUrl}/api/documents`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataList = await resList.json();
  console.log(`Status: ${resList.status}, Documents Count: ${dataList.count}`);
  if (resList.status !== 200 || dataList.count !== 1) throw new Error('Test 7 Failed');

  // Test 8: IDOR Check - User B attempts to access User A's document
  console.log('\n[Test 8] User B attempts to access User A document (IDOR Check):');
  const resIdorGet = await fetch(`${baseUrl}/api/documents/${documentId}`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  console.log(`Status: ${resIdorGet.status}`);
  if (resIdorGet.status !== 404) throw new Error('Test 8 Failed: IDOR vulnerability detected');

  // Test 9: User A deletes document
  console.log('\n[Test 9] User A deletes document:');
  const resDel = await fetch(`${baseUrl}/api/documents/${documentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataDel = await resDel.json();
  console.log(`Status: ${resDel.status}, Response:`, dataDel);
  if (resDel.status !== 200) throw new Error('Test 9 Failed');

  // Verify file removed from disk
  if (fs.existsSync(filePath)) {
    throw new Error('File was not removed from storage after delete API call');
  }
  console.log('✔ Physical file removed from storage successfully');

  console.log('\n======================================================');
  console.log(' ALL 9 DOCUMENT UPLOAD & STORAGE TESTS PASSED!       ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Document Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
