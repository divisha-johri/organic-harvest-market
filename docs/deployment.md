# GreenRoots Deployment Guide (Vercel + Render + MongoDB Atlas)

This guide covers deploying the GreenRoots monorepo with **MongoDB Atlas** (database), **Render** (Express API backend via `render.yaml`), and **Vercel** (React + Vite frontend via `client/vercel.json`).

---

## 1. Database: MongoDB Atlas

1. Create a cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with `readWrite` permissions on the `greenroots` database.
3. Under **Network Access**, add Render's static outbound IPs (or `0.0.0.0/0` if using dynamic IPs on a free/starter Render service, protected by strong database credentials).
4. Copy the Node.js **Drivers** connection string and include the `greenroots` database name:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/greenroots?retryWrites=true&w=majority
   ```
5. Seed sample farms, products, reviews, and coupons once from your local machine (pointing `server/.env` to your Atlas `MONGODB_URI`, with fresh rotated `SEED_*` passwords):
   ```bash
   npm run seed
   ```

---

## 2. Backend API: Render

You can deploy either via the included [`render.yaml`](../render.yaml) Blueprint at the repository root or by creating a **Web Service** manually on [Render](https://render.com):

- **Root Directory:** `server`
- **Runtime:** `Node`
- **Build Command:**
  ```bash
  npm install
  ```
- **Start Command:**
  ```bash
  npm start
  ```
- **Health Check Path:** `/api/health`

### Server Production Configuration Built In
- **`trust proxy`:** `app.set('trust proxy', 1)` is enabled in `server/app.js` for Render's reverse proxy.
- **CORS Allow-List:** `CLIENT_URL` supports comma-separated origins (for example `https://your-app.vercel.app,https://www.yourcustomdomain.com`).
- **Session Cookies:** In `NODE_ENV=production`, `httpOnly` auth cookies use `secure: true` and `sameSite: 'none'` so authenticated sessions work across Vercel + Render or custom domains.
- **Startup Check:** `validateRequiredEnv()` in `server/config/env.js` fails fast if `JWT_SECRET`, `MONGODB_URI`, or `CLIENT_URL` are missing in production, and logs a clean warning if Razorpay keys are omitted (disabling online payment gracefully while keeping COD active).

---

## 3. Frontend SPA: Vercel

Create a new **Project** on [Vercel](https://vercel.com) importing the same repository:

- **Framework Preset:** `Vite`
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

### API Routing & Same-Site Cookies (`client/vercel.json`)
`client/vercel.json` provides two rewrites:
```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://organic-harvest-market.onrender.com/api/:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Choose either connection pattern:
- **Option A — Same-Site Proxy via `vercel.json` (Recommended):** Leave `VITE_API_URL` unset (or set to `/api`) in Vercel and verify `https://organic-harvest-market.onrender.com` in `client/vercel.json` matches your actual Render service URL. All `/api/*` requests stay first-party on your Vercel domain so cookies remain same-site.
- **Option B — Direct Cross-Origin API Calls:** Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` in Vercel's Environment Variables and add your Vercel domain(s) to `CLIENT_URL` on Render (`withCredentials: true` + `sameSite: 'none'`).

The catch-all `/(.*) -> /index.html` rewrite prevents 404s when reloading client routes such as `/shop`, `/orders/:id`, `/terms`, `/privacy`, `/refund-policy`, `/shipping-policy`, or `/admin`.

---

## 4. Environment Variables Reference

*(Never commit `.env` files or paste real secrets into version control.)*

### Render (`server`) Environment Variables

| Variable | Required | Default / Example Placeholder | Purpose |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | Enables production cookie (`secure: true`, `sameSite: 'none'`) and strict env checks |
| `PORT` | Auto | `5000` | Listen port (Render injects `PORT` automatically) |
| `MONGODB_URI` | Yes | `mongodb+srv://<user>:<password>@<cluster>/greenroots?retryWrites=true&w=majority` | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | `<random-32+-char-secret>` | Secret for signing and verifying JWT session tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration window |
| `CLIENT_URL` | Yes | `https://<your-app>.vercel.app,https://<custom-domain>` | Comma-separated CORS allow-list of allowed frontend origins |
| `RAZORPAY_KEY_ID` | Optional | `rzp_test_<key_id>` | Razorpay Test/Live Key ID; omit to disable online payment gracefully |
| `RAZORPAY_KEY_SECRET` | Optional | `<razorpay_key_secret>` | Server-only Razorpay Key Secret for order creation & HMAC signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | `<razorpay_webhook_secret>` | Secret for verifying `POST /api/payments/webhook` signatures |
| `GOOGLE_CLIENT_ID` | Optional | `<client-id>.apps.googleusercontent.com` | Google OAuth 2.0 Web Client ID for verifying `POST /api/auth/google` ID tokens |
| `SEED_ADMIN_EMAIL` | Optional | `admin@greenroots.farm` | Admin account email used only if running `npm run seed` |
| `SEED_ADMIN_PASSWORD` | Optional | `<strong_admin_password>` | Admin account password used only if running `npm run seed` |
| `SEED_CUSTOMER_EMAIL` | Optional | `clara@example.com` | Sample customer email used only if running `npm run seed` |
| `SEED_CUSTOMER_PASSWORD` | Optional | `<strong_customer_password>` | Sample customer password used only if running `npm run seed` |

### Vercel (`client`) Environment Variables

| Variable | Required | Default / Example Placeholder | Purpose |
|---|---|---|---|
| `VITE_API_URL` | Optional | `/api` or `https://<your-render-service>.onrender.com/api` | API base URL; leave `/api` (or unset) when proxying through `client/vercel.json` |
| `VITE_GOOGLE_CLIENT_ID` | Optional | `<client-id>.apps.googleusercontent.com` | Google OAuth 2.0 Web Client ID; renders **Continue with Google** on Login and Register when set |

*(Do not set `VITE_DEMO_*` variables in production; they are only read when `import.meta.env.DEV` is true.)*

---

## 5. Post-Deploy Verification Checklist

1. Visit `https://<your-render-service>.onrender.com/api/health` and confirm HTTP `200` with `"success": true` and `"database": { "status": "connected" }`.
2. Open `https://<your-vercel-domain>.vercel.app` and verify featured harvests, partner farms, and policy pages (`/terms`, `/privacy`, `/refund-policy`, `/shipping-policy`) load without console or CORS errors.
3. Verify account registration, login, session persistence across refresh (`/api/auth/me`), cart stepper controls, coupon validation (`WELCOME10` on orders ≥ ₹300), Razorpay test checkout / COD checkout, and logout cleanup.
4. Confirm `git status` shows no tracked `.env` files (`server/.env`, `client/.env`).
