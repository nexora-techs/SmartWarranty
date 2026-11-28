# SmartWarranty — College Demonstration Guide & NAT Presentation Notes

## 1. Pre-Demo Setup (Local Full-Stack Mode)

1. **Terminal 1 — Start Backend (`http://localhost:5000`)**:
   ```powershell
   cd "D:\all new\New folder\SmartWarranty\backend"
   npm run dev
   ```
   - Uses local MongoDB if running on `127.0.0.1:27017`, or automatically falls back to embedded `MongoMemoryServer` in development mode.
   - *(Optional for persistent data / live email)*: Create `backend/.env` from `backend/.env.example` and configure `MONGO_URI` and `SMTP_*` variables.

2. **Terminal 2 — Start Frontend (`http://localhost:3000`)**:
   ```powershell
   cd "D:\all new\New folder\SmartWarranty\frontend"
   npm run dev
   ```
   - Open `http://localhost:3000/dashboard`.

*(Note: The deployed Netlify URL `https://smartwarranty-p.netlify.app/dashboard` runs in `Local / Demo Mode` unless `VITE_API_URL` points to a live hosted backend URL.)*

---

## 2. Step-by-Step Demo Checklist

1. **Connect a Backend Account**:
   - Open **Account Settings** (`/settings`) → **Backend Account & API Sync**.
   - Switch to **Create Account** (or **Sign In**), register a demo user, and verify the badge switches from `Local / Demo Mode` to `Live API Connected`.
2. **Inspect Dashboard & Analytics**:
   - Navigate to **Dashboard** (`/dashboard`).
   - Show the 4 KPI cards and the `Vault Analytics & Coverage Insights` section (`Live API (/api/dashboard)` badge, empty state initially with `0` fake items).
3. **Add a Product & Expiring Warranty**:
   - Click **Add Warranty**, enter a product (e.g., `LG OLED TV`, `LG`, `Electronics`, purchase date ~11 months + 25 days ago, `1 Year (12 Mo)`, price `120000`, store `Croma`), and submit.
   - Show the KPIs and all 3 charts (**Status Distribution**, **Asset Value by Category**, **Expiry Horizon**) updating from MongoDB.
4. **Run Expiry Reminder Check**:
   - Open **Notifications** (`/notifications`) and click **Run Expiry Check**.
   - Show the newly generated `Warranty Expiring Soon` alert and the navbar unread badge (`1`).
5. **Filter & Mark Notification as Read**:
   - Switch across filter tabs (`All`, `Unread`, `Expiring Soon`, `Expired`, `System & Updates`), then click **Mark Read** and show the navbar unread badge clearing to `0`.
6. **Delete Product/Warranty & Verify Cascade Update**:
   - Open **Warranties** (`/warranties`), delete the product warranty, and return to **Dashboard** to confirm `Total Tracked` and `Protected Asset Value` return to `₹0` with zero orphaned records.
7. **Sign Out to Local/Demo Mode**:
   - Open **Settings** (`/settings`) and click **Disconnect / Sign Out** to demonstrate instant fallback to `Local / Demo Mode`.

---

## 3. Short Presentation Script — NAT Role Explanation

> "In SmartWarranty, my role was **Notifications, Analytics, and Testing (NAT)**.
>
> 1. **Notifications**: I replaced the placeholder notification screen with a live Notification Center connected to our Express + MongoDB backend, added filter tabs (`All`, `Unread`, `Expiring Soon`, `Expired`), a live unread counter badge in the navbar, **Mark Read / Mark All Read / Dismiss** actions, and a user-scoped **Run Expiry Check** trigger backed by our 30/7/1-day reminder scheduler.
> 2. **Analytics Dashboard**: I enhanced `GET /api/dashboard` with MongoDB aggregations for total asset value, category-wise breakdown, and a 7/30/90-day expiry timeline, and added three responsive charts to the dashboard using lightweight SVG and Tailwind components.
> 3. **Testing & Bug Fixing**: I built and ran automated API, security, and integration tests (`testNatIntegration.js` plus the 9 backend test suites), verified the live frontend-to-backend flow in the browser, and tracked and resolved 9 bugs (`BUG-001` to `BUG-009`), including payload mismatches, missing auth sync in Settings, cascade product deletion, user-scoped reminder scans, and SMTP email integration with Nodemailer."
