# CampusCart – Student Marketplace

> **Buy Smart. Sell Easy. Stay Connected.**  
> A modern, full-stack MERN student marketplace engineered for safe peer-to-peer campus buying, selling, price negotiation, real-time chat, and academic administration.

---

## Key Highlights

- **Modern Student Storefront:** Built with React 18, Vite, Tailwind CSS, Framer Motion, Plus Jakarta Sans & Inter typography, custom SVG brand mark, Light & Dark themes, and responsive mobile bottom navigation.
- **15 Campus Categories & 60 Seeded Listings:** Covers Academic & Engineering Books, Scientific Calculators, Laptops, Smartphones, Headphones, Electronics, Computer Accessories, Hostel Essentials, Furniture, Bicycles, Sports Equipment, Stationery, Lab Equipment, and Others.
- **Hardened Security:** Bcrypt password hashing, HTTP-only JWT cookies, Double-Submit Cookie CSRF (`X-XSRF-TOKEN`), Helmet, restricted CORS, rate limiters, Multer local uploads with binary magic-byte validation, and separated Student/Admin portals.
- **Atomic Commerce & Price Negotiation:** Multi-round offer/counteroffer workflow with server-verified pricing at checkout, atomic conditional single-stock reservation preventing race-condition double purchases, and offline Campus Pickup (`Cash` or `UPI on Meet`).
- **Real-Time Socket.IO Chat & Notifications:** Product-specific private chats with typing indicators, read receipts, user blocking, conversation reporting, and live notification updates across 14 marketplace events.
- **Rule-Based Recommendations & Admin Analytics:** Local preference scoring (browsing history, wishlist, past purchases, condition, popularity) plus a protected Admin Console with Recharts visualizations, moderation queues, activity logs, and formula-safe CSV exports.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS 3.4, React Router 6, Zustand 5, Axios, Framer Motion, Recharts, React Hook Form, Lucide React, React Hot Toast |
| **Backend** | Node.js, Express.js 4, MongoDB, Mongoose 8, Socket.IO 4, JWT, bcrypt 6, Multer 2.5, Helmet 8, Express Validator, Express Rate Limit |
| **Quality & Testing** | Vitest 3, Supertest 7, React Testing Library, ESLint, Prettier, Nodemon, Concurrently |

---

## Project Structure

```text
CampusCart-Student-Marketplace/
├── client/                     # React + Vite frontend (http://localhost:5174)
│   ├── public/favicon.svg
│   └── src/
│       ├── components/         # Brand SVGs, UI controls, ProductCard, Gallery, Uploader, SearchBar
│       ├── hooks/              # useDebounce, useSocket
│       ├── layouts/            # Navbar, Footer, MobileBottomNav, DashboardLayout, AdminLayout, Guards
│       ├── pages/              # All 36 storefront, dashboard, and admin pages
│       ├── services/           # CSRF-aware Axios client & Socket.IO connector
│       ├── store/              # Zustand stores (auth, cart, wishlist, notifications, theme)
│       ├── styles/             # Tailwind CSS & design tokens
│       ├── tests/              # Vitest + React Testing Library test suites
│       └── utils/              # INR formatters, password strength, category icons
├── server/                     # Express + Socket.IO API (http://localhost:5001)
│   ├── config/                 # Environment loader, MongoDB connector, Multer & category config
│   ├── controllers/            # Modular business logic for all resources
│   ├── middleware/             # JWT auth, role guard, CSRF, rate limits, validation, error handler
│   ├── models/                 # 13 Mongoose schemas with indexes & hooks
│   ├── routes/                 # Express route modules & validator chains
│   ├── seeds/                  # Non-destructive MongoDB seed script & 60-item catalog
│   ├── services/               # Local recommendation engine & Recharts analytics aggregations
│   ├── sockets/                # Authenticated Socket.IO handlers
│   ├── tests/                  # Supertest + Vitest integration tests (isolated campuscart_test DB)
│   ├── uploads/seed/           # 60 local studio product thumbnails
│   └── utils/                  # ApiError, JWT helpers, CSV export, activity logger, notifications
└── docs/                       # Holistic academic documentation, diagrams, screenshots & PDF report
```

---

## Local Setup & Commands (Windows / Cross-Platform)

### Prerequisites
- **Node.js** v18+ (tested with v26.15.1)
- **MongoDB** running locally at `mongodb://127.0.0.1:27017`

### Installation & Running Locally

```powershell
# 1. Clone repository and create local environment file
git clone https://github.com/NikhilTyagi0344/CampusCart-Student-Marketplace.git
cd CampusCart-Student-Marketplace
copy .env.example .env

# 2. Install root, server, and client dependencies
npm install

# 3. Populate demo database (15 students, 1 admin, 15 categories, 60 products, orders, chats, reviews)
npm run seed

# 4. Launch Backend (http://localhost:5001) & Frontend (http://localhost:5174) concurrently
npm run dev
```

### Other Root Commands

```powershell
npm run build      # Build production frontend bundle into client/dist
npm test           # Run 18 backend Supertest + frontend Vitest files (40 tests)
npm run lint       # Run ESLint across server and client
```

---

## Local Demo Accounts

| Role | Portal URL | Email | Password |
|---|---|---|---|
| **Primary Student** | `http://localhost:5174/login` | `aarav.sharma@campuscart.edu.in` | `Student@123` |
| **Second Student** | `http://localhost:5174/login` | `ananya.verma@campuscart.edu.in` | `Student@123` |
| **Administrator** | `http://localhost:5174/admin/login` | `admin@campuscart.edu.in` | `Admin@1234` |

*(Demo accounts are strictly for local evaluation. Public administrator registration is disabled.)*

---

## Application Previews

| Homepage (Light) | Homepage (Dark) |
|---|---|
| ![Homepage Light](./docs/screenshots/01-homepage-light.png) | ![Homepage Dark](./docs/screenshots/02-homepage-dark.png) |

| Student Dashboard | Admin Recharts Analytics |
|---|---|
| ![Student Dashboard](./docs/screenshots/05-student-dashboard.png) | ![Admin Analytics](./docs/screenshots/10-admin-analytics.png) |

---

## Holistic Documentation Suite

- [Project Abstract](./docs/ABSTRACT.md)
- [Project Report (Markdown)](./docs/PROJECT_REPORT.md) & [Project Report (A4 PDF)](./docs/CampusCart_Project_Report.pdf)
- [System, ER, DFD & Use Case Diagrams](./docs/DIAGRAMS.md)
- [Database Schema Reference](./docs/DATABASE.md)
- [REST & Socket.IO API Docs](./docs/API.md)
- [Windows Installation Guide](./docs/INSTALLATION.md)
- [Testing & Browser QA Report](./docs/TESTING.md)
- [50 Viva Questions & Answers](./docs/VIVA.md)
- [Project Presentation Slides](./docs/PRESENTATION.md)
- [User Manual](./docs/USER_MANUAL.md)
- [Submission Checklist](./docs/SUBMISSION_CHECKLIST.md)

---

**Author:** Nikhil Tyagi  
**License:** Academic & Educational Assessment Project
