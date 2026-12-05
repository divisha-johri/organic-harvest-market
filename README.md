# GreenRoots — Direct-From-Farm Organic E-Commerce

GreenRoots is a full-stack farm-to-table e-commerce platform where customers browse and purchase fresh certified organic produce directly from local regenerative farms, track order fulfillment, and leave verified product reviews, while farm administrators manage inventory, partner farms, customer dispatches, and sales analytics.

---

## Features

### Customer Storefront
- **Browse & Discover**: Featured harvests, seasonal aisles, partner farm directory (`/farms`), and debounced URL-synced filtering by search query, category, farm, season, min/max price, sorting, and pagination (`/shop`).
- **Product Details & Reviews**: Origin farm details, harvest dates, stock availability, reusable star ratings, paginated customer reviews, and logged-in create/edit/delete review controls (`/products/:id`).
- **Basket & Checkout**: Persistent cart (`localStorage`) with automatic free-delivery calculation over \$50, shipping address checkout, and Card or Cash on Delivery payment options (`/cart`, `/checkout`).
- **Order Tracking & Cancellation**: Confirmation receipt (`/order-success/:id`), order history (`/orders`), full order detail with 4-stage timeline (`Placed → Packed → Shipped → Delivered`) and self-service cancellation with automatic stock restoration while in the placed stage (`/orders/:id`).
- **Authentication & Profile**: JWT authentication (`httpOnly` cookie + `Bearer` token), bcrypt password hashing, and editable default delivery profile (`/register`, `/login`, `/profile`).

### Admin Operations Console (`/admin`)
- **Aggregated Analytics**: Dedicated `GET /api/admin/stats` MongoDB aggregation dashboard showing gross revenue, order counts by status, customer/product totals, 7-day daily revenue bar chart, low-stock alerts (`stock <= 10`), and top 5 best-selling produce items.
- **Catalog, Farm & Order Management**: Modular `AdminOrders`, `AdminProducts`, and `AdminFarms` consoles supporting full produce and farm CRUD (with delete confirmation modals) and order fulfillment status updates.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v7, Axios, Lucide React
- **Backend:** Node.js, Express (MVC), Mongoose, Zod validation, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `morgan`, `cookie-parser`
- **Database:** MongoDB (with optional `mongodb-memory-server` mode for zero-setup local development & automated tests)
- **Testing:** Node.js built-in test runner (`node --test`) + Supertest

---

## Architecture

```text
greenroots/
├── client/                  # React 18 + Vite + Tailwind CSS SPA
│   └── src/
│       ├── assets/          # Brand SVG assets
│       ├── components/      # Reusable UI (Button, Badge, Modal, Rating, ErrorBoundary, ErrorState, AdminRoute)
│       │   └── admin/       # AdminOrders, AdminProducts, AdminFarms
│       ├── context/         # AuthContext, CartContext, ToastContext
│       ├── hooks/           # useDebounce
│       ├── pages/           # Home, Shop, ProductDetail, Farms, Cart, Checkout, OrderSuccess, Orders, OrderDetail, Profile, Login, Register, AdminDashboard, NotFound
│       ├── services/        # Axios instance (VITE_API_URL) + API helpers
│       └── utils/           # Currency & date formatters
├── server/                  # Express MVC REST API
│   ├── config/              # Env validation & Mongoose DB connection
│   ├── controllers/         # auth, farm, product, review, order, admin controllers
│   ├── middleware/          # protect/authorize, Zod validate, central errorHandler
│   │   └── validators/      # Zod request schemas
│   ├── models/              # User, Farm, Product, Review, Order
│   ├── routes/              # Domain Express routers
│   ├── tests/               # Supertest API integration tests
│   ├── utils/               # apiResponse, appError, asyncHandler, jwt, slugify
│   ├── app.js               # Express app wiring & /api/health
│   └── server.js            # HTTP server & graceful shutdown
├── database/
│   ├── seeds/               # sampleData.json + seed.js / seedData.js
│   └── docs/                # schema.md (ER diagram & collection notes)
├── docs/
│   ├── api.md               # Full REST API reference
│   └── deployment.md        # Vercel, Render, and MongoDB Atlas guide
├── package.json             # Root monorepo scripts
└── .gitignore
```

---

## Local Setup

### 1. Configure Environment Variables
Copy the example files and update secrets as needed:
- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

#### Server (`server/.env`)
| Variable | Description | Example |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | Express listen port | `5000` |
| `MONGODB_URI` | MongoDB Atlas or local connection string (falls back to in-memory if empty) | `mongodb+srv://<username>:<password>@<cluster-host>/greenroots` |
| `JWT_SECRET` | Secret for signing JWTs | `replace_with_strong_random_secret` |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Allowed CORS frontend origin | `http://localhost:5173` |
| `SEED_ADMIN_EMAIL` | Optional seeded admin email | `admin@greenroots.farm` |
| `SEED_ADMIN_PASSWORD` | Optional seeded admin password | `replace_with_admin_password` |
| `SEED_CUSTOMER_EMAIL` | Optional seeded customer email | `clara@example.com` |
| `SEED_CUSTOMER_PASSWORD` | Optional seeded customer password | `replace_with_customer_password` |

#### Client (`client/.env`)
| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | API base URL (`/api` uses Vite dev proxy) | `/api` |

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Seed Database (for persistent MongoDB / Atlas)
```bash
npm run seed
```
*(When `MONGODB_URI` in `server/.env` is empty, `server.js` automatically falls back to ephemeral in-memory MongoDB and seeds sample data on startup.)*

### 4. Run Development Servers & Tests
```bash
# Backend API with nodemon (http://localhost:5000)
npm run dev:server

# Frontend Vite dev server (http://localhost:5173)
npm run dev:client

# Backend integration tests
npm run test:server

# Frontend production build
npm run build:client
```

---

## Demo Credentials (Local Dev Seed)

When seeded with the local development `.env` values in `server/.env`:
- **Admin:** `admin@greenroots.farm` / `GreenRootsAdmin!2026`
- **Customer:** `clara@example.com` / `FreshHarvest!2026`

*(Change these credentials before seeding any staging or production database.)*

---

## API Overview

All responses return `{ success, message, data }`. See [docs/api.md](docs/api.md) for full details.

| Group | Endpoints | Access |
|---|---|---|
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile` | Public / Private |
| **Farms** | `GET /api/farms`, `GET /api/farms/:id`, `POST /api/farms`, `PUT /api/farms/:id`, `DELETE /api/farms/:id` | Public / Admin |
| **Products** | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` | Public / Admin |
| **Reviews** | `GET /api/products/:id/reviews`, `POST /api/products/:id/reviews`, `PUT /api/reviews/:id`, `DELETE /api/reviews/:id` | Public / Owner / Admin |
| **Orders** | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `PATCH /api/orders/:id/cancel`, `GET /api/orders`, `PATCH /api/orders/:id/status` | Private / Owner / Admin |
| **Admin** | `GET /api/admin/stats` | Admin |

---

## Documentation
- [REST API Reference](docs/api.md)
- [Database Schema & ER Diagram](database/docs/schema.md)
- [Production Deployment Guide (Vercel + Render + MongoDB Atlas)](docs/deployment.md)
