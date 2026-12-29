# CampusCart Windows & Local Installation Guide

Follow these steps to install and run **CampusCart – Student Marketplace** locally on a Windows machine.

---

## 1. Prerequisites

1. **Node.js (v18+ or v20+ LTS / v26)** and **npm**
2. **MongoDB Community Server** running locally on `127.0.0.1:27017`
3. **Git** (optional for cloning)

---

## 2. Clone & Configure Environment

```powershell
git clone https://github.com/NikhilTyagi0344/CampusCart-Student-Marketplace.git
cd CampusCart-Student-Marketplace
copy .env.example .env
```

Default `.env` values work out of the box for local development:
- `PORT=5001`
- `MONGO_URI=mongodb://127.0.0.1:27017/campuscart`
- `CLIENT_URL=http://localhost:5174`
- `VITE_API_URL=/api`

*(Be sure to replace `JWT_SECRET` and `COOKIE_SECRET` with strong random strings before any shared environment.)*

---

## 3. Install All Dependencies

Run once at the repository root (installs root, `client`, and `server` workspaces):

```powershell
npm install
```

---

## 4. Ensure Local MongoDB Is Running

Start MongoDB if it is not already running as a Windows Service:

```powershell
mongod --dbpath "C:\data\db"
```

*(Create `C:\data\db` first if it does not exist, or pass your configured `mongod.cfg`.)*

---

## 5. Seed the Demo Dataset

Populate 15 categories, 15 student accounts, 1 admin account, 60 products (with pre-bundled local studio images in `server/uploads/seed/`), sample orders, offers, chats, reviews, and notifications:

```powershell
npm run seed
```

To reset and re-seed from scratch:

```powershell
node server/seeds/seed.js --reset
```

---

## 6. Run Development Servers

Launch both Express/Socket.IO (`http://localhost:5001`) and React/Vite (`http://localhost:5174`) together:

```powershell
npm run dev
```

Open `http://localhost:5174` in Chrome or Edge.

---

## 7. Production Build & Automated Tests

```powershell
# Build frontend bundle
npm run build

# Run ESLint across server and client
npm run lint

# Run all Vitest + Supertest integration & unit suites (uses isolated campuscart_test DB)
npm test
```

---

## 8. Local Demo Credentials

- **Student Portal (`/login`):** `aarav.sharma@campuscart.edu.in` / `Student@123`
- **Second Student (`/login`):** `ananya.verma@campuscart.edu.in` / `Student@123`
- **Admin Console (`/admin/login`):** `admin@campuscart.edu.in` / `Admin@1234`
