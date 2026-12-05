# GreenRoots Deployment Guide (Vercel + Render + MongoDB Atlas)

This guide walks through deploying the GreenRoots monorepo with **MongoDB Atlas** (database), **Render** (Express API backend), and **Vercel** (React + Vite frontend).

---

## 1. Database: MongoDB Atlas

1. Create a free or dedicated cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with `readWrite` privileges on the `greenroots` database and store its password securely.
3. Under **Network Access**, allow connections from Render's outbound IPs (or `0.0.0.0/0` if using dynamic Render IPs, paired with strong database credentials).
4. Copy the **Drivers** connection string and include the database name:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/greenroots?retryWrites=true&w=majority
   ```
5. (Optional) Seed the Atlas database once from your local machine or a one-off job:
   ```bash
   # Set MONGODB_URI in server/.env to your Atlas URI, then run:
   npm run seed
   ```

---

## 2. Backend API: Render

Create a new **Web Service** on [Render](https://render.com) connected to your repository:

- **Root Directory:** `server`
- **Runtime:** `Node`
- **Build Command:**
  ```bash
  npm install --omit=dev
  ```
- **Start Command:**
  ```bash
  npm start
  ```
- **Health Check Path:** `/api/health`

### Render Environment Variables
| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `5000` (or Render's injected port) |
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `JWT_SECRET` | Cryptographically random 32+ character string |
| `JWT_EXPIRES_IN` | `7d` |
| `CLIENT_URL` | `https://<your-vercel-domain>.vercel.app` |

> **Note on Cross-Domain Auth:** Because the frontend sends both `httpOnly` cookies (`withCredentials: true`) and an `Authorization: Bearer <token>` header from `localStorage`, authentication works reliably even across separate `vercel.app` and `onrender.com` origins.

---

## 3. Frontend SPA: Vercel

Create a new **Project** in [Vercel](https://vercel.com) importing the same repository:

- **Framework Preset:** `Vite`
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

### Vercel Environment Variables
| Key | Value |
|---|---|
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api` |

### SPA Routing Rewrite (`client/vercel.json`)
To ensure client-side React Router routes (such as `/shop`, `/orders/:id`, `/admin`) do not return a 404 on browser refresh, add `client/vercel.json` or configure a rewrite rule in Vercel:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

## 4. Post-Deploy Verification Checklist

1. Visit `https://<your-render-service>.onrender.com/api/health` and verify `200 OK` with `"success": true`.
2. Open `https://<your-vercel-domain>.vercel.app` and verify featured products and farms load without CORS errors.
3. Test registration, login, cart checkout, order detail, reviews, and `/admin` analytics.
4. Confirm `SEED_*` development credentials are removed or rotated in production.
