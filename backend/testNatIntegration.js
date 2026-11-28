const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runNatIntegrationTests() {
  console.log('--- Starting NAT End-to-End API & Integration Tests ---');

  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5098, resolve));
  baseUrl = 'http://localhost:5098';

  const results = [];
  const runCase = async (name, fn) => {
    await fn();
    results.push({ name, status: 'PASSED' });
    console.log(`✔ ${name}`);
  };

  // [API-01] Health Check & Response Structure
  await runCase('[API-01] Health endpoint returns 200 & connected DB', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const json = await res.json();
    assert(res.status === 200 && json.success === true, 'Health should return 200 & success:true');
    assert(json.data.status === 'UP' && json.data.database === 'connected', 'DB should be connected');
  });

  // [API-02] Missing & Invalid JWT Protection across NAT endpoints
  await runCase('[API-02] Protected endpoints reject missing and tampered JWT (401)', async () => {
    const protectedEndpoints = [
      { method: 'GET', path: '/api/products' },
      { method: 'GET', path: '/api/warranties' },
      { method: 'GET', path: '/api/notifications' },
      { method: 'POST', path: '/api/notifications/run-reminders' },
      { method: 'GET', path: '/api/dashboard' },
    ];

    for (const ep of protectedEndpoints) {
      const resNoToken = await fetch(`${baseUrl}${ep.path}`, { method: ep.method });
      const jsonNoToken = await resNoToken.json();
      assert(
        resNoToken.status === 401 && jsonNoToken.success === false,
        `${ep.method} ${ep.path} without token should return 401`
      );

      const resBadToken = await fetch(`${baseUrl}${ep.path}`, {
        method: ep.method,
        headers: { Authorization: 'Bearer tampered.jwt.token' },
      });
      const jsonBadToken = await resBadToken.json();
      assert(
        resBadToken.status === 401 && jsonBadToken.success === false,
        `${ep.method} ${ep.path} with invalid token should return 401`
      );
    }
  });

  // Register User A & User B (synthetic test users only)
  const regA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'NAT QA Tester A',
      email: 'nat_qa_a@example.com',
      password: 'password123',
    }),
  });
  const regAJson = await regA.json();
  assert(regA.status === 201 && regAJson.data?.token, 'User A registration must return JWT');
  const headersA = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${regAJson.data.token}`,
  };

  const regB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'NAT QA Tester B',
      email: 'nat_qa_b@example.com',
      password: 'password123',
    }),
  });
  const regBJson = await regB.json();
  assert(regB.status === 201 && regBJson.data?.token, 'User B registration must return JWT');
  const headersB = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${regBJson.data.token}`,
  };

  // [API-03] Invalid Inputs & Validation Status Codes
  await runCase('[API-03] Invalid payloads and malformed ObjectIds return 400', async () => {
    const resBadProd = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ brand: 'Apple' }),
    });
    assert(resBadProd.status === 400, 'Missing productName/purchaseDate should return 400');

    const resBadCat = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        productName: 'Test Item',
        brand: 'Apple',
        category: 'InvalidCategoryXYZ',
        purchaseDate: '2025-11-01',
      }),
    });
    assert(resBadCat.status === 400, 'Invalid category enum should return 400');

    const resBadWar = await fetch(`${baseUrl}/api/warranties`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        productId: 'not-an-object-id',
        warrantyStartDate: '2025-11-01',
      }),
    });
    assert(resBadWar.status === 400, 'Malformed productId in warranty should return 400');

    const resBadNotifRead = await fetch(`${baseUrl}/api/notifications/bad_id/read`, {
      method: 'PUT',
      headers: headersA,
    });
    assert(resBadNotifRead.status === 400, 'Malformed notification id on mark read should return 400');

    const resBadNotifDel = await fetch(`${baseUrl}/api/notifications/bad_id`, {
      method: 'DELETE',
      headers: headersA,
    });
    assert(resBadNotifDel.status === 400, 'Malformed notification id on delete should return 400');
  });

  // Create products & warranties for Integration tests
  let laptop;
  let washer;
  let warranty1;
  let warranty2;

  // [INT-01] Product <-> Warranty Integration
  await runCase('[INT-01] Product creation, Warranty linking, population & status recalculation', async () => {
    const resP1 = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        productName: 'MacBook Pro 16',
        brand: 'Apple',
        category: 'Computers & Laptops',
        purchaseDate: '2025-11-01',
        purchasePrice: 249900,
      }),
    });
    laptop = (await resP1.json()).data;
    assert(resP1.status === 201 && laptop._id, 'Laptop product should be created');

    const resP2 = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        productName: 'Bosch Serie 6 Washer',
        brand: 'Bosch',
        category: 'Home Appliances',
        purchaseDate: '2025-05-01',
        purchasePrice: 48000,
      }),
    });
    washer = (await resP2.json()).data;
    assert(resP2.status === 201 && washer._id, 'Washer product should be created');

    const in5Days = new Date();
    in5Days.setDate(in5Days.getDate() + 5);
    const in200Days = new Date();
    in200Days.setDate(in200Days.getDate() + 200);

    const resW1 = await fetch(`${baseUrl}/api/warranties`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        productId: washer._id,
        warrantyStartDate: '2025-05-01',
        warrantyEndDate: in5Days.toISOString(),
        warrantyType: 'Standard Manufacturer',
      }),
    });
    warranty1 = (await resW1.json()).data;
    assert(resW1.status === 201 && warranty1.status === 'EXPIRING_SOON', 'Washer warranty should be EXPIRING_SOON');

    const resW2 = await fetch(`${baseUrl}/api/warranties`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({
        productId: laptop._id,
        warrantyStartDate: '2025-11-01',
        warrantyEndDate: in200Days.toISOString(),
        warrantyType: 'Extended Warranty',
      }),
    });
    warranty2 = (await resW2.json()).data;
    assert(resW2.status === 201 && warranty2.status === 'ACTIVE', 'Laptop warranty should be ACTIVE');

    // Update Laptop warranty to expired (-3 days) and confirm server updates status -> EXPIRED
    const past3Days = new Date();
    past3Days.setDate(past3Days.getDate() - 3);
    const resW2Update = await fetch(`${baseUrl}/api/warranties/${warranty2._id}`, {
      method: 'PUT',
      headers: headersA,
      body: JSON.stringify({ warrantyEndDate: past3Days.toISOString() }),
    });
    const w2Updated = (await resW2Update.json()).data;
    assert(resW2Update.status === 200 && w2Updated.status === 'EXPIRED', 'Updated warranty status should recalculate to EXPIRED');
    assert(w2Updated.productId?.productName === 'MacBook Pro 16', 'Warranty should populate linked productName');
  });

  // [INT-02] Warranty Expiry <-> Notifications Integration
  let notifExpiringId;
  await runCase('[INT-02] Warranty expiry reminder scan generates deduplicated Expiring & Expired alerts', async () => {
    const resRun1 = await fetch(`${baseUrl}/api/notifications/run-reminders`, {
      method: 'POST',
      headers: headersA,
    });
    const run1Json = await resRun1.json();
    assert(
      resRun1.status === 200 && run1Json.data.notificationsCreated === 2,
      `Expected 2 reminders created (1 expiring, 1 expired), got ${run1Json.data?.notificationsCreated}`
    );

    // Duplicate prevention check
    const resRun2 = await fetch(`${baseUrl}/api/notifications/run-reminders`, {
      method: 'POST',
      headers: headersA,
    });
    const run2Json = await resRun2.json();
    assert(
      resRun2.status === 200 && run2Json.data.notificationsCreated === 0,
      'Second reminder run must not create duplicate notifications'
    );

    const resExpiring = await fetch(
      `${baseUrl}/api/notifications?isRead=false&type=WARRANTY_EXPIRING`,
      { headers: headersA }
    );
    const expJson = await resExpiring.json();
    assert(resExpiring.status === 200 && expJson.count === 1, 'Filter type=WARRANTY_EXPIRING should return 1');
    notifExpiringId = expJson.data[0]._id;

    const resExpired = await fetch(
      `${baseUrl}/api/notifications?isRead=false&type=WARRANTY_EXPIRED`,
      { headers: headersA }
    );
    const expdJson = await resExpired.json();
    assert(resExpired.status === 200 && expdJson.count === 1, 'Filter type=WARRANTY_EXPIRED should return 1');
  });

  // [INT-03] Notification Read Status <-> Frontend Badge Contract
  await runCase('[INT-03] Notification unreadCount & lifecycle match frontend badge contract', async () => {
    const resAll = await fetch(`${baseUrl}/api/notifications`, { headers: headersA });
    const allJson = await resAll.json();
    assert(allJson.success === true && allJson.count === 2 && allJson.unreadCount === 2, 'Initial unreadCount should be 2');
    assert(
      allJson.data[0]._id &&
        typeof allJson.data[0].isRead === 'boolean' &&
        allJson.data[0].type &&
        allJson.data[0].createdAt,
      'Notification items must include _id, isRead, type, createdAt for frontend mapping'
    );

    const resRead1 = await fetch(`${baseUrl}/api/notifications/${notifExpiringId}/read`, {
      method: 'PUT',
      headers: headersA,
    });
    assert(resRead1.status === 200, 'Mark single notification read should return 200');

    const resAfterRead1 = await fetch(`${baseUrl}/api/notifications`, { headers: headersA });
    const afterRead1Json = await resAfterRead1.json();
    assert(afterRead1Json.unreadCount === 1, 'unreadCount must decrement from 2 to 1');

    const resReadAll = await fetch(`${baseUrl}/api/notifications/read-all`, {
      method: 'PUT',
      headers: headersA,
    });
    const readAllJson = await resReadAll.json();
    assert(resReadAll.status === 200 && readAllJson.data.modifiedCount === 1, 'Mark all read should modify remaining 1 notification');

    const resAfterReadAll = await fetch(`${baseUrl}/api/notifications`, { headers: headersA });
    const afterReadAllJson = await resAfterReadAll.json();
    assert(afterReadAllJson.unreadCount === 0, 'unreadCount must be 0 after mark all read');

    const resDel = await fetch(`${baseUrl}/api/notifications/${notifExpiringId}`, {
      method: 'DELETE',
      headers: headersA,
    });
    assert(resDel.status === 200, 'Delete notification should return 200');

    const resAfterDel = await fetch(`${baseUrl}/api/notifications`, { headers: headersA });
    const afterDelJson = await resAfterDel.json();
    assert(afterDelJson.count === 1, 'Notification count should decrement from 2 to 1 after delete');
  });

  // [INT-04] Dashboard <-> Product / Warranty Data Integration
  await runCase('[INT-04] Dashboard reflects Product/Warranty state & live updates after deletion', async () => {
    const resDash1 = await fetch(`${baseUrl}/api/dashboard`, { headers: headersA });
    const dash1 = await resDash1.json();
    assert(resDash1.status === 200 && dash1.success === true, 'Dashboard GET should return 200');
    assert(dash1.data.summary.totalProducts === 2, 'Dashboard totalProducts should be 2');
    assert(dash1.data.summary.totalAssetValue === 297900, 'Dashboard totalAssetValue should be 297900');
    assert(
      dash1.data.summary.expiringSoon === 1 && dash1.data.summary.expiredWarranties === 1,
      'Dashboard warranty breakdown should reflect 1 expiring + 1 expired'
    );
    assert(dash1.data.analytics.categoryBreakdown.length === 2, 'Should report 2 categories');
    assert(
      dash1.data.analytics.expiryTimeline.within7Days === 1 &&
        dash1.data.analytics.expiryTimeline.expired === 1,
      'Expiry timeline should reflect 1 within7Days and 1 expired'
    );

    // Delete expired warranty and verify dashboard reflects deletion immediately
    const resDelWar = await fetch(`${baseUrl}/api/warranties/${warranty2._id}`, {
      method: 'DELETE',
      headers: headersA,
    });
    assert(resDelWar.status === 200, 'Warranty deletion should return 200');

    const resDash2 = await fetch(`${baseUrl}/api/dashboard`, { headers: headersA });
    const dash2 = await resDash2.json();
    assert(
      dash2.data.summary.totalWarranties === 1 &&
        dash2.data.summary.expiredWarranties === 0 &&
        dash2.data.analytics.expiryTimeline.expired === 0,
      'Dashboard should update immediately after warranty deletion'
    );
  });

  // [SEC-01] Cross-User Data Isolation (User B cannot access User A resources)
  await runCase('[SEC-01] Cross-user IDOR and dashboard/notification isolation enforced', async () => {
    const resForeignProd = await fetch(`${baseUrl}/api/products/${laptop._id}`, { headers: headersB });
    assert(resForeignProd.status === 404, 'User B accessing User A product should return 404');

    const resForeignWar = await fetch(`${baseUrl}/api/warranties/${warranty1._id}`, { headers: headersB });
    assert(resForeignWar.status === 404, 'User B accessing User A warranty should return 404');

    const resDashB = await fetch(`${baseUrl}/api/dashboard`, { headers: headersB });
    const dashB = await resDashB.json();
    assert(
      dashB.data.summary.totalProducts === 0 &&
        dashB.data.summary.totalAssetValue === 0 &&
        dashB.data.summary.totalWarranties === 0,
      'User B dashboard must be isolated with 0 records'
    );

    const resNotifB = await fetch(`${baseUrl}/api/notifications`, { headers: headersB });
    const notifB = await resNotifB.json();
    assert(notifB.count === 0 && notifB.unreadCount === 0, 'User B notifications must be isolated');
  });

  // [REG-01] Warranty population & cascade product deletion (BUG-003 & BUG-006)
  await runCase('[REG-01] GET /api/warranties populates price/seller and product delete cascades warranty', async () => {
    const resWarList = await fetch(`${baseUrl}/api/warranties`, { headers: headersA });
    const warList = await resWarList.json();
    assert(warList.count === 1, 'Expected 1 active warranty before product delete');
    const populatedProd = warList.data[0].productId;
    assert(
      populatedProd && populatedProd.purchasePrice === 48000 && populatedProd.seller !== undefined,
      'Populated productId must include purchasePrice and seller for frontend sync'
    );

    const resDelProd = await fetch(`${baseUrl}/api/products/${washer._id}`, {
      method: 'DELETE',
      headers: headersA,
    });
    const delProdJson = await resDelProd.json();
    assert(
      resDelProd.status === 200 && delProdJson.data.deletedWarranties === 1,
      'Deleting washer product must cascade delete its warranty'
    );

    const resAfterWar = await fetch(`${baseUrl}/api/warranties`, { headers: headersA });
    const afterWarJson = await resAfterWar.json();
    assert(afterWarJson.count === 0, 'No orphaned warranty should remain after product deletion');
  });

  console.log(`\n======================================================`);
  console.log(` ALL ${results.length}/${results.length} NAT API & INTEGRATION TESTS PASSED!      `);
  console.log(`======================================================\n`);
}

runNatIntegrationTests()
  .catch((err) => {
    console.error('NAT Integration Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
