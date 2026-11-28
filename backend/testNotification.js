const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const http = require('http');
const app = require('./src/app');

let mongod;
let server;
let baseUrl;

async function runTests() {
  console.log('--- Starting Phase 8 Notification & Reminder Logic Tests ---');

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
  console.log('[Test DB] Connected to In-Memory MongoDB');

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(5090, resolve));
  baseUrl = 'http://localhost:5090';
  console.log(`[Test Server] Running on ${baseUrl}`);

  // Register User A
  const resUserA = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Notification User A',
      email: 'notif_user_a@example.com',
      password: 'password123',
    }),
  });
  const tokenA = (await resUserA.json()).data.token;

  // Register User B
  const resUserB = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Notification User B',
      email: 'notif_user_b@example.com',
      password: 'password123',
    }),
  });
  const tokenB = (await resUserB.json()).data.token;

  // Create Product for User A
  const resProd = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productName: 'LG OLED G3 TV',
      brand: 'LG',
      category: 'Electronics',
      purchaseDate: '2025-01-01',
    }),
  });
  const prod = (await resProd.json()).data;

  // Create Warranty 1: Expiring in 10 days
  const expiryIn10Days = new Date();
  expiryIn10Days.setDate(expiryIn10Days.getDate() + 10);
  const start1 = new Date(expiryIn10Days);
  start1.setFullYear(start1.getFullYear() - 1);

  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod._id,
      warrantyStartDate: start1.toISOString(),
      warrantyEndDate: expiryIn10Days.toISOString(),
    }),
  });

  // Create Warranty 2: Already Expired 5 days ago
  const expired5DaysAgo = new Date();
  expired5DaysAgo.setDate(expired5DaysAgo.getDate() - 5);
  const start2 = new Date(expired5DaysAgo);
  start2.setFullYear(start2.getFullYear() - 1);

  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod._id,
      warrantyStartDate: start2.toISOString(),
      warrantyEndDate: expired5DaysAgo.toISOString(),
    }),
  });

  // Create Warranty 3: Active (Expires in 200 days)
  const activeFuture = new Date();
  activeFuture.setDate(activeFuture.getDate() + 200);
  const start3 = new Date(activeFuture);
  start3.setFullYear(start3.getFullYear() - 1);

  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
    },
    body: JSON.stringify({
      productId: prod._id,
      warrantyStartDate: start3.toISOString(),
      warrantyEndDate: activeFuture.toISOString(),
    }),
  });

  // Test 1: Access /api/notifications without auth -> 401
  console.log('\n[Test 1] Access /api/notifications without token:');
  const resNoAuth = await fetch(`${baseUrl}/api/notifications`);
  console.log(`Status: ${resNoAuth.status}`);
  if (resNoAuth.status !== 401) throw new Error('Test 1 Failed');

  // Test 2: Execute reminder scan (First Run)
  console.log('\n[Test 2] Execute Reminder Scan (Initial run):');
  const resScan1 = await fetch(`${baseUrl}/api/notifications/run-reminders`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataScan1 = await resScan1.json();
  console.log(`Scanned: ${dataScan1.data.checkedCount}, Created: ${dataScan1.data.notificationsCreated}`);
  if (resScan1.status !== 200 || dataScan1.data.notificationsCreated !== 2) {
    throw new Error('Test 2 Failed: Expected 2 notifications generated');
  }

  // Test 3: Duplicate Reminder Prevention Test (Second Run immediately after)
  console.log('\n[Test 3] Duplicate Reminder Prevention (Second run):');
  const resScan2 = await fetch(`${baseUrl}/api/notifications/run-reminders`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataScan2 = await resScan2.json();
  console.log(`Scanned: ${dataScan2.data.checkedCount}, Created: ${dataScan2.data.notificationsCreated} (Expected 0)`);
  if (dataScan2.data.notificationsCreated !== 0) {
    throw new Error('Test 3 Failed: Duplicate reminder was created!');
  }
  console.log('✔ Duplicate reminder prevention confirmed!');

  // Test 4: Query User A notifications
  console.log('\n[Test 4] Query User A notifications:');
  const resNotifs = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataNotifs = await resNotifs.json();
  console.log(`Notifications count: ${dataNotifs.count}, Unread count: ${dataNotifs.unreadCount}`);
  if (dataNotifs.count !== 2 || dataNotifs.unreadCount !== 2) {
    throw new Error('Test 4 Failed');
  }
  const notif1Id = dataNotifs.data[0]._id;

  // Test 5: IDOR Check - User B attempts to mark User A notification as read -> 404
  console.log('\n[Test 5] IDOR Prevention - User B attempts to mark User A notification as read:');
  const resIdor = await fetch(`${baseUrl}/api/notifications/${notif1Id}/read`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  console.log(`Status: ${resIdor.status}`);
  if (resIdor.status !== 404) throw new Error('Test 5 Failed: IDOR vulnerability detected');

  // Test 6: User A marks single notification as read
  console.log('\n[Test 6] User A marks single notification as read:');
  const resMark1 = await fetch(`${baseUrl}/api/notifications/${notif1Id}/read`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataMark1 = await resMark1.json();
  console.log(`Status: ${resMark1.status}, isRead: ${dataMark1.data.isRead}`);
  if (resMark1.status !== 200 || dataMark1.data.isRead !== true) {
    throw new Error('Test 6 Failed');
  }

  // Verify unread count is now 1
  const resCheck1 = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataCheck1 = await resCheck1.json();
  if (dataCheck1.unreadCount !== 1) throw new Error('Test 6b Failed: Unread count mismatch');

  // Test 7: User A marks all as read
  console.log('\n[Test 7] User A marks all notifications as read:');
  const resMarkAll = await fetch(`${baseUrl}/api/notifications/read-all`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataMarkAll = await resMarkAll.json();
  console.log(`Status: ${resMarkAll.status}, Modified count: ${dataMarkAll.data.modifiedCount}`);
  if (resMarkAll.status !== 200) throw new Error('Test 7 Failed');

  // Verify unread count is now 0
  const resFinalCheck = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataFinalCheck = await resFinalCheck.json();
  console.log(`Final Unread Count: ${dataFinalCheck.unreadCount}`);
  if (dataFinalCheck.unreadCount !== 0) throw new Error('Test 7b Failed: Unread count should be 0');

  // Test 8: Delete Notification (IDOR protection + invalid ID + valid delete)
  console.log('\n[Test 8] Delete Notification & IDOR protection:');
  const resDeleteInvalid = await fetch(`${baseUrl}/api/notifications/invalid_id`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  if (resDeleteInvalid.status !== 400) throw new Error('Test 8a Failed: Expected 400 for invalid ID');

  const resDeleteIdor = await fetch(`${baseUrl}/api/notifications/${notif1Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  if (resDeleteIdor.status !== 404) throw new Error('Test 8b Failed: IDOR vulnerability on delete');

  const resDeleteA = await fetch(`${baseUrl}/api/notifications/${notif1Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  if (resDeleteA.status !== 200) throw new Error('Test 8c Failed: Expected 200 on delete');

  const resAfterDelete = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const dataAfterDelete = await resAfterDelete.json();
  if (dataAfterDelete.count !== 1) throw new Error('Test 8d Failed: Expected 1 notification remaining');

  // Test 9 (BUG-007 & BUG-005 Regression): User-scoped run-reminders + nodemailer SMTP path
  console.log('\n[Test 9] User-scoped reminder scan & SMTP transporter dispatch:');
  const resProdB = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({
      productName: 'User B Expiring Item',
      brand: 'Sony',
      category: 'Electronics',
      purchaseDate: '2025-01-01',
    }),
  });
  const prodB = (await resProdB.json()).data;

  const expB = new Date();
  expB.setDate(expB.getDate() + 3);
  await fetch(`${baseUrl}/api/warranties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({
      productId: prodB._id,
      warrantyStartDate: '2025-01-01',
      warrantyEndDate: expB.toISOString(),
    }),
  });

  // User A running reminders must only scan User A's 3 warranties (must NOT scan or notify User B's warranty)
  const resScanUserA = await fetch(`${baseUrl}/api/notifications/run-reminders`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const scanUserA = await resScanUserA.json();
  if (scanUserA.data.checkedCount !== 3 || scanUserA.data.notificationsCreated !== 1) {
    throw new Error(`Test 9a Failed: Expected User A scoped scan (3, 1), got ${JSON.stringify(scanUserA.data)}`);
  }
  const resCheckUserB = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  const checkUserB = await resCheckUserB.json();
  if (checkUserB.count !== 0) {
    throw new Error('Test 9a Failed: User A reminder scan leaked notification to User B');
  }

  // Verify emailService SMTP transporter path via nodemailer stub
  const emailService = require('./src/services/emailService');
  const origCreate = emailService.createTransporter.bind(emailService);
  const origEnv = { ...process.env };
  let capturedMail = null;
  process.env.SMTP_HOST = 'smtp.example.test';
  process.env.SMTP_USER = 'alerts@example.test';
  process.env.SMTP_PASS = 'secret';
  emailService.createTransporter = () => ({
    sendMail: async (mail) => {
      capturedMail = mail;
      return { messageId: 'msg-test-001' };
    },
  });
  const smtpResult = await emailService.sendWarrantyAlert({
    to: 'user@example.test',
    userName: 'Test User',
    productName: 'LG OLED G3 TV',
    daysRemaining: 3,
    status: 'EXPIRING_SOON',
  });
  emailService.createTransporter = origCreate;
  process.env = origEnv;
  if (
    smtpResult.simulated !== false ||
    smtpResult.messageId !== 'msg-test-001' ||
    !capturedMail ||
    capturedMail.to !== 'user@example.test'
  ) {
    throw new Error('Test 9b Failed: SMTP dispatch did not execute via nodemailer transporter');
  }
  console.log('✔ User-scoped reminder scan & nodemailer SMTP dispatch verified!');

  console.log('\n======================================================');
  console.log(' ALL 9 NOTIFICATION & REMINDER LOGIC TESTS PASSED!   ');
  console.log('======================================================\n');
}

runTests()
  .catch((err) => {
    console.error('Notification Test Suite Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) await new Promise((r) => server.close(r));
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
    process.exit(process.exitCode || 0);
  });
