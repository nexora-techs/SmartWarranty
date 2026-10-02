const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 7 Service History APIs & IDOR Tests ---');

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5085, resolve));
  baseUrl = 'http://localhost:5085';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Service User A',
      email: 'service_user_a@example.com',
      password: 'password123',
    }),
  });
  const tokenA = (await resUserA.json()).data.token;

  // Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Service User B',
      email: 'service_user_b@example.com',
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
      productName: 'iPhone 15 Pro',
      brand: 'Apple',
      category: 'Mobile & Tablets',
      purchaseDate: '2025-10-01',
      purchasePrice: 999,
    }),
  });
  const prodA = (await resProdA.json()).data;

  // Test 1: Access /api/services without token -> 401
  console.log('\n[Test 1] Access /api/services without token:');
  const resNoAuth = await fetch(`${baseUrl}/api/services`);
  console.log(`Status: ${resNoAuth.status}`);
  if (resNoAuth.status !== 401) throw new Error('Test 1 Failed');

  // Test 2: User B attempts to create service for User A's product -> 404
  console.log('\n[Test 2] User B attempts to create service for User A product (Ownership check):');
  const resForeignCreate = await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      serviceDate: new Date().toISOString(),
      serviceType: 'Repair',
      serviceProvider: 'Unauthorized Third Party',
      serviceCost: 150,
    }),
  });
  console.log(`Status: ${resForeignCreate.status}`);
  if (resForeignCreate.status !== 404) throw new Error('Test 2 Failed: Allowed attaching service to foreign product');

  // Test 3: User A creates Service 1 (Screen Replacement)
  console.log('\n[Test 3] User A creates Service 1 (Screen Replacement):');
  const resServ1 = await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      serviceDate: '2026-02-15',
      serviceType: 'Screen Replacement',
      serviceProvider: 'Apple Authorized Service',
      serviceCost: 249,
      description: 'Front glass replaced under AppleCare incident',
    }),
  });
  const dataServ1 = await resServ1.json();
  console.log(`Status: ${resServ1.status}, Service Type: ${dataServ1.data.serviceType}, Cost: $${dataServ1.data.serviceCost}`);
  if (resServ1.status !== 201 || dataServ1.data.serviceCost !== 249) {
    throw new Error('Test 3 Failed');
  }
  const service1Id = dataServ1.data._id;

  // Test 4: User A creates Service 2 (Battery Inspection)
  console.log('\n[Test 4] User A creates Service 2 (Battery Inspection):');
  const resServ2 = await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prodA._id,
      serviceDate: '2026-05-10',
      serviceType: 'Inspection',
      serviceProvider: 'Genius Bar Central',
      serviceCost: 0,
      description: 'Routine battery diagnostics - 98% health',
    }),
  });
  const dataServ2 = await resServ2.json();
  if (resServ2.status !== 201) throw new Error('Test 4 Failed');

  // Test 5: Query all services for User A
  console.log('\n[Test 5] Query all services for User A:');
  const resAllServices = await fetch(`${baseUrl}/api/services`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataAll = await resAllServices.json();
  console.log(`Total user services count: ${dataAll.count}`);
  if (dataAll.count !== 2) throw new Error('Test 5 Failed');

  // Test 6: Query services for specific product (via /api/services/product/:productId and /api/services/:productId)
  console.log('\n[Test 6] Query services for specific product:');
  const resProdServices = await fetch(`${baseUrl}/api/services/product/${prodA._id}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataProdServices = await resProdServices.json();
  console.log(`Product services count: ${dataProdServices.count}`);
  if (dataProdServices.count !== 2) throw new Error('Test 6 Failed');

  // Test 6b: Dual-resolution test (GET /api/services/:productId directly)
  const resDual = await fetch(`${baseUrl}/api/services/${prodA._id}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataDual = await resDual.json();
  if (dataDual.count !== 2) throw new Error('Test 6b Failed: Dual resolution for /api/services/:productId failed');

  // Test 7: IDOR Attack Prevention on Service Record
  console.log('\n[Test 7] IDOR Prevention - User B attempts to access User A Service 1:');
  const resIdorGet = await fetch(`${baseUrl}/api/services/${service1Id}`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  console.log(`GET /api/services/${service1Id} by User B -> Status: ${resIdorGet.status}`);
  if (resIdorGet.status !== 404) throw new Error('Test 7 Failed: IDOR vulnerability detected in GET');

  const resIdorPut = await fetch(`${baseUrl}/api/services/${service1Id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({ serviceCost: 9999 }),
  });
  if (resIdorPut.status !== 404) throw new Error('Test 7b Failed: IDOR vulnerability in PUT');

  const resIdorDelete = await fetch(`${baseUrl}/api/services/${service1Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  if (resIdorDelete.status !== 404) throw new Error('Test 7c Failed: IDOR vulnerability in DELETE');

  // Test 8: User A updates Service 1
  console.log('\n[Test 8] User A updates Service 1:');
  const resUpdate = await fetch(`${baseUrl}/api/services/${service1Id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({ serviceCost: 199, description: 'Discount applied: final cost $199' }),
  });
  const dataUpdate = await resUpdate.json();
  console.log(`Status: ${resUpdate.status}, Updated Cost: $${dataUpdate.data.serviceCost}`);
  if (resUpdate.status !== 200 || dataUpdate.data.serviceCost !== 199) {
    throw new Error('Test 8 Failed');
  }

  // Test 9: User A deletes Service 1
  console.log('\n[Test 9] User A deletes Service 1:');
  const resDel = await fetch(`${baseUrl}/api/services/${service1Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataDel = await resDel.json();
  console.log(`Status: ${resDel.status}, Response:`, dataDel);
  if (resDel.status !== 200) throw new Error('Test 9 Failed');

  console.log('\n======================================================');
  console.log(' ALL 9 SERVICE HISTORY CRUD & IDOR TESTS PASSED!     ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Service Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
