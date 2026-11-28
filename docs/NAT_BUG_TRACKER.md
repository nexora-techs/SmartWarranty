# SmartWarranty — NAT Bug Tracker

**Role:** Notifications, Analytics & Testing (NAT) & Full-Stack Stabilization  
**Repository:** `D:\all new\New folder\SmartWarranty`  
**Live Preview:** `https://smartwarranty-p.netlify.app/dashboard`  
**Last Updated:** 2026-11-29

---

## 1. Testing Scope & Verification Evidence

| Area | Scope Covered | Verification Evidence |
|---|---|---|
| **Notifications** | Backend CRUD, user-scoped `run-reminders`, duplicate suppression, `nodemailer` SMTP dispatch, and live `NotificationsPage.jsx` + `Navbar.jsx` unread badge | `node testNotification.js` (**9/9 passed**), live authenticated browser E2E (`0 → 1 → 0` unread badge, Run Expiry Check, Mark Read) |
| **Analytics** | `GET /api/dashboard` aggregations (`totalAssetValue`, `categoryBreakdown`, `expiryTimeline`) and 3 responsive charts in `WarrantyAnalyticsSection.jsx` | `node testDashboard.js` (**7/7 passed**), live authenticated browser E2E (`Live API (/api/dashboard)` empty → `₹1,20,000` → `₹0`), mobile (`390x844`) & desktop (`1440x900`) checks |
| **API & Integration Testing** | All 10 backend suites (Auth, Product, Warranty, Document, OCR, Service, Notification, Dashboard, Security, NAT Integration) | `npm test` (9 scripts) + `node testNatIntegration.js` (**9/9 passed**) — all **10/10** suites passed (`exit code 0`) |
| **Functional E2E Testing** | Settings Register/Login → Empty Dashboard → Add Warranty → Analytics Update → Run Expiry Check → Mark Read → Delete Warranty/Product Cascade → Sign Out | Live browser E2E (`http://localhost:3000` ↔ `http://localhost:5000`): **8/8 steps passed**, `0` console errors, `0` failed requests (`43` tracked), `npm run build` (`2311` modules) |
| **Security / Tenant Isolation** | JWT `protect`, `401` checks, cross-user IDOR (`404`), NoSQL `$gt` injection neutralization, user-scoped `run-reminders` & dashboard queries | `testSecurity.js` (**7/7**), `testProduct.js` (**10/10**), `testNotification.js` (**9/9**), `testDashboard.js` (**7/7**), `testNatIntegration.js` (`[SEC-01]`) |

---

## 2. Environment Notes & Remaining Limitations

1. **In-memory MongoDB during test & local E2E runs**: Local MongoDB on `127.0.0.1:27017` was not running, so backend tests and local E2E verification ran against embedded `MongoMemoryServer`.
2. **SMTP transport verified via stub**: `emailService.sendSmtpEmail()` now uses `nodemailer`, verified via a `createTransporter` stub in `testNotification.js` Test 9b because no live SMTP server credentials are configured in `.env`.
3. **Static Netlify deployment**: `https://smartwarranty-p.netlify.app/dashboard` runs in `Local / Demo Mode` unless deployed with a live backend `VITE_API_URL`.

---

## 3. Bug Log

### BUG-001 — Notifications Page Placeholder & Navbar Modal Intercept
- **Title:** Clicking Notifications in Navbar opens a "Coming Soon" modal; NotificationsPage has no live UI
- **Module:** Frontend Notifications (`frontend/src/components/layout/Navbar.jsx`, `frontend/src/pages/NotificationsPage.jsx`)
- **Severity:** High
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** NAT Role (`Navbar.jsx`, `NotificationsPage.jsx`, `WarrantyContext.jsx`)
- **Steps to Reproduce:** Click **Notifications** in top navbar.
- **Expected vs. Actual (Before Fix):** Expected live notification center; got static "Coming Soon" modal and placeholder page.
- **Verification Evidence:** Passed `testNotification.js` (9/9) and browser E2E Steps 5–6 (`All 0 → 1`, `Unread 1 → 0`, navbar badge `1 → 0`).

### BUG-002 — Dashboard Missing Visual Analytics & Backend Breakdown Endpoints
- **Title:** Dashboard lacks visual analytics charts and backend `/api/dashboard` omits asset value, category breakdown, and expiry timeline
- **Module:** Analytics Dashboard (`backend/src/controllers/dashboardController.js`, `frontend/src/pages/DashboardPage.jsx`)
- **Severity:** Medium
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** NAT Role (`dashboardController.js`, `WarrantyAnalyticsSection.jsx`, `DashboardPage.jsx`)
- **Steps to Reproduce:** Call `GET /api/dashboard` and open `/dashboard`.
- **Expected vs. Actual (Before Fix):** Expected `totalAssetValue`, `categoryBreakdown`, `expiryTimeline`, and 3 charts; got flat summary counts and 4 KPI cards only.
- **Verification Evidence:** Passed `testDashboard.js` (7/7) and browser E2E Steps 3, 4, 7 (`Live API (/api/dashboard)` updating cleanly on add/delete).

### BUG-003 — Frontend `WarrantyContext.jsx` Product/Warranty Payload & Sync Mismatch
- **Title:** `WarrantyContext.jsx` sent/read mismatched field names and `getWarranties` omitted product price/seller
- **Module:** Core Full-Stack Integration (`frontend/src/context/WarrantyContext.jsx`, `backend/src/controllers/warrantyController.js`)
- **Severity:** High
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** Nand Chauhan's Core Integration & Warranty modules (`WarrantyContext.jsx`, `warrantyController.js`)
- **Steps to Reproduce:** With a valid JWT token, create/edit a warranty from the UI or sync `GET /api/warranties`.
- **Expected Result:** Frontend sends `productName`, `purchasePrice`, `seller`, valid backend `category`, `warrantyStartDate`, `warrantyDuration`, `warrantyType: 'Standard Manufacturer'`, and `getWarranties` populates `purchasePrice`, `purchaseDate`, `seller`.
- **Actual Result (Before Fix):** `POST /api/products` failed with `400` (`name`/`price`/`store` instead of `productName`/`purchasePrice`/`seller`), `POST /api/warranties` sent invalid enum `'MANUFACTURER'`, and `GET /api/warranties` returned `0` price.
- **Verification Evidence:** Passed `testNatIntegration.js` (`[REG-01]`), `npm run build`, and live authenticated browser E2E Step 4 (`LG OLED TV`, `₹1,20,000`, `Croma` persisted & synced cleanly).

### BUG-004 — Protected Backend Routes vs. Missing Auth Sync UI
- **Title:** Backend routes enforce JWT `protect` while frontend lacked UI to register/sign in after Login/Register pages were removed
- **Module:** Authentication & Settings (`frontend/src/context/AuthContext.jsx`, `frontend/src/pages/SettingsPage.jsx`, `frontend/src/components/layout/Navbar.jsx`)
- **Severity:** Medium
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** Nand Chauhan's Auth Context & Settings (`AuthContext.jsx`, `SettingsPage.jsx`, `Navbar.jsx`)
- **Steps to Reproduce:** Open the app with backend running on port `5000` and try creating/persisting data to MongoDB.
- **Expected Result:** Direct dashboard access remains open in `Local / Demo Mode`, with a non-blocking **Backend Account & API Sync** UI in Settings to register, sign in, sync live data, and sign out.
- **Actual Result (Before Fix):** No UI existed to authenticate with the backend and obtain a JWT token.
- **Verification Evidence:** Passed live authenticated browser E2E Steps 1, 2, 8 (`Register & Connect Backend` → `Live API Connected` → `Disconnect / Sign Out` → `Local / Demo Mode`).

### BUG-005 — Email Service SMTP Dispatcher Was an Unimplemented Stub
- **Title:** `emailService.sendSmtpEmail()` returned success without sending an email
- **Module:** Backend Email Service (`backend/src/services/emailService.js`, `backend/package.json`)
- **Severity:** Low
- **Status:** **Resolved & Verified** *(verified via `nodemailer` transport stub)*
- **Teammate / Module Modified:** Nand Chauhan's Email Service (`emailService.js`, `backend/package.json`)
- **Steps to Reproduce:** Set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` and call `emailService.sendWarrantyAlert(...)`.
- **Expected Result:** Dispatches email via `nodemailer` SMTP transport and returns `simulated: false` + `messageId`.
- **Actual Result (Before Fix):** Returned `{ success: true, to, subject }` without sending anything.
- **Verification Evidence:** Passed `testNotification.js` Test 9b using `nodemailer` transporter stub (`simulated: false`, `messageId: 'msg-test-001'`).

### BUG-006 — `productController.deleteProduct` Did Not Cascade Delete Related Warranties
- **Title:** Deleting a product left orphaned warranty, service, and notification records in MongoDB
- **Module:** Backend Products (`backend/src/controllers/productController.js`)
- **Severity:** Medium
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** Nand Chauhan's Product Controller (`productController.js`)
- **Steps to Reproduce:** Create a product, attach a warranty/service, delete the product via `DELETE /api/products/:id`, and query `/api/warranties` or `/api/dashboard`.
- **Expected Result:** Associated warranties, services, and notifications are cascade-deleted (and documents unlinked), leaving zero orphaned warranties.
- **Actual Result (Before Fix):** Warranties remained in MongoDB with `productId: null`.
- **Verification Evidence:** Passed `testProduct.js` Test 10 (`deletedWarranties: 1`, `deletedServices: 1`, 0 remaining warranties), `testNatIntegration.js` `[REG-01]`, and live browser E2E Step 7.

### BUG-007 — `POST /api/notifications/run-reminders` Was Not User-Scoped
- **Title:** `triggerReminderCheck` scanned all users' warranties instead of only the authenticated user's warranties
- **Module:** Backend Notifications & Reminders (`backend/src/controllers/notificationController.js`, `backend/src/services/reminderService.js`)
- **Severity:** Medium
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** Nand Chauhan's Reminder Service (`reminderService.js`, `notificationController.js`)
- **Steps to Reproduce:** Create expiring warranties for User A and User B; have User A call `POST /api/notifications/run-reminders`.
- **Expected Result:** HTTP endpoint scans only `req.user._id` warranties (`checkedCount` and `notificationsCreated` scoped to User A); midnight cron continues global scan.
- **Actual Result (Before Fix):** Returned global counts across all users and created notifications for other users during User A's manual trigger.
- **Verification Evidence:** Passed `testNotification.js` Test 9a (`checkedCount: 3`, User B `count: 0`).

### BUG-008 — `dashboardController.js` Used Raw `Math.ceil` Date Diff Instead of `dateUtils.getDaysRemaining`
- **Title:** `expiryTimeline` date calculation could diverge from `Warranty` status UTC calendar-day calculation
- **Module:** Backend Dashboard (`backend/src/controllers/dashboardController.js`)
- **Severity:** Low
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** NAT Dashboard Controller (`dashboardController.js`)
- **Verification Evidence:** Passed `testDashboard.js` (7/7) and `testNatIntegration.js`.

### BUG-009 — `ClaimModal.jsx` Displayed Hardcoded Ticket Reference `#CLM-894102`
- **Title:** `ClaimModal.jsx` confirmation UI showed hardcoded `#CLM-894102` instead of the generated claim ticket from the toast
- **Module:** Frontend Warranties (`frontend/src/components/warranties/ClaimModal.jsx`)
- **Severity:** Low
- **Status:** **Resolved & Verified**
- **Teammate / Module Modified:** Frontend Warranty Components (`ClaimModal.jsx`)
- **Verification Evidence:** Verified in `ClaimModal.jsx` state (`ticketRef` rendered in both toast and modal body) and `npm run build` (`vite build` passed).
