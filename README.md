# GreenRoots — Direct-From-Farm Organic E-Commerce

GreenRoots is a full-stack farm-to-table e-commerce platform where customers browse and purchase fresh certified organic produce directly from local regenerative farms, track order fulfillment, and leave verified product reviews, while farm administrators manage inventory, partner farms, customer dispatches, and sales analytics.

---

## Screenshots

> Add your UI screenshots (`.png`, `.jpg`, `.webp`) to `docs/screenshots/` and embed them below. *(No image files currently exist in `docs/screenshots/`.)*

<!-- Example once screenshots are added to docs/screenshots/:
![Home Page](docs/screenshots/home.png)
![Harvest Market](docs/screenshots/shop.png)
![Admin Dashboard](docs/screenshots/admin.png)
-->

---

## Live Links

- **Frontend (Vercel):** `https://<your-vercel-domain>.vercel.app` *(replace after deploying `client/`)*
- **Backend API (Render):** `https://<your-render-service>.onrender.com` *(replace after deploying `server/`)*
- **API Health Check:** `https://<your-render-service>.onrender.com/api/health`

---

## Demo Video

- [Watch GreenRoots Demo Video](https://drive.google.com/file/d/1hbL8PAoy--gJ_-mzplDUNQpYI_irhO0A/view?usp=sharing)

Walks through guest browsing, login required before adding to cart, checkout, order success, and admin orders.

---

## Demo Credentials

When seeded with the local development `.env` configuration (`npm run seed` or automatic in-memory fallback):

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@greenroots.farm` | `GreenRootsAdmin!2026` | Accesses `/admin` analytics, product/farm CRUD, and all order status updates |
| **Customer** | `clara@example.com` | `FreshHarvest!2026` | Places orders, cancels placed orders, and writes/edits/deletes own reviews |

*(Always rotate seeded credentials before seeding any staging or production database.)*

---

## Features

### Customer Storefront
- **Browse & Discover**: Featured harvests, seasonal aisles, partner farm directory (`/farms`), and debounced URL-synced filtering by search query, category, farm, season, min/max price (`₹`), sorting, and pagination (`/shop`).
- **Product Details & Reviews**: Origin farm details, harvest dates, stock availability, reusable star ratings (`Rating`), paginated customer reviews, and logged-in create/edit/delete review controls (`/products/:id`).
- **Basket & Checkout**: Persistent cart (`localStorage`) displaying Indian Rupee (`₹`) prices with unit labels, automatic free-delivery calculation over `₹50`, shipping address checkout, and Card or Cash on Delivery payment options (`/cart`, `/checkout`).
- **Order Tracking & Cancellation**: Confirmation receipt (`/order-success/:id`), order history (`/orders`), full order detail with 4-stage timeline (`Placed → Packed → Shipped → Delivered`) and self-service cancellation with automatic stock restoration while in the placed stage (`/orders/:id`).
- **Authentication & Profile**: JWT authentication (`httpOnly` cookie + `Bearer` token), password visibility toggles on `/login` and `/register`, and editable default delivery profile (`/profile`).

### Admin Operations Console (`/admin`)
- **Aggregated Analytics**: Dedicated `GET /api/admin/stats` MongoDB aggregation dashboard showing gross revenue, order counts by status, customer/product totals, 7-day daily revenue bar chart, low-stock alerts (`stock <= 10`), and top 5 best-selling produce items.
- **Catalog, Farm & Order Management**: Modular `AdminOrders`, `AdminProducts`, and `AdminFarms` consoles supporting full produce and farm CRUD (with delete confirmation modals) and order fulfillment status updates.

### High-Traffic Resilience
- Response gzip `compression`, `15s` request timeouts, `60s` `node-cache` on public read routes (auto-invalidated on mutations), Mongoose connection pooling (`maxPoolSize: 20`) with automatic reconnects, MongoDB indexes, atomic stock updates (`$inc` with `stock >= quantity`), and graceful `SIGTERM`/`SIGINT`/fatal-error shutdown.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v7, Axios, Lucide React
- **Backend:** Node.js, Express (MVC), Mongoose, Zod validation, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `compression`, `node-cache`, `morgan`, `cookie-parser`
- **Database:** MongoDB / MongoDB Atlas (with automatic `mongodb-memory-server` fallback when `MONGODB_URI` is empty or `NODE_ENV=test`)
- **Testing & Load Testing:** Node.js built-in test runner (`node --test`), Supertest, Autocannon

---

## Architecture

```mermaid
flowchart TD
  subgraph Users["1. Users"]
    U_Guest["Guest Visitor"]
    U_Customer["Logged-in Customer"]
    U_Admin["Farm Admin"]
  end

  subgraph Client["2. React Client"]
    C_Pages["Pages (Home, Shop, Cart, Checkout, Profile, Admin)"]
    C_Context["Context (AuthContext, CartContext, ThemeContext, ToastContext)"]
    C_LoginCheck{"User logged in?"}
    C_Redirect["Redirect to /login (save pending cart item)"]
    C_Axios["Axios Service (api.js, cookies and Bearer JWT)"]
  end

  subgraph Security["3. Security Layer"]
    S_Middleware["Helmet, CORS, Rate Limit, Mongo Sanitize"]
    S_AuthCheck{"JWT cookie valid and role allowed?"}
    S_Denied["401 Unauthorized / 403 Forbidden"]
  end

  subgraph Backend["4. Express Routes and Controllers"]
    B_Zod["Zod Request Validation"]
    B_Routes["Routes and Controllers: Auth, Catalog, Reviews, Orders, Coupons, Admin Stats"]
    B_Error["Central Error Handler (AppError and errorMiddleware)"]
  end

  subgraph OrderPipeline["5. Order Pipeline"]
    O_Recompute["Recompute Item Prices, Shipping and Tax"]
    O_Coupon["Validate and Apply Coupon"]
    O_Stock["Atomic Stock Decrement (stock >= quantity)"]
    O_PayMethod{"Payment method?"}
    O_COD["Cash on Delivery (status: pending, paymentStatus: pending)"]
    O_Online["Online (Razorpay HMAC SHA256 verify + webhook)"]
  end

  subgraph DataLayer["6. Data Layer"]
    D_Models["Mongoose Models (User, Farm, Product, Review, Coupon, Order)"]
    D_Atlas[("MongoDB Atlas")]
    D_Memory[("In-Memory MongoDB Fallback")]
  end

  subgraph External["External Services"]
    E_IndiaPost["India Post Pincode API (api.postalpincode.in)"]
    E_Razorpay["Razorpay Test Mode (Checkout + Webhooks)"]
  end

  U_Guest --> C_Pages
  U_Customer --> C_Pages
  U_Admin --> C_Pages

  C_Pages --> C_Context
  C_Pages -.->|"Optional pincode auto-fill"| E_IndiaPost
  C_Context -->|"Add to cart / Checkout"| C_LoginCheck
  C_LoginCheck -->|"No"| C_Redirect
  C_LoginCheck -->|"Yes"| C_Axios

  C_Axios --> S_Middleware
  S_Middleware --> S_AuthCheck
  S_AuthCheck -->|"No"| S_Denied
  S_AuthCheck -->|"Yes (protected routes)"| B_Zod
  S_Middleware -.->|"Public catalog and health routes"| B_Zod

  B_Zod -->|"Valid"| B_Routes
  B_Zod -->|"Invalid payload"| B_Error
  B_Routes -.->|"Operational error"| B_Error
  B_Routes --> O_Recompute

  O_Recompute -.->|"Optional coupon code"| O_Coupon
  O_Recompute --> O_PayMethod
  O_Coupon --> O_PayMethod

  O_PayMethod -->|"Cash on Delivery"| O_COD
  O_PayMethod -->|"Online"| O_Online
  O_COD --> O_Stock
  O_Online -.->|"Optional when keys configured"| E_Razorpay
  E_Razorpay -.->|"Payment captured / webhook"| O_Online
  O_Online -->|"Signature verified"| O_Stock

  B_Routes --> D_Models
  O_Stock --> D_Models
  D_Models --> D_Atlas
  D_Models -.->|"If MONGODB_URI empty"| D_Memory
```

---

## Local Setup

### 1. Configure Environment Variables
Copy the example files and fill in your values:
- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

#### Server (`server/.env`)
| Variable | Required | Description | Example |
|---|---|---|---|
| `NODE_ENV` | No | Runtime environment (`development`, `production`, `test`) | `development` |
| `PORT` | No | Express listen port | `5000` |
| `MONGODB_URI` | Prod: Yes | MongoDB Atlas or local URI (empty triggers ephemeral in-memory DB) | `mongodb+srv://<username>:<password>@<cluster-host>/greenroots?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Secret key used to sign/verify JWTs | `replace_with_a_long_random_secret_string` |
| `JWT_EXPIRES_IN` | No | JWT expiration duration | `7d` |
| `CLIENT_URL` | Prod: Yes | Comma-separated CORS allow-list of allowed frontend origins | `http://localhost:5173` |
| `RAZORPAY_KEY_ID` | No | Razorpay Test Key ID (leave empty to disable online payments gracefully) | `rzp_test_replace_with_key_id` |
| `RAZORPAY_KEY_SECRET` | No | Razorpay Test Key Secret (server-only, never exposed to client) | `replace_with_razorpay_key_secret` |
| `RAZORPAY_WEBHOOK_SECRET` | No | Secret configured on Razorpay dashboard webhook for HMAC verification | `replace_with_razorpay_webhook_secret` |
| `SEED_ADMIN_EMAIL` | No | Admin email created by `npm run seed` | `admin@greenroots.farm` |
| `SEED_ADMIN_PASSWORD` | No | Admin password created by `npm run seed` | `replace_with_admin_password` |
| `SEED_CUSTOMER_EMAIL` | No | Customer email created by `npm run seed` | `clara@example.com` |
| `SEED_CUSTOMER_PASSWORD` | No | Customer password created by `npm run seed` | `replace_with_customer_password` |

#### Client (`client/.env`)
| Variable | Required | Description | Example |
|---|---|---|---|
| `VITE_API_URL` | No | API base URL (defaults to `/api` via Vite dev proxy) | `/api` |

### 2. Install Dependencies
```bash
npm run install:all
```

### 2b. Optional: Enable Razorpay Payments (TEST Mode)
1. Sign in to the [Razorpay Dashboard](https://dashboard.razorpay.com/) and switch the top toggle to **Test Mode**.
2. Go to **Settings → API Keys → Generate Test Key**, and copy the **Key Id** (`rzp_test_...`) and **Key Secret**.
3. Paste `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` into `server/.env` (never commit or expose secrets). If omitted, checkout disables **Pay Online** cleanly and uses **Cash on Delivery**.
4. *(Optional)* For webhooks (`payment.captured`, `payment.failed`), point a Razorpay Test Webhook at `POST /api/payments/webhook` and set `RAZORPAY_WEBHOOK_SECRET` in `server/.env`.
5. In the Razorpay Test Mode popup, use Razorpay's test UPI ID (`success@razorpay`) or test cards from Razorpay's Test Mode docs to verify payment capture, signature verification, and stock deduction.

### 3. Seed Database (for MongoDB / Atlas)
```bash
npm run seed
```
*(When `MONGODB_URI` in `server/.env` is empty, `server.js` falls back to ephemeral in-memory MongoDB and seeds sample data automatically on startup.)*

### 4. Run Servers, Tests & Load Benchmark
```bash
# Start backend first, wait for /api/health, then start Vite frontend (one command)
npm run dev

# Stop processes on ports 5000 & 5173
npm run stop

# Or run individually:
npm run dev:server
npm run dev:client

# Backend API integration tests (15 tests)
npm run test:server

# Autocannon load test (with backend running on port 5000)
npm --prefix server run load

# Frontend production build
npm run build:client
```

---

## Security

- **Password Hashing:** User passwords are salted and hashed with `bcryptjs` (`12` rounds) in `User.js` `pre('save')` hook and excluded from queries by default (`select: false`).
- **Authentication & Session Handling:** JWTs are issued in both `httpOnly` cookies (`greenroots_token`, `sameSite: 'none'` and `secure: true` in production behind `trust proxy: 1`; `sameSite: 'lax'` in development) and Bearer tokens. Client Axios interceptors clear tokens and reset auth state automatically on `401` responses.
- **Role-Based & Ownership Authorization:** Public registration always assigns `role: 'customer'`. Admin routes enforce `protect` + `authorize('admin')` on the backend and `AdminRoute` on the frontend; orders and reviews verify resource ownership or admin role.
- **Input Validation & Error Responses:** Every request body, query, and route parameter is validated against Zod schemas (`validateMiddleware.js`), with standardized `{ success, message, data }` error envelopes via `errorMiddleware.js`.
- **Transport & Concurrency Safeguards:** Configured `helmet` security headers, origin-restricted `cors` (`CLIENT_URL`), `1mb` JSON payload limit, `15s` request timeouts, atomic inventory decrements (`stock >= quantity`) preventing negative stock, and `.gitignore` exclusions for all `.env` files.

---

## API Overview

All endpoints return `{ success, message, data }`. See [docs/api.md](docs/api.md) for detailed query parameters and payloads.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & MongoDB connection health check |
| `POST` | `/api/auth/register` | Public | Register a new `customer` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT cookie + token |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Private | Get authenticated user's profile |
| `PUT` | `/api/auth/profile` | Private | Update name, phone, and default shipping address |
| `GET` | `/api/farms` | Public | List active farms with product counts (cached 60s, max 50/page) |
| `GET` | `/api/farms/:id` | Public | Get single farm and its active produce (cached 60s) |
| `POST` | `/api/farms` | Admin | Create a partner farm |
| `PUT` | `/api/farms/:id` | Admin | Update partner farm details |
| `DELETE` | `/api/farms/:id` | Admin | Delete farm (blocked with `409` if products are linked) |
| `GET` | `/api/products` | Public | Filter (`search`, `category`, `farm`, `season`, `minPrice`, `maxPrice`), sort, paginate (cached 60s, max 50/page) |
| `GET` | `/api/products/:id` | Public | Get single produce item with origin farm details (cached 60s) |
| `POST` | `/api/products` | Admin | Create produce listing |
| `PUT` | `/api/products/:id` | Admin | Update produce listing |
| `DELETE` | `/api/products/:id` | Admin | Delete produce listing |
| `GET` | `/api/products/:id/reviews` | Public | Paginated reviews and rating summary for a product |
| `POST` | `/api/products/:id/reviews` | Private | Submit review (`1–5` stars, max `500` chars; one per user per product) |
| `PUT` | `/api/reviews/:id` | Owner / Admin | Edit review and recalculate product rating |
| `DELETE` | `/api/reviews/:id` | Owner / Admin | Delete review and recalculate product rating |
| `POST` | `/api/orders` | Private | Place order (server-side pricing, atomic stock decrement) |
| `GET` | `/api/orders/my` | Private | Get logged-in user's paginated orders |
| `GET` | `/api/orders/:id` | Owner / Admin | Get full order details |
| `PATCH` | `/api/orders/:id/cancel` | Owner / Admin | Cancel placed order (`pending`/`confirmed`) and restore stock |
| `GET` | `/api/orders` | Admin | List all orders (paginated, max 50/page) |
| `PATCH` | `/api/orders/:id/status` | Admin | Update fulfillment status and/or `paymentStatus` (`pending`, `paid`, `failed`, `refunded`) |
| `GET` | `/api/payments/config` | Public | Report whether online payment keys are configured (`onlinePaymentEnabled`) |
| `POST` | `/api/payments/create-order` | Private | Recompute order amount, create Razorpay order & `awaiting_payment` order |
| `POST` | `/api/payments/verify` | Private | Verify HMAC SHA256 payment signature, mark paid, and reduce stock |
| `POST` | `/api/payments/webhook` | Public (HMAC) | Verify webhook signature and handle `payment.captured` / `payment.failed` |
| `POST` | `/api/coupons/validate` | Private | Validate coupon code and compute server-side discount |
| `GET` | `/api/coupons/available` | Private | List active, non-expired coupons eligible for the user |
| `GET` | `/api/admin/stats` | Admin | Aggregated revenue, status counts, customer/product counts, low-stock alerts, 7-day revenue series, and top 5 products |

---

## Documentation
- [REST API Reference](docs/api.md)
- [Database Schema & ER Diagram](database/docs/schema.md)
- [Production Deployment Guide (Vercel + Render + MongoDB Atlas)](docs/deployment.md)
