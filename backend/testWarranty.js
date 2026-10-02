const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');
const {
  calculateEndDate,
  getDaysRemaining,
  determineWarrantyStatus,
} = require('./src/utils/dateUtils');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 4 Warranty & Expiry Calculation Tests ---');

  // Unit tests for date utilities
  console.log('\n[Unit Tests] Validating Date Utility Functions:');
  const baseStart = new Date('2026-01-01');
  const computedEnd = calculateEndDate(baseStart, 12);
  if (computedEnd.getFullYear() !== 2027 || computedEnd.getMonth() !== 0) {
    throw new Error('calculateEndDate failed');
  }
  console.log('✔ calculateEndDate accurately computed +12 months');

  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 10);
  if (determineWarrantyStatus(pastDate) !== 'EXPIRED') {
    throw new Error('determineWarrantyStatus failed for expired date');
  }
  console.log('✔ determineWarrantyStatus accurately detected EXPIRED');

  const soonDate = new Date();
  soonDate.setDate(soonDate.getDate() + 15);
  if (determineWarrantyStatus(soonDate) !== 'EXPIRING_SOON') {
    throw new Error('determineWarrantyStatus failed for expiring soon date');
  }
  console.log('✔ determineWarrantyStatus accurately detected EXPIRING_SOON');

  const futureDate = new Date();
  futureDate.setFullYear(futureDate.getFullYear() + 2);
  if (determineWarrantyStatus(futureDate) !== 'ACTIVE') {
    throw new Error('determineWarrantyStatus failed for active date');
  }
  console.log('✔ determineWarrantyStatus accurately detected ACTIVE');

  // Server integration tests
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('\n[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5058, resolve));
  baseUrl = 'http://localhost:5058';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'User A',
      email: 'warranty_user_a@example.com',
      password: 'password123',
    }),
  });
  const dataUserA = await resUserA.json();
  const tokenA = dataUserA.data.token;

  // Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'User B',
      email: 'warranty_user_b@example.com',
      password: 'password123',
    }),
  });
  const dataUserB = await resUserB.json();
  const tokenB = dataUserB.data.token;

  // User A creates a product
  const resProdA = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productName: 'Sony WH-1000XM5',
      brand: 'Sony',
      category: 'Audio & Video',
      purchaseDate: new Date().toISOString(),
      purchasePrice: 399,
    }),
  });
  const prodA = (await resProdA.json()).data;

  // Test 1: User B attempts to create warranty on User A's product -> Rejected
  console.log('\n[Test 1] User B attempts to attach warranty to User A product (Ownership check):');
  const resForeignAttach = await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      warrantyStartDate: new Date().toISOString(),
      warrantyDuration: 12,
    }),
  });
  console.log(`Status: ${resForeignAttach.status}`);
  if (resForeignAttach.status !== 404) throw new Error('Test 1 Failed: Allowed attaching to foreign product');

  // Test 2: User A creates ACTIVE warranty
  console.log('\n[Test 2] User A creates ACTIVE warranty:');
  const resActive = await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      warrantyStartDate: new Date().toISOString(),
      warrantyDuration: 24, // 2 years
    }),
  });
  const dataActive = await resActive.json();
  console.log(`Status: ${resActive.status}, Warranty Status: ${dataActive.data.status}`);
  if (resActive.status !== 201 || dataActive.data.status !== 'ACTIVE') {
    throw new Error('Test 2 Failed');
  }
  const activeWarrantyId = dataActive.data._id;

  // Test 3: User A creates EXPIRING_SOON warranty
  console.log('\n[Test 3] User A creates EXPIRING_SOON warranty (15 days remaining):');
  const expiringEndDate = new Date();
  expiringEndDate.setDate(expiringEndDate.getDate() + 15);
  const expiringStartDate = new Date(expiringEndDate);
  expiringStartDate.setFullYear(expiringStartDate.getFullYear() - 1);

  const resExpiring = await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      warrantyStartDate: expiringStartDate.toISOString(),
      warrantyEndDate: expiringEndDate.toISOString(),
    }),
  });
  const dataExpiring = await resExpiring.json();
  console.log(`Status: ${resExpiring.status}, Warranty Status: ${dataExpiring.data.status}`);
  if (resExpiring.status !== 201 || dataExpiring.data.status !== 'EXPIRING_SOON') {
    throw new Error('Test 3 Failed');
  }

  // Test 4: Frontend tampering check (Client tries to pass status: 'ACTIVE' on expired warranty)
  console.log('\n[Test 4] Client attempts to pass fake status "ACTIVE" on an expired date:');
  const expiredEndDate = new Date();
  expiredEndDate.setMonth(expiredEndDate.getMonth() - 2); // 2 months expired
  const expiredStartDate = new Date(expiredEndDate);
  expiredStartDate.setFullYear(expiredStartDate.getFullYear() - 1);

  const resTamper = await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      warrantyStartDate: expiredStartDate.toISOString(),
      warrantyEndDate: expiredEndDate.toISOString(),
      status: 'ACTIVE', // Attempting to trick the server
    }),
  });
  const dataTamper = await resTamper.json();
  console.log(`Server assigned status: ${dataTamper.data.status} (Client sent 'ACTIVE')`);
  if (dataTamper.data.status !== 'EXPIRED') {
    throw new Error('Test 4 Failed: Server accepted tampered client status');
  }

  // Test 5: Filtering by status (active, expiring, expired)
  console.log('\n[Test 5] Querying ?status=active:');
  const resQueryActive = await fetch(`${baseUrl}/api/warranties?status=active`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataQueryActive = await resQueryActive.json();
  console.log(`Count of active warranties: ${dataQueryActive.data.length}`);
  if (dataQueryActive.data.length !== 1 || dataQueryActive.data[0].status !== 'ACTIVE') {
    throw new Error('Test 5 Failed: Active filter failed');
  }

  console.log('\n[Test 5b] Querying ?status=expiring:');
  const resQueryExpiring = await fetch(`${baseUrl}/api/warranties?status=expiring`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataQueryExpiring = await resQueryExpiring.json();
  console.log(`Count of expiring warranties: ${dataQueryExpiring.data.length}`);
  if (dataQueryExpiring.data.length !== 1 || dataQueryExpiring.data[0].status !== 'EXPIRING_SOON') {
    throw new Error('Test 5b Failed: Expiring filter failed');
  }

  // Test 6: IDOR Protection on Warranty
  console.log('\n[Test 6] IDOR Prevention - User B attempts to access User A Warranty:');
  const resIdor = await fetch(`${baseUrl}/api/warranties/${activeWarrantyId}`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  console.log(`GET /api/warranties/${activeWarrantyId} by User B -> Status: ${resIdor.status}`);
  if (resIdor.status !== 404) throw new Error('Test 6 Failed: IDOR vulnerability detected in Warranty');

  // Test 7: Update and Delete Warranty
  console.log('\n[Test 7] User A updates and deletes warranty:');
  const resUpdate = await fetch(`${baseUrl}/api/warranties/${activeWarrantyId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ notes: 'Updated extended care coverage' }),
  });
  const dataUpdate = await resUpdate.json();
  if (resUpdate.status !== 200 || dataUpdate.data.notes !== 'Updated extended care coverage') {
    throw new Error('Test 7 Failed on Update');
  }

  const resDel = await fetch(`${baseUrl}/api/warranties/${activeWarrantyId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  if (resDel.status !== 200) throw new Error('Test 7 Failed on Delete');

  console.log('\n======================================================');
  console.log(' ALL WARRANTY STATUS & LIFECYCLE TESTS PASSED!       ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Warranty Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
