const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 10 Validation, Security, & Error Handling Tests ---');

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5100, resolve));
  baseUrl = 'http://localhost:5100';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Test 1: 404 Not Found route handler
  console.log('\n[Test 1] Accessing non-existent endpoint:');
  const res404 = await fetch(`${baseUrl}/api/completely-unknown-route`);
  const data404 = await res404.json();
  console.log(`Status: ${res404.status}, Response:`, data404);
  if (res404.status !== 404 || data404.success !== false || !data404.message.includes('Resource not found')) {
    throw new Error('Test 1 Failed: Centralized 404 handler failed');
  }

  // Test 2: Validation check on malformed email
  console.log('\n[Test 2] Registration with malformed email:');
  const resBadEmail = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Bad Email User',
      email: 'this-is-not-an-email',
      password: 'password123',
    }),
  });
  const dataBadEmail = await resBadEmail.json();
  console.log(`Status: ${resBadEmail.status}, Message:`, dataBadEmail.message);
  if (resBadEmail.status !== 400 || dataBadEmail.success !== false) {
    throw new Error('Test 2 Failed: Accepted malformed email');
  }

  // Test 3: Validation check on short password (< 6 chars)
  console.log('\n[Test 3] Registration with short password:');
  const resShortPass = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Short Pass User',
      email: 'shortpass@example.com',
      password: '123',
    }),
  });
  const dataShortPass = await resShortPass.json();
  console.log(`Status: ${resShortPass.status}, Message:`, dataShortPass.message);
  if (resShortPass.status !== 400 || dataShortPass.success !== false) {
    throw new Error('Test 3 Failed: Accepted short password');
  }

  // Test 4: Register valid user for authenticated security tests
  const resValidUser = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Security Test User',
      email: 'security@example.com',
      password: 'password123',
    }),
  });
  const token = (await resValidUser.json()).data.token;

  // Test 5: Invalid MongoDB ObjectId (CastError handling)
  console.log('\n[Test 5] Querying product with malformed ObjectId:');
  const resBadId = await fetch(`${baseUrl}/api/products/malformed_id_12345`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const dataBadId = await resBadId.json();
  console.log(`Status: ${resBadId.status}, Message:`, dataBadId.message);
  if (resBadId.status !== 400 || dataBadId.success !== false) {
    throw new Error('Test 5 Failed: Did not gracefully reject malformed ObjectId');
  }

  // Test 6: NoSQL Operator Injection Attack Prevention
  console.log('\n[Test 6] Attempting NoSQL Operator Injection ($gt query attack):');
  const resNoSql = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: { $gt: '' },
      password: 'password123',
    }),
  });
  const dataNoSql = await resNoSql.json();
  console.log(`Status: ${resNoSql.status}, Response:`, dataNoSql);
  // mongoSanitize removes '$gt', leaving empty or string, causing login rejection
  if (resNoSql.status === 200) {
    throw new Error('Test 6 Failed: Vulnerable to NoSQL operator injection');
  }
  console.log('✔ NoSQL operator injection successfully neutralized!');

  // Test 7: Tampered JWT token
  console.log('\n[Test 7] Accessing protected route with tampered JWT:');
  const resTamperedJwt = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}tampered_suffix` },
  });
  const dataTamperedJwt = await resTamperedJwt.json();
  console.log(`Status: ${resTamperedJwt.status}, Message:`, dataTamperedJwt.message);
  if (resTamperedJwt.status !== 401 || dataTamperedJwt.success !== false) {
    throw new Error('Test 7 Failed: Allowed tampered JWT');
  }

  console.log('\n======================================================');
  console.log(' ALL 7 VALIDATION, SECURITY, & ERROR TESTS PASSED!   ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Security Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
