# 🌱 GreenRoots: Organic Harvest Market & Farm Café

**GreenRoots** is a full-stack MERN e-commerce platform that connects conscious consumers directly with local organic farms. It has two storefronts, **Harvest Market** (raw farm produce, grains, dairy and pantry staples) and **Farm Café / Fast Food** (freshly prepared farm-to-table meals), plus a protected admin dashboard. It is backed by Google OAuth 2.0 and email sign-in, real-time Indian address and PIN verification, and Razorpay payments.

🔗 **Live frontend (Vercel):** [organic-harvest-market-client.vercel.app](https://organic-harvest-market-client.vercel.app)
⚙️ **Backend API (Render):** [organic-harvest-market.onrender.com](https://organic-harvest-market.onrender.com)
📦 **Repository:** [github.com/divisha-johri/organic-harvest-market](https://github.com/divisha-johri/organic-harvest-market)
🎥 **Demo video:** [Watch the walkthrough](https://drive.google.com/file/d/1hbL8PAoy--gJ_-mzplDUNQpYI_irhO0A/view?usp=sharing)

> The backend runs on Render's free plan, so the first request after a quiet period can take up to a minute while it wakes up. The client retries automatically.

---

## 📑 Contents

1. [Key features](#-key-features)
2. [Tech stack](#-tech-stack)
3. [Architecture](#-architecture)
4. [Security](#-security)
5. [Project structure](#-project-structure)
6. [Getting started](#-getting-started)
7. [Environment variables](#-environment-variables)
8. [Scripts](#-scripts)
9. [Testing](#-testing)
10. [Deployment](#-deployment)
11. [Future improvements](#-future-improvements)

---

## ✨ Key features

### 🛒 Dual storefront
- **Harvest Market (`/shop`):** certified organic vegetables, fruits, grains, cold-pressed oils and dairy, with category, farm and price filters, search, sorting and pagination.
- **Farm Café / Fast Food (`/fast-food`):** a separate prepared-food menu (wood-fired flatbreads, cold-pressed smoothies, farm bowls) that never mixes into the raw produce listings.
- **Farms (`/farms`):** profiles of the partner farms behind the products.
- **Product pages:** farm details, stock status, a "Certified organic" badge where it applies, and customer reviews with star ratings (one review per user per product).
- **Harvest crate (cart):** quantity steppers, a coupon engine (for example `FRESH50`, `ORGANIC20`), automatic shipping and total calculation, and cold-start resilient API retries.
- **Login before cart:** guests who press Add to cart are sent to sign in, then returned to the product with the item added. Carts belong to the signed-in user.
- **Light and dark theme** toggle, with prices shown in rupees (₹) and a mobile-friendly layout.

### 🔐 Authentication
- **Google Sign-In (OAuth 2.0):** one-click sign-in via `@react-oauth/google`, with server-side ID token verification using `google-auth-library` and a fallback for restricted browsers.
- **Email and password:** JWT sessions in an httpOnly cookie (the Bearer header also works), with role-based access for customers and admins.
- **Session hygiene:** logout clears the cookie, stored login data and the cart; a stale or deleted user's token is rejected and the app falls back to guest view.

### 📍 Indian delivery address verification
- **Street and locality autocomplete:** debounced geocoding through OpenStreetMap Photon (`countrycode=IN`) with anti-gibberish checks.
- **6-digit PIN lookup:** the India Post API auto-fills post office or area, city or district, and state or union territory.
- **Mobile validation:** only valid 10-digit Indian numbers (`[6-9]\d{9}`), blocking repetitive or sequential dummy numbers.
- **India only:** the country is fixed, and the server validates the state, PIN and phone again.

### 💳 Payments and orders
- **Razorpay checkout and webhooks:** server-side order creation, HMAC signature verification and webhook handling. The amount is always recomputed on the server from the database, never taken from the browser. Cash on Delivery is also available.
- **Order tracking:** itemised receipts, payment status, an order success page, order detail with a status timeline, and cancellation while an order is still `placed` (stock is restored).
- **Coupons:** validated on the server (expiry, minimum order, usage limits) and applied again when the order is created.

### 🧑‍🌾 Admin dashboard (`/admin`)
- Revenue, order, customer and low-stock statistics with a 7-day revenue chart.
- Create, edit and delete products, farms and coupons.
- View all orders, update order status, and mark Cash on Delivery orders as paid.
- Admin routes are protected twice: an `AdminRoute` guard in the client and `authorize('admin')` on the API.

---

## 🛠️ Tech stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Axios, `@react-oauth/google` |
| **Backend** | Node.js, Express, Zod, JWT, bcryptjs, `google-auth-library` |
| **Database** | MongoDB Atlas, Mongoose |
| **Payments and APIs** | Razorpay (checkout and webhooks), OpenStreetMap Photon geocoding, India Post PIN API |
| **Security** | Helmet, CORS allow-list, express-rate-limit, mongo-sanitize, hpp |
| **Testing** | Jest, Supertest, autocannon (load test) |
| **Deployment** | Vercel (frontend), Render (backend), MongoDB Atlas (database), GitHub auto-deploy |

---

## 🧭 Architecture

```mermaid
flowchart TD
  B["Browser: customer or admin"] --> C["React client<br/>Vite, Tailwind, Router, Context"]
  C -.-> IP["India Post and Photon APIs<br/>address verification"]
  C --> S["Security layer<br/>Helmet, CORS, rate limit, sanitize"]
  S --> A{"JWT cookie valid<br/>and role allowed?"}
  A -->|no| D["401 or 403"]
  A -->|yes| R["Express routes<br/>auth, products, farms, reviews,<br/>orders, coupons, payments, admin"]
  R --> V["Zod validation and error handler"]
  R -.-> RP["Razorpay"]
  V --> M["Mongoose models"]
  M --> DB[("MongoDB Atlas")]
```

A request goes from the browser to the React client, then through the security layer and the auth check, into a route, and finally to MongoDB Atlas. Dashed lines are external services.

---

## 🛡️ Security

| Area | Measure |
| :--- | :--- |
| **Passwords** | Hashed with bcrypt; at least 8 characters with a letter and a number; never returned in any response |
| **Sessions** | JWT in an httpOnly, sameSite cookie (secure in production); logout clears it |
| **Brute force** | Rate limits on login, register and the whole API; temporary account lockout after repeated failed logins |
| **Access control** | Protected routes return 401 or 403; admin routes require the admin role |
| **Input** | Zod schemas on every endpoint, mongo-sanitize against NoSQL injection, hpp, a small request body limit |
| **Headers and origin** | Helmet and a CORS allow-list read from `CLIENT_URL` |
| **Checkout integrity** | Prices, discounts and stock are recomputed on the server; stock is updated atomically so it cannot go negative |
| **Payments** | Razorpay signatures and webhooks are verified before an order is marked paid |
| **Secrets** | Kept only in `.env` files, which are git-ignored; only `.env.example` files are committed |

---

## 📂 Project structure

```text
organic-harvest-market/
├── client/                  # React + Vite frontend (Vercel)
│   └── src/
│       ├── components/      # Navbar, ProductCard, Rating, Modal, admin tabs, Google sign-in
│       ├── context/         # AuthContext, CartContext, ThemeContext, ToastContext
│       ├── pages/           # Home, Shop, FastFood, Farms, Product, Cart, Checkout,
│       │                    # Orders, Order detail, Order success, Login, Register, Admin
│       ├── services/        # Axios API client with cold-start retry interceptor
│       └── utils/           # Formatters and validators
├── server/                  # Node.js + Express REST API (Render)
│   ├── config/              # Environment and database connection
│   ├── controllers/         # Auth, products, farms, reviews, orders, coupons, payments, admin
│   ├── middleware/          # JWT guards, rate limits, error handler, Zod validators
│   ├── models/              # User, Product, Farm, Review, Order, Coupon
│   ├── routes/              # /api/auth, /products, /farms, /reviews, /orders, /coupons, /payments, /admin
│   ├── tests/               # API tests and load test
│   └── server.js
├── database/                # Seed scripts, sample data and schema docs
└── docs/                    # API reference and deployment notes
```

---

## 🚀 Getting started

**Requirements:** Node.js 18 or later and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

1. **Clone** the repository and open the project folder.
2. **Install** all packages: `npm run install:all`
3. **Configure** the server: copy `server/.env.example` to `server/.env` and fill in the values from the table below. Copy `client/.env.example` to `client/.env` too.
4. **Seed** the database once: `npm run seed`
5. **Run** both apps with one command: `npm run dev`
6. Open **http://localhost:5173**. The API runs on http://localhost:5000, and `GET /api/health` reports its status.
7. **Stop** both and free the ports: `npm run stop`

> On Windows PowerShell, use `npm.cmd` instead of `npm` if scripts are blocked. A `start.bat` and `stop.bat` are also included.

**Admin account:** the seed script creates one admin using `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `server/.env`. Reviewers receive these credentials separately; real passwords are never committed to the repository.

---

## 🔧 Environment variables

Exact names and placeholders are in each `.env.example`. Never commit a real `.env` file.

**`server/.env`**

| Variable | Purpose |
| :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas connection string (database name `greenroots`) |
| `JWT_SECRET` | Long random secret (32 characters or more) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Allowed frontend origin(s), for CORS and cookies |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID for server-side token verification |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay keys (use test keys while developing) |
| `RAZORPAY_WEBHOOK_SECRET` | Secret for verifying Razorpay webhooks |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Admin account created by the seed script |

**`client/.env`**

| Variable | Purpose |
| :--- | :--- |
| `VITE_API_URL` | Base URL of the API, for example `https://organic-harvest-market.onrender.com/api` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID for the sign-in button |

If Razorpay keys are missing, online payment is switched off and Cash on Delivery still works.

---

## 📜 Scripts

Run these from the project root.

| Command | What it does |
| :--- | :--- |
| `npm run install:all` | Installs packages in the root, `server` and `client` |
| `npm run seed` | Loads sample farms, products, coupons and the admin account |
| `npm run dev` | Starts the API and the client together, freeing ports 5000 and 5173 first |
| `npm run stop` | Frees ports 5000 and 5173 |
| `npm run test:server` | Runs the API tests |
| `npm run build:client` | Builds the production frontend |
| `npm --prefix server run load` | Runs the autocannon load test |

---

## ✅ Testing

- **API tests (Jest and Supertest):** registration and login, protected routes returning 401 and 403, admin-only access, logout clearing the cookie, and rejection of a token whose user no longer exists. Run `npm run test:server`.
- **Load test:** `npm --prefix server run load` uses autocannon against the API.
- **Manual flow:** sign up, search, add to cart, apply a coupon, check out, view the order, then sign in as admin and update its status.

---

## ☁️ Deployment

| Part | Platform | Notes |
| :--- | :--- | :--- |
| Frontend | Vercel | Root directory `client`, framework Vite, `VITE_API_URL` set, all routes rewritten to `index.html` |
| Backend | Render | Root directory `server`, build `npm install`, start `npm start`, health check `/api/health` |
| Database | MongoDB Atlas | Network Access must allow the server, and use a dedicated database user |

Both platforms redeploy automatically on each push to `main`. Step-by-step notes and the full variable list are in [`docs/deployment.md`](docs/deployment.md). After deploying, set `CLIENT_URL` on Render to the Vercel address and add the Razorpay webhook URL `https://<your-api>/api/payments/webhook`.

---

## 🔮 Future improvements

- Move to TypeScript for stronger type safety.
- Go live with Razorpay after business verification.
- Email or SMS order updates and abandoned-cart reminders.
- Weekly subscription boxes and a referral coupon.
- Facebook login, and restricting the Atlas network access list to the server's addresses.

---

## 📄 Documentation

- [`docs/api.md`](docs/api.md): API reference
- [`database/docs/schema.md`](database/docs/schema.md): database schema
- [`docs/deployment.md`](docs/deployment.md): deployment guide
