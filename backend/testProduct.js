const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 3 Product APIs & IDOR Authorization Tests ---');

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5057, resolve));
  baseUrl = 'http://localhost:5057';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Step 1: Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'User A',
      email: 'usera@example.com',
      password: 'password123',
    }),
  });
  const dataUserA = await resUserA.json();
  const tokenA = dataUserA.data.token;

  // Step 2: Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'User B',
      email: 'userb@example.com',
      password: 'password123',
    }),
  });
  const dataUserB = await resUserB.json();
  const tokenB = dataUserB.data.token;

  // Test 1: Access /api/products without token
  console.log('\n[Test 1] Access /api/products without token:');
  const resNoAuth = await fetch(`${baseUrl}/api/products`);
  const dataNoAuth = await resNoAuth.json();
  console.log(`Status: ${resNoAuth.status}, Response:`, dataNoAuth);
  if (resNoAuth.status !== 401) throw new Error('Test 1 Failed');

  // Test 2: User A creates Product 1
  console.log('\n[Test 2] User A creates Product 1 (MacBook Pro):');
  const resProd1 = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productName: 'MacBook Pro 16',
      brand: 'Apple',
      category: 'Computers & Laptops',
      modelNumber: 'M3-MAX',
      serialNumber: 'SN-APPLE-12345',
      purchaseDate: '2026-01-15',
      purchasePrice: 2499,
      seller: 'Apple Store Online',
      description: 'Primary work laptop',
    }),
  });
  const dataProd1 = await resProd1.json();
  console.log(`Status: ${resProd1.status}, Response:`, dataProd1);
  if (resProd1.status !== 201 || dataProd1.data.productName !== 'MacBook Pro 16') {
    throw new Error('Test 2 Failed');
  }
  const product1Id = dataProd1.data._id;

  // Test 3: User A creates Product 2
  console.log('\n[Test 3] User A creates Product 2 (Galaxy S24):');
  const resProd2 = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productName: 'Galaxy S24 Ultra',
      brand: 'Samsung',
      category: 'Mobile & Tablets',
      purchaseDate: '2026-02-10',
      purchasePrice: 1299,
      seller: 'Best Buy',
    }),
  });
  const dataProd2 = await resProd2.json();
  if (resProd2.status !== 201) throw new Error('Test 3 Failed');

  // Test 4: User B creates Product 3
  console.log('\n[Test 4] User B creates Product 3 (Sony Bravia):');
  const resProd3 = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      productName: 'Sony Bravia OLED TV',
      brand: 'Sony',
      category: 'Electronics',
      purchaseDate: '2026-03-01',
      purchasePrice: 1800,
    }),
  });
  const dataProd3 = await resProd3.json();
  if (resProd3.status !== 201) throw new Error('Test 4 Failed');

  // Test 5: User A lists products (Scoped ownership test)
  console.log('\n[Test 5] User A lists all products (expecting 2 products, NOT User B product):');
  const resListA = await fetch(`${baseUrl}/api/products`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataListA = await resListA.json();
  console.log(`Status: ${resListA.status}, Total count: ${dataListA.pagination.total}`);
  if (dataListA.pagination.total !== 2 || dataListA.data.length !== 2) {
    throw new Error('Test 5 Failed: Leaked foreign user products');
  }

  // Test 6: Search & Category filter
  console.log('\n[Test 6] Search for "MacBook":');
  const resSearch = await fetch(`${baseUrl}/api/products?search=MacBook`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataSearch = await resSearch.json();
  if (dataSearch.data.length !== 1 || dataSearch.data[0].productName !== 'MacBook Pro 16') {
    throw new Error('Test 6 Failed: Search filter failed');
  }

  // Test 7: IDOR Attack Prevention (User B tries to access/modify User A's Product 1)
  console.log('\n[Test 7] IDOR Prevention - User B attempts to access User A Product:');
  const resIdorGet = await fetch(`${baseUrl}/api/products/${product1Id}`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  const dataIdorGet = await resIdorGet.json();
  console.log(`GET /api/products/${product1Id} by User B -> Status: ${resIdorGet.status}`);
  if (resIdorGet.status !== 404) throw new Error('Test 7 Failed: IDOR vulnerability detected in GET');

  console.log('\n[Test 7b] IDOR Prevention - User B attempts to update User A Product:');
  const resIdorPut = await fetch(`${baseUrl}/api/products/${product1Id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({ productName: 'Hacked Product Name' }),
  });
  if (resIdorPut.status !== 404) throw new Error('Test 7b Failed: IDOR vulnerability detected in PUT');

  console.log('\n[Test 7c] IDOR Prevention - User B attempts to delete User A Product:');
  const resIdorDelete = await fetch(`${baseUrl}/api/products/${product1Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  if (resIdorDelete.status !== 404) throw new Error('Test 7c Failed: IDOR vulnerability detected in DELETE');

  // Test 8: User A updates Product 1
  console.log('\n[Test 8] User A legitimately updates Product 1:');
  const resUpdate = await fetch(`${baseUrl}/api/products/${product1Id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      purchasePrice: 2399,
      description: 'Upgraded work laptop with AppleCare',
    }),
  });
  const dataUpdate = await resUpdate.json();
  console.log(`Status: ${resUpdate.status}, Updated Price: ${dataUpdate.data.purchasePrice}`);
  if (resUpdate.status !== 200 || dataUpdate.data.purchasePrice !== 2399) {
    throw new Error('Test 8 Failed');
  }

  // Test 9: User A deletes Product 1
  console.log('\n[Test 9] User A deletes Product 1:');
  const resDelete = await fetch(`${baseUrl}/api/products/${product1Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataDelete = await resDelete.json();
  console.log(`Status: ${resDelete.status}, Response:`, dataDelete);
  if (resDelete.status !== 200 || dataDelete.success !== true) throw new Error('Test 9 Failed');

  // Verify deletion
  const resVerifyDelete = await fetch(`${baseUrl}/api/products/${product1Id}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  if (resVerifyDelete.status !== 404) throw new Error('Verification of deletion failed');

  // Test 10 (BUG-006 Regression): Deleting a product cascades warranties, services, notifications
  console.log('\n[Test 10] Cascade deletion when deleting a product (BUG-006 regression):');
  const resCascadeProd = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      productName: 'Cascade Test TV',
      brand: 'LG',
      category: 'Electronics',
      purchaseDate: '2026-01-01',
      purchasePrice: 50000,
    }),
  });
  const cascadeProdId = (await resCascadeProd.json()).data._id;

  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      productId: cascadeProdId,
      warrantyStartDate: '2026-01-01',
      warrantyDuration: 12,
    }),
  });

  await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({
      productId: cascadeProdId,
      serviceDate: '2026-02-01',
      serviceProvider: 'LG Care',
      serviceCost: 500,
    }),
  });

  const resCascadeDel = await fetch(`${baseUrl}/api/products/${cascadeProdId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const cascadeDelJson = await resCascadeDel.json();
  if (
    resCascadeDel.status !== 200 ||
    cascadeDelJson.data.deletedWarranties !== 1 ||
    cascadeDelJson.data.deletedServices !== 1
  ) {
    throw new Error(`Test 10 Failed: Cascade counts mismatch: ${JSON.stringify(cascadeDelJson)}`);
  }

  const resRemWar = await fetch(`${baseUrl}/api/warranties?productId=${cascadeProdId}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const remWarJson = await resRemWar.json();
  if (remWarJson.count !== 0) {
    throw new Error('Test 10 Failed: Orphaned warranty remained after product deletion');
  }
  console.log('✔ Cascade deletion of related warranty & service records verified!');

  console.log('\n======================================================');
  console.log(' ALL 10 PRODUCT CRUD & IDOR SECURITY TESTS PASSED!   ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Product Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
