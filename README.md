# GreenRoots — Direct-From-Farm Organic E-Commerce

GreenRoots is a full-stack organic farming e-commerce platform connecting customers directly with certified organic and regenerative farms.

## Monorepo Structure

```
/client   React 18 + Vite + Tailwind CSS + React Router + Axios
/server   Node.js + Express (MVC) + Mongoose + Zod + JWT + bcrypt
```

## Quick Start

### 1. Environment Variables
Copy the example env files and configure your secrets:
- `server/.env.example` -> `server/.env`
- `client/.env.example` -> `client/.env`

> Note: Set `USE_IN_MEMORY_DB=true` in `server/.env` if you do not have a local MongoDB instance running.

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Seed & Run
```bash
# Start backend API (http://localhost:5000)
npm run dev:server

# Start frontend Vite dev server (http://localhost:5173)
npm run dev:client
```

If using an external MongoDB instance (`USE_IN_MEMORY_DB=false`), seed initial farms and produce with:
```bash
npm run seed
```

### 4. Run Backend Integration Tests
```bash
npm run test:server
```
