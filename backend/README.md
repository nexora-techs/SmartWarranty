# SmartWarranty - Backend API

Production-grade RESTful API for **SmartWarranty**, a digital warranty and product lifecycle management platform.

---

## 🛠️ Tech Stack (Backend)
- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens) & bcryptjs
- **Security**: Helmet, CORS, Rate Limiting, Input Validation
- **File Storage**: Cloud Storage (Multer + Storage Adapter)
- **Scheduled Tasks**: Node-cron (Warranty Expiry Reminders)

---

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── db.js             # MongoDB connection configuration
│   │   └── cloud.js          # Cloud storage configuration (Phase 5)
│   ├── models/               # Mongoose schema models
│   ├── controllers/          # Route controller logic
│   ├── routes/               # API route definitions
│   ├── middleware/           # Auth, error, validation, and upload middleware
│   ├── services/             # Business logic (OCR, Reminder, Notification, Email)
│   ├── utils/                # Helper utilities (Token, Dates, etc.)
│   ├── app.js                # Express app setup, middleware, health-checks
│   └── server.js             # Server bootstrap & process lifecycle
├── .env                      # Environment variables (git-ignored)
├── .env.example              # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18 or higher)
- MongoDB instance (Local MongoDB Community Server or MongoDB Atlas cluster URI)

### 2. Installation
```bash
cd backend
npm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env` and configure your settings:
```bash
cp .env.example .env
```

| Variable | Description | Default |
|---|---|---|
| `PORT` | Port for the Express server to listen on | `5000` |
| `NODE_ENV` | Application environment (`development` / `production` / `test`) | `development` |
| `MONGO_URI` | MongoDB connection URI string | `mongodb://127.0.0.1:27017/smartwarranty` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS | `http://localhost:3000,http://localhost:5173` |
| `JWT_SECRET` | Secret key used for signing JWT tokens | (Set your own secure random key) |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |

### 4. Running the Server

#### Development mode (auto-reload with nodemon):
```bash
npm run dev
```

#### Production mode:
```bash
npm start
```

---

## 🔍 Verification & Health Check

Send a `GET` request to verify the server status:
```http
GET http://localhost:5000/api/health
```

Expected Response:
```json
{
  "success": true,
  "message": "SmartWarranty API health check",
  "data": {
    "status": "UP",
    "uptime": "1.25s",
    "timestamp": "2026-09-28T...",
    "environment": "development",
    "database": "connected"
  }
}
---

## 🔐 Authentication APIs (Phase 2)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a new user (`name`, `email`, `password`, `phone`) | Public |
| `POST` | `/api/auth/login` | Authenticate with credentials and receive JWT | Public |
| `GET` | `/api/auth/me` | Fetch profile of current logged-in user | Private (Bearer Token) |
| `POST` | `/api/auth/logout` | Invalidate/clear client session | Public |

---

## 📦 Product APIs (Phase 3)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/products` | Create product (auto-assigned to authenticated user) | Private (Bearer Token) |
| `GET` | `/api/products` | List user's products (supports `search`, `category`, `brand`, `page`, `limit`) | Private (Bearer Token) |
| `GET` | `/api/products/:id` | Get product by ID (Strict IDOR protection) | Private (Bearer Token) |
| `PUT` | `/api/products/:id` | Update product details | Private (Bearer Token) |
| `DELETE` | `/api/products/:id` | Delete product | Private (Bearer Token) |

---

## 🛡️ Warranty APIs (Phase 4)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/warranties` | Create warranty for a user-owned product | Private (Bearer Token) |
| `GET` | `/api/warranties` | List user's warranties (supports `status=active\|expiring\|expired`, `productId`, `page`, `limit`) | Private (Bearer Token) |
| `GET` | `/api/warranties/:id` | Get single warranty details populated with product information | Private (Bearer Token) |
| `PUT` | `/api/warranties/:id` | Update warranty (automatically recalculates status and expiry) | Private (Bearer Token) |
| `DELETE` | `/api/warranties/:id` | Delete warranty | Private (Bearer Token) |

### Warranty Business Logic & Status Calculation
- **Expiry Computation**: Automatically calculated if duration in months is provided (`warrantyEndDate = startDate + duration`).
- **Dynamic Status**: Governed strictly by the server to prevent client-side status tampering:
  - `ACTIVE`: `daysRemaining > 30`
  - `EXPIRING_SOON`: `0 <= daysRemaining <= 30`
  - `EXPIRED`: `daysRemaining < 0`

---

## 📄 Document Management APIs (Phase 5)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/documents/upload` | Upload document file (`multipart/form-data`, field: `file`, optional: `productId`, `documentType`) | Private (Bearer Token) |
| `GET` | `/api/documents` | List user's documents (supports `productId`, `documentType`, `page`, `limit`) | Private (Bearer Token) |
| `GET` | `/api/documents/:id` | Get single document metadata and download link | Private (Bearer Token) |
| `DELETE` | `/api/documents/:id` | Delete document from storage and database | Private (Bearer Token) |

### Storage & Security Architecture
- **Decoupled Cloud Abstraction**: Controlled via [cloud.js](file:///c:/new%20backend/SmartWarranty/backend/src/config/cloud.js), keeping controller logic decoupled from physical storage providers.
- **Supported Formats**: PDF, JPEG, PNG, WEBP (up to 10MB limit).
- **Physical Cleanup**: Deleting a document removes both the database record and the underlying physical file from storage.

---

## 🤖 OCR / AI Integration Layer (Phase 6)

*Note: Clean backend integration layer. Pratham owns the OCR/AI microservice implementation. When `OCR_SERVICE_URL` is set, requests are forwarded to Pratham's microservice; otherwise, the development mock adapter runs seamlessly.*

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/documents/:id/ocr/extract` | Trigger OCR extraction on an uploaded invoice document | Private (Bearer Token) |
| `POST` | `/api/documents/:id/ocr/confirm` | User-verified confirmation: validates reviewed data, auto-creates Product & Warranty, and links document | Private (Bearer Token) |

### Human-in-the-Loop AI Workflow:
1. **Upload**: User uploads invoice document via `POST /api/documents/upload`.
2. **Extract**: Frontend triggers `POST /api/documents/:id/ocr/extract`. Backend normalizes fields (`productName`, `brand`, `purchaseDate`, `price`, `seller`, `warrantyDuration`, `confidence`).
3. **Verify**: Frontend displays pre-filled editable form to user.
4. **Confirm**: User submits verified data via `POST /api/documents/:id/ocr/confirm`. Backend creates Product, computes Warranty expiry & status, and links document.

---

## 🔧 Service History APIs (Phase 7)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/services` | Log a new service/repair record (`productId`, `serviceDate`, `serviceType`, `serviceProvider`, `serviceCost`, `description`, `documentUrl`) | Private (Bearer Token) |
| `GET` | `/api/services` | List all service records for authenticated user (supports `productId`, `serviceType`, `page`, `limit`) | Private (Bearer Token) |
| `GET` | `/api/services/product/:productId` | List all service records for a specific product | Private (Bearer Token) |
| `GET` | `/api/services/:id` | Dual-resolution: fetch single service record by ID OR get all services for a product ID | Private (Bearer Token) |
| `PUT` | `/api/services/:id` | Update an existing service record | Private (Bearer Token) |
| `DELETE` | `/api/services/:id` | Delete a service record | Private (Bearer Token) |

---

## 🔔 Notification & Reminder APIs (Phase 8)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/notifications` | List user's notifications (supports `isRead=true\|false`, `type`, `page`, `limit`), returns `unreadCount` | Private (Bearer Token) |
| `PUT` | `/api/notifications/:id/read` | Mark single notification as read | Private (Bearer Token) |
| `PUT` | `/api/notifications/read-all` | Mark all unread notifications as read for current user | Private (Bearer Token) |
| `POST` | `/api/notifications/run-reminders` | Trigger automated warranty expiry reminder scan on demand | Private (Bearer Token) |

### Reminder System Architecture
- **Configurable Thresholds**: Controlled via `REMINDER_THRESHOLDS` in `.env` (default: `30,7,1` days and `0` for expired). Not hard-coded.
- **Duplicate Prevention**: Compound index `{ warrantyId: 1, reminderThreshold: 1 }` guarantees that users are never spammed with repeated alerts for the same expiration bracket.
- **Background Cron**: Automated daily execution initialized in [server.js](file:///c:/new%20backend/SmartWarranty/backend/src/server.js) (`0 0 * * *`).
- **Simulated & SMTP Email Dispatch**: Triggers automated warranty expiry alerts via [emailService.js](file:///c:/new%20backend/SmartWarranty/backend/src/services/emailService.js).

---

## 📊 Dashboard APIs (Phase 9)

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/dashboard` | Aggregated metrics (`totalProducts`, `activeWarranties`, `expiringSoon`, `expiredWarranties`, `serviceRecords`, `totalServiceCost`, `totalDocuments`), plus feeds for `recentProducts`, `recentServices`, and `upcomingExpiries` | Private (Bearer Token) |

### High-Performance MongoDB Aggregations
- **Single Round-trip Optimization**: Runs parallel `$facet` and aggregation pipelines to compute summary metrics across collections in milliseconds instead of loading records into memory.
- **Multi-Tenant Isolation**: Every aggregation stage enforces `{ $match: { userId: req.user._id } }`.

---

## 🛡️ Security, Validation & Centralized Error Handling (Phase 10)

- **Rate Limiting**: Brute-force protection on authentication routes (`/api/auth/*`) limiting requests to 30 attempts per 15 minutes per IP.
- **NoSQL Injection Sanitization**: Strips dangerous MongoDB operator keys (`$` and `.`) from user payloads using `express-mongo-sanitize`.
- **Centralized Error Format**: Guarantees all API errors strictly adhere to `{ success: false, message: "..." }`.
- **Mongoose & JWT Error Translation**:
  - `CastError` (bad ObjectId) -> HTTP 400
  - `11000` (Duplicate Key) -> HTTP 400
  - `ValidationError` -> HTTP 400
  - `JsonWebTokenError` / `TokenExpiredError` -> HTTP 401
- **Production Information Leak Prevention**: Stack traces and internal paths are strictly hidden in production (`process.env.NODE_ENV === 'production'`).

---

## 📋 Complete Master API Summary

| Resource | Method | Endpoint | Description |
|---|---|---|---|
| **Health** | `GET` | `/api/health` | System health, uptime & DB status |
| **Auth** | `POST` | `/api/auth/register` | Register new user |
| **Auth** | `POST` | `/api/auth/login` | Authenticate & obtain JWT |
| **Auth** | `GET` | `/api/auth/me` | Fetch authenticated user profile |
| **Auth** | `POST` | `/api/auth/logout` | Client session logout |
| **Products** | `POST` | `/api/products` | Create product (auto-linked to user) |
| **Products** | `GET` | `/api/products` | List products with search, category & pagination |
| **Products** | `GET` | `/api/products/:id` | Get single product (IDOR protected) |
| **Products** | `PUT` | `/api/products/:id` | Update product details |
| **Products** | `DELETE` | `/api/products/:id` | Delete product |
| **Warranties** | `POST` | `/api/warranties` | Create warranty (auto-calculates expiry & status) |
| **Warranties** | `GET` | `/api/warranties` | List warranties (filter by `status=active\|expiring\|expired`) |
| **Warranties** | `GET` | `/api/warranties/:id` | Get single warranty with populated product info |
| **Warranties** | `PUT` | `/api/warranties/:id` | Update warranty (recalculates status) |
| **Warranties** | `DELETE` | `/api/warranties/:id` | Delete warranty |
| **Documents** | `POST` | `/api/documents/upload` | Upload invoice/document file (Multer storage) |
| **Documents** | `GET` | `/api/documents` | List user documents |
| **Documents** | `GET` | `/api/documents/:id` | Get document metadata & file URL |
| **Documents** | `DELETE` | `/api/documents/:id` | Delete document from storage & database |
| **OCR / AI** | `POST` | `/api/documents/:id/ocr/extract` | Trigger AI/OCR invoice extraction |
| **OCR / AI** | `POST` | `/api/documents/:id/ocr/confirm` | User-verified confirmation & auto-creation |
| **Services** | `POST` | `/api/services` | Log product service or repair |
| **Services** | `GET` | `/api/services` | List all service records |
| **Services** | `GET` | `/api/services/product/:productId` | List service history for a product |
| **Services** | `GET` | `/api/services/:id` | Dual-resolution: fetch service by ID or product ID |
| **Services** | `PUT` | `/api/services/:id` | Update service log |
| **Services** | `DELETE` | `/api/services/:id` | Delete service log |
| **Notifications** | `GET` | `/api/notifications` | List notifications & unread count |
| **Notifications** | `PUT` | `/api/notifications/:id/read` | Mark notification as read |
| **Notifications** | `PUT` | `/api/notifications/read-all` | Mark all notifications as read |
| **Notifications** | `POST` | `/api/notifications/run-reminders` | Trigger automated expiry scan on-demand |
| **Dashboard** | `GET` | `/api/dashboard` | Aggregated analytics & activity feeds |

### Running the Entire Automated Test Suite
```bash
npm test
```
Executes all 9 automated test suites in sequence across in-memory MongoDB:
- `testAuth.js` (Authentication & Authorization)
- `testProduct.js` (Product CRUD & IDOR Protection)
- `testWarranty.js` (Warranty Expiry & Status Logic)
- `testDocument.js` (Multer Upload & Cloud Storage)
- `testOcr.js` (OCR Extraction & Confirmation Workflow)
- `testService.js` (Service History & Dual Resolution)
- `testNotification.js` (Reminders & Duplicate Prevention)
- `testDashboard.js` (MongoDB Aggregations & Analytics)
- `testSecurity.js` (NoSQL Injection & Error Responses)








