const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 2 Authentication & Authorization Tests ---');
  
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5056, resolve));
  baseUrl = 'http://localhost:5056';
  console.log(`[Test Server] Running on ${baseUrl}`);

  let authToken = '';

  // Test 1: Register validation (missing fields)
  console.log('\n[Test 1] Register with missing fields:');
  const res1 = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'test@example.com' }),
  });
  const data1 = await res1.json();
  console.log(`Status: ${res1.status}, Response:`, data1);
  if (res1.status !== 400 || data1.success !== false) throw new Error('Test 1 Failed');

  // Test 2: Valid Registration
  console.log('\n[Test 2] Valid User Registration:');
  const res2 = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Nand Chauhan',
      email: 'nand@smartwarranty.com',
      password: 'password123',
      phone: '+1234567890',
    }),
  });
  const data2 = await res2.json();
  console.log(`Status: ${res2.status}, Response:`, data2);
  if (res2.status !== 201 || !data2.data.token || data2.data.user.password) {
    throw new Error('Test 2 Failed: Token missing or password leaked');
  }
  authToken = data2.data.token;

  // Test 3: Duplicate Registration
  console.log('\n[Test 3] Duplicate User Registration:');
  const res3 = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Duplicate Nand',
      email: 'nand@smartwarranty.com',
      password: 'differentPassword123',
    }),
  });
  const data3 = await res3.json();
  console.log(`Status: ${res3.status}, Response:`, data3);
  if (res3.status !== 400 || data3.success !== false) throw new Error('Test 3 Failed');

  // Test 4: Invalid Password Login
  console.log('\n[Test 4] Login with incorrect password:');
  const res4 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'nand@smartwarranty.com',
      password: 'wrongPassword',
    }),
  });
  const data4 = await res4.json();
  console.log(`Status: ${res4.status}, Response:`, data4);
  if (res4.status !== 401 || data4.success !== false) throw new Error('Test 4 Failed');

  // Test 5: Valid Login
  console.log('\n[Test 5] Login with correct credentials:');
  const res5 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'nand@smartwarranty.com',
      password: 'password123',
    }),
  });
  const data5 = await res5.json();
  console.log(`Status: ${res5.status}, Response:`, data5);
  if (res5.status !== 200 || !data5.data.token || data5.data.user.email !== 'nand@smartwarranty.com') {
    throw new Error('Test 5 Failed');
  }

  // Test 6: Access GET /api/auth/me without token
  console.log('\n[Test 6] Access /api/auth/me without token (Unauthorized check):');
  const res6 = await fetch(`${baseUrl}/api/auth/me`);
  const data6 = await res6.json();
  console.log(`Status: ${res6.status}, Response:`, data6);
  if (res6.status !== 401 || data6.success !== false) throw new Error('Test 6 Failed');

  // Test 7: Access GET /api/auth/me with invalid token
  console.log('\n[Test 7] Access /api/auth/me with invalid token:');
  const res7 = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: 'Bearer invalid.token.payload' },
  });
  const data7 = await res7.json();
  console.log(`Status: ${res7.status}, Response:`, data7);
  if (res7.status !== 401 || data7.success !== false) throw new Error('Test 7 Failed');

  // Test 8: Access GET /api/auth/me with valid JWT token
  console.log('\n[Test 8] Access /api/auth/me with valid Bearer token:');
  const res8 = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data8 = await res8.json();
  console.log(`Status: ${res8.status}, Response:`, data8);
  if (res8.status !== 200 || data8.data.email !== 'nand@smartwarranty.com' || data8.data.password) {
    throw new Error('Test 8 Failed: Unauthorized or password leaked');
  }

  // Test 9: Logout
  console.log('\n[Test 9] POST /api/auth/logout:');
  const res9 = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
  });
  const data9 = await res9.json();
  console.log(`Status: ${res9.status}, Response:`, data9);
  if (res9.status !== 200 || data9.success !== true) throw new Error('Test 9 Failed');

  console.log('\n======================================================');
  console.log(' ALL 9 AUTHENTICATION & AUTHORIZATION TESTS PASSED! ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
