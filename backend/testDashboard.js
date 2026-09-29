const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');
const { getPaginationOptions, formatPaginatedResponse } = require('./src/utils/pagination');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 9 Dashboard Aggregation & Pagination Tests ---');

  // Test 1: Unit test pagination utility
  console.log('\n[Test 1] Testing pagination helper functions:');
  const opts1 = getPaginationOptions({ page: '2', limit: '15' });
  if (opts1.page !== 2 || opts1.limit !== 15 || opts1.skip !== 15) {
    throw new Error('Test 1a Failed: Pagination options computation');
  }

  const sampleData = [{ id: 1 }, { id: 2 }];
  const paginatedResponse = formatPaginatedResponse(sampleData, 50, 2, 15);
  if (
    paginatedResponse.pagination.totalPages !== 4 ||
    paginatedResponse.pagination.total !== 50 ||
    paginatedResponse.count !== 2
  ) {
    throw new Error('Test 1b Failed: Paginated response formatting');
  }
  console.log('✔ Pagination utilities tested successfully');

  // Server Integration Tests
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('\n[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5095, resolve));
  baseUrl = 'http://localhost:5095';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Dashboard User A',
      email: 'dash_user_a@example.com',
      password: 'password123',
    }),
  });
  const tokenA = (await resUserA.json()).data.token;

  // Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Dashboard User B',
      email: 'dash_user_b@example.com',
      password: 'password123',
    }),
  });
  const tokenB = (await resUserB.json()).data.token;

  // Test 2: Unauthenticated GET /api/dashboard -> 401
  console.log('\n[Test 2] Access /api/dashboard without token:');
  const resNoAuth = await fetch(`${baseUrl}/api/dashboard`);
  console.log(`Status: ${resNoAuth.status}`);
  if (resNoAuth.status !== 401) throw new Error('Test 2 Failed');

  // Create User A Products
  const createProdA = async (name, price) => {
    const res = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        productName: name,
        brand: 'TestBrand',
        category: 'Electronics',
        purchaseDate: '2025-01-01',
        purchasePrice: price,
      }),
    });
    return (await res.json()).data;
  };

  const prod1 = await createProdA('iPhone 15 Pro', 1000);
  const prod2 = await createProdA('MacBook Pro 16', 2500);
  const prod3 = await createProdA('Sony Headphones', 400);

  // Create User A Warranties:
  // 1. Active (Expires in 200 days)
  const activeEnd = new Date();
  activeEnd.setDate(activeEnd.getDate() + 200);
  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod1._id,
      warrantyStartDate: '2025-01-01',
      warrantyEndDate: activeEnd.toISOString(),
    }),
  });

  // 2. Expiring soon (Expires in 10 days)
  const expiringEnd = new Date();
  expiringEnd.setDate(expiringEnd.getDate() + 10);
  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod2._id,
      warrantyStartDate: '2025-01-01',
      warrantyEndDate: expiringEnd.toISOString(),
    }),
  });

  // 3. Expired (Expired 10 days ago)
  const expiredEnd = new Date();
  expiredEnd.setDate(expiredEnd.getDate() - 10);
  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod3._id,
      warrantyStartDate: '2024-01-01',
      warrantyEndDate: expiredEnd.toISOString(),
    }),
  });

  // Create User A Services:
  await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod1._id,
      serviceDate: '2025-06-01',
      serviceType: 'Repair',
      serviceProvider: 'Apple Store',
      serviceCost: 200,
    }),
  });

  await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod1._id,
      serviceDate: '2025-08-01',
      serviceType: 'Maintenance',
      serviceProvider: 'Battery Clinic',
      serviceCost: 80,
    }),
  });

  // Create User B Data (to guarantee complete multi-tenant tenant isolation in aggregations)
  const resProdB = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      productName: 'Alienware Laptop',
      brand: 'Dell',
      category: 'Computers & Laptops',
      purchaseDate: '2025-01-01',
      purchasePrice: 3000,
    }),
  });
  const prodB = (await resProdB.json()).data;

  await fetch(`${baseUrl}/api/services`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      productId: prodB._id,
      serviceDate: '2025-09-01',
      serviceType: 'Repair',
      serviceProvider: 'Dell Service',
      serviceCost: 600, // Should NOT leak into User A's total cost
    }),
  });

  // Test 3: User A calls GET /api/dashboard
  console.log('\n[Test 3] User A fetches aggregated dashboard:');
  const resDashA = await fetch(`${baseUrl}/api/dashboard`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataDashA = await resDashA.json();
  const summary = dataDashA.data.summary;
  console.log('Summary metrics for User A:', summary);

  if (resDashA.status !== 200) throw new Error('Test 3 Failed: Request failed');
  if (summary.totalProducts !== 3) throw new Error(`Expected 3 products, got ${summary.totalProducts}`);
  if (summary.activeWarranties !== 1) throw new Error(`Expected 1 active warranty, got ${summary.activeWarranties}`);
  if (summary.expiringSoon !== 1) throw new Error(`Expected 1 expiring soon, got ${summary.expiringSoon}`);
  if (summary.expiredWarranties !== 1) throw new Error(`Expected 1 expired warranty, got ${summary.expiredWarranties}`);
  if (summary.totalWarranties !== 3) throw new Error(`Expected 3 total warranties, got ${summary.totalWarranties}`);
  if (summary.serviceRecords !== 2) throw new Error(`Expected 2 service records, got ${summary.serviceRecords}`);
  if (summary.totalServiceCost !== 280) throw new Error(`Expected total cost $280, got ${summary.totalServiceCost}`);

  // Test 4: Check activity lists in dashboard
  console.log('\n[Test 4] Checking activity feeds:');
  console.log(`Recent Products count: ${dataDashA.data.recentProducts.length}`);
  console.log(`Recent Services count: ${dataDashA.data.recentServices.length}`);
  console.log(`Upcoming Expiries count: ${dataDashA.data.upcomingExpiries.length}`);

  if (dataDashA.data.recentProducts.length !== 3) throw new Error('Recent products length mismatch');
  if (dataDashA.data.recentServices.length !== 2) throw new Error('Recent services length mismatch');
  if (dataDashA.data.upcomingExpiries.length !== 2) throw new Error('Upcoming expiries length mismatch');

  // Nearest expiry should be the 10-day one (MacBook Pro), before the 200-day one
  const firstUpcoming = dataDashA.data.upcomingExpiries[0];
  console.log(`First upcoming expiry product: ${firstUpcoming.productId.productName} (Status: ${firstUpcoming.status})`);
  if (firstUpcoming.productId.productName !== 'MacBook Pro 16') {
    throw new Error('Upcoming expiries ordering failed: Nearest expiry was not first');
  }

  console.log('\n======================================================');
  console.log(' ALL DASHBOARD AGGREGATION & PIPELINE TESTS PASSED!   ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Dashboard Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
