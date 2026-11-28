# SmartWarranty — NAT Functional & Integration Test Plan

**Role:** Notifications, Analytics & Testing (NAT)  
**Target Environment:** Frontend (`http://localhost:3000` / `https://smartwarranty-p.netlify.app/dashboard`) & Backend (`http://localhost:5000`)

---

## 1. Functional Test Cases (Frontend UI)

| Test ID | Feature | Preconditions | Steps | Expected Result |
|---|---|---|---|---|
| **FT-01** | Dashboard KPI Cards | App loaded on `/dashboard` | Inspect the 4 KPI cards (`Total Tracked`, `Expiring in 30 Days`, `Expired Warranties`, `Protected Asset Value`). | Counts and `₹` value match the active warranties in `WarrantyContext`. |
| **FT-02** | Analytics Charts | App loaded on `/dashboard` | Inspect `Vault Analytics & Coverage Insights` section. | Status Distribution SVG donut chart, Asset Value by Category bars, and Expiry Horizon 5-bucket timeline render cleanly in light/dark themes. |
| **FT-03** | Navbar Notification Badge | Unread notifications exist | Check the `Notifications` link in the top navigation bar. | Displays numeric unread badge matching unread count; clicking navigates to `/notifications` (no Coming Soon modal). |
| **FT-04** | Notification Filter Tabs | On `/notifications` | Click `All`, `Unread`, `Expiring Soon`, `Expired`, `System & Updates`. | List updates to show only notifications matching the selected filter and accurate tab counts. |
| **FT-05** | Mark Single & All Read | Unread notifications on `/notifications` | Click `Mark Read` on one item, then `Mark All Read`. | Unread dot disappears, navbar badge decrements to `0`, and state persists after reload (`localStorage`). |
| **FT-06** | Run Expiry Check & Dismiss | On `/notifications` | Click `Run Expiry Check`, then dismiss a notification using the trash button. | Scans tracked warranties for expiring/expired thresholds without creating duplicates; dismiss removes the item and shows toast. |
| **FT-07** | Backend Account Sync | On `/settings` with backend running | Register or sign in under **Backend Account & API Sync**, then click **Disconnect / Sign Out**. | Connects with real JWT (`Live API Connected`), syncs data with Express + MongoDB, and switches cleanly back to `Local / Demo Mode` on sign-out. |
| **FT-08** | Live Authenticated E2E Lifecycle | Connected via `FT-07` | Add an expiring warranty, check Dashboard (`Live API (/api/dashboard)`), run expiry check on `/notifications`, mark read, and delete the warranty/product. | Dashboard KPIs & charts update (`0 → 1 → 0`), `Run Expiry Check` creates a backend notification, **Mark Read** clears the navbar badge, and product delete cascades cleanly. |

---

## 2. API & Integration Test Suites (Backend)

Executed via `npm test` + `node testNatIntegration.js` in `backend/`:
- `testAuth.js` (9 tests): Registration, duplicate check, login, JWT verification, logout.
- `testProduct.js` (10 tests): Product CRUD, search/filter, IDOR protection, and cascade deletion of related warranties/services (`BUG-006`).
- `testWarranty.js` (unit + 7 integration tests): Expiry date calculation, status transitions (`ACTIVE`, `EXPIRING_SOON`, `EXPIRED`), IDOR, tamper protection.
- `testDocument.js` (9 tests) & `testOcr.js` (5 tests): File upload, MIME validation, OCR extract/confirm bridge.
- `testService.js` (9 tests): Repair/maintenance records, cost tracking, and IDOR protection.
- `testNotification.js` (9 tests): Unauthenticated `401`, reminder scan, duplicate suppression, IDOR read/delete protection, mark single/all read, delete notification, user-scoped `run-reminders` (`BUG-007`), and `nodemailer` SMTP dispatch stub (`BUG-005`).
- `testDashboard.js` (7 tests): Pagination utils, `401` auth check, multi-tenant isolation, `summary.totalAssetValue`, `analytics.categoryBreakdown`, `analytics.expiryTimeline`, upcoming expiries ordering, empty user (0 records), and 7/90-day timeline buckets.
- `testSecurity.js` (7 tests): 404 handling, validation, ObjectId checks, NoSQL `$gt` injection neutralization, tampered JWT rejection.
- `testNatIntegration.js` (9 tests): End-to-end API, integration, security, and regression checks across Health, JWT auth (`401`), input validation (`400`), Product ↔ Warranty (`[REG-01]`), Warranty expiry ↔ Notifications, `unreadCount` contract, Dashboard ↔ Product/Warranty, and cross-user isolation.
