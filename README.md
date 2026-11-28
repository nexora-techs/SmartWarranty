# 🛡️ SmartWarranty — Full-Stack Monorepo

> **A modern, intelligent digital warranty, bill vault, and product lifecycle management ecosystem.**
> Built with Node.js, Express, MongoDB, Mongoose, JWT, React 18, Vite, and Tailwind CSS.

---

## 🌟 Architecture Overview

```
SmartWarranty/
├── backend/                       # Node.js + Express REST API Server (Port 5000)
│   ├── src/
│   │   ├── config/                # MongoDB & Cloud Storage configurations
│   │   ├── controllers/           # Auth, Product, Warranty, Doc, OCR, Service, Notif, Dashboard
│   │   ├── middleware/            # JWT Auth, Multer Upload, Security, Sanitizer, Error handling
│   │   ├── models/                # User, Product, Warranty, Document, Service, Notification
│   │   ├── routes/                # Clean Express REST routers
│   │   ├── services/              # Email, Reminder Scheduler, OCR/AI Bridge (Pratham)
│   │   └── utils/                 # Expiry calculators, Date utils, Pagination helpers
│   ├── test*.js                   # 9 comprehensive automated test suites (100% passing)
│   ├── Dockerfile                 # Production multi-stage Docker build
│   └── package.json
│
├── frontend/                      # React 18 + Vite + Tailwind CSS Single-Page App (Port 5173)
│   ├── src/
│   │   ├── api/                   # apiClient (Axios + JWT interceptor) & services endpoints
│   │   ├── components/            # Layout, Navbar, Warranty Cards, Modals, Stats, Filters
│   │   ├── context/               # AuthContext, WarrantyContext, ThemeContext
│   │   └── pages/                 # Login, Register, Dashboard, Warranties, Upload, Services
│   ├── .env                       # VITE_API_URL=http://localhost:5000/api
│   └── package.json
│
├── docker-compose.yml             # Single-command MongoDB + Backend deployment
└── package.json                   # Unified root runner scripts
```

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** >= v18.0.0
- **MongoDB** running locally on `mongodb://127.0.0.1:27017/smartwarranty` or MongoDB Atlas URI

---

### 2. Running Locally (Development Mode)

#### A. Backend Setup
```bash
cd backend
npm install
npm run dev
```
*Backend will start on `http://localhost:5000` with live reload.*

#### B. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
*Frontend will launch on `http://localhost:5173`.*

---

### 3. Running Automated Tests

Run the full suite of **9 backend integration and security test suites** with zero external dependencies (powered by embedded in-memory MongoDB):
```bash
cd backend
npm test
```

Test suites verified:
1. `testAuth.js` — User Registration, Login, JWT verification, Bcrypt hashing.
2. `testProduct.js` — Product CRUD, User data isolation & IDOR prevention.
3. `testWarranty.js` — Expiry calculations, dynamic statuses (`ACTIVE`, `EXPIRING_SOON`, `EXPIRED`).
4. `testDocument.js` — Multer document upload, MIME validation, physical file cleanup on delete.
5. `testOcr.js` — OCR AI bridge, confidence scoring, invoice confirmation pipeline.
6. `testService.js` — Service repairs, maintenance logging, dual-resolution routes.
7. `testNotification.js` — Expiry reminder engine, duplicate alert suppression, email dispatch.
8. `testDashboard.js` — MongoDB multi-stage aggregation pipeline, asset value calculations.
9. `testSecurity.js` — Rate limiting, NoSQL injection neutralization, error masking, IDOR guards.

---

## 🔒 Security & Best Practices Implemented

- **No Frontend-Supplied User IDs (Zero IDOR):** All database operations strictly scope queries using `req.user._id` extracted directly from the verified JWT payload.
- **NoSQL Operator Injection Protection:** Middleware sanitizes input bodies and query params to strip MongoDB operators (`$gt`, `$ne`, etc.).
- **Password Hashing:** Salted `bcryptjs` hashing with automatic pre-save hooks and constant-time password comparisons.
- **JWT Authorization:** Bearer token authentication with automated request interceptor and 401 automatic session refresh/clearance.
- **Rate Limiting:** Protects `/api/auth` from brute-force dictionary attacks.
- **Controlled Error Sanitization:** Production errors never leak internal stack traces or database driver specifics to clients.

---

## 🤝 Team Responsibilities & Handover

| Member | Responsibility | Deliverables | Status |
| :--- | :--- | :--- | :--- |
| **Nand Chauhan** | **Core Backend & Full-Stack Integration (~75%)** | Auth, Products, Warranties, Documents, Services, Reminders, Dashboard, Security, Testing, Frontend Integration | **COMPLETED (Phases 1-12)** |
| **Pratham** | **OCR & AI Layer (~25%)** | Document parsing, Gemini / Tesseract OCR implementation | **Abstractions Prepared (`src/services/ocrService.js`)** |

### For Pratham (Connecting Real OCR/AI Model):
The backend includes a dedicated abstraction bridge in `backend/src/services/ocrService.js`.
To connect Google Gemini AI or Tesseract:
1. Open `backend/src/services/ocrService.js`.
2. Replace the simulated extractor logic inside `extractInvoiceData(filePath, mimeType)` with your live Gemini API call (`@google/genai` or `@google/generative-ai`).
3. Return the normalized JSON schema:
   ```json
   {
     "productName": "string",
     "brand": "string",
     "category": "string",
     "purchaseDate": "YYYY-MM-DD",
     "warrantyPeriodMonths": 12,
     "price": 0,
     "serialNumber": "string",
     "storeName": "string",
     "confidence": 0.95
   }
   ```
4. The rest of the workflow (document upload, storage, confirmation, product & warranty creation) is **already fully wired and operational**!

---

## 📬 Postman API Collection
Import `backend/SmartWarranty.postman_collection.json` into Postman to test all 24+ REST endpoints with pre-configured environment variables and Bearer tokens.

## OCR & AI Invoice Extraction Module (`smartwarranty-ocr-ai`)

SmartWarranty includes an integrated, deterministic-first invoice extraction engine (`smartwarranty-ocr-ai`) connected to the Express backend (`backend/src/services/ocrService.js`) and React confirmation modal (`AddEditWarrantyModal.jsx`).

### Pipeline Architecture
1. **Upload & Validation:** Multer (`memoryStorage`, 10 MB limit) validates MIME types (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`).
2. **Text & Image Extraction:**
   - **Digital PDFs:** Extracted in-memory via `pdf2json`.
   - **Scanned / Image-Only PDFs:** Automatically detected when embedded text is empty; renders up to 2 pages via `pdfjs-dist` + `@napi-rs/canvas` and runs `Tesseract.js` OCR (returning a structured `422` error if no readable text exists).
   - **Images (PNG/JPG/WEBP):** Processed via `Tesseract.js`.
3. **Deterministic Indian Invoice Parsing:**
   - Normalizes Indian date formats (`DD/MM/YYYY`, `DD-MMM-YYYY`) to `YYYY-MM-DD` while distinguishing purchase dates from explicit expiry dates.
   - Extracts INR grand totals (`₹`, `INR`, `Rs.`) while excluding subtotals, CGST/SGST/IGST lines, and discounts.
   - Identifies retailer/store name, brand, product name, serial number, invoice number, warranty duration, and maps categories strictly to the `Product` Mongoose schema enum.
4. **Optional Gemini AI Fallback (`@google/genai`):**
   - Activated only when `GEMINI_API_KEY` is configured in `.env` and deterministic extraction misses core fields.
   - Treats OCR text as untrusted data inside delimited tags with strict JSON schema validation.
5. **Human-in-the-Loop Confirmation:**
   - Users review and edit extracted fields in the UI before calling `POST /api/documents/:id/ocr/confirm`, which atomically creates the `Product` and `Warranty` records and prevents duplicate confirmation (`409 Conflict`).

### Environment Variables (`backend/.env`)
```env
NODE_ENV=development
PORT=5000
BASE_URL=http://localhost:5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/smartwarranty
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d

# Optional: Enable Gemini AI fallback for unstructured invoices
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash