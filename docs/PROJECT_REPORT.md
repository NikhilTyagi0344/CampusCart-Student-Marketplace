# CampusCart – Student Marketplace: Project Report

**Project Title:** CampusCart – Student Marketplace  
**Tagline:** *Buy Smart. Sell Easy. Stay Connected.*  
**Author:** Nikhil Tyagi  
**Repository:** https://github.com/NikhilTyagi0344/CampusCart-Student-Marketplace  

---

## 1. Abstract

CampusCart is a locally hosted, full-stack MERN (MongoDB, Express.js, React 18, Node.js) peer-to-peer student marketplace built to help college students buy and sell academic textbooks, scientific calculators, laptops, bicycles, stationery, and hostel essentials directly inside their campus community. Designed with a modern Emerald and Slate e-commerce interface, CampusCart incorporates role-separated authentication, HTTP-only JWT cookies, double-submit CSRF protection, Multer local media uploads with magic-byte verification, atomic single-stock order reservation, multi-round price negotiation, real-time Socket.IO buyer-seller chat, verified-purchase reviews, a local rule-based recommendation engine, and an interactive Recharts administrator analytics console.

---

## 2. Introduction

Every semester, thousands of rupees worth of course textbooks, engineering drawing kits, scientific calculators, lab equipment, electronics, and dorm furnishings sit idle in hostel rooms after exams conclude. Meanwhile, incoming batches purchase identical items new at full retail MRP. CampusCart bridges this gap through a structured, searchable, campus-first marketplace centered on trust, affordability, and zero-fee face-to-face campus handoffs.

---

## 3. Problem Statement

Existing student trading workflows rely on fragmented WhatsApp/Telegram groups or public city-wide classifieds portals, resulting in:
1. Poor discoverability with no price, condition, brand, or category filtering.
2. Unclear availability when sold items remain unedited in chat history.
3. Safety and trust gaps when transacting with anonymous off-campus strangers.
4. No structured price negotiation tracking, verified seller ratings, or moderation tooling.

---

## 4. Objectives

- Build an intuitive, responsive shopping web application (`375px` mobile through `1920px` desktop) with light and dark modes.
- Implement secure student registration, login, and isolated administrator governance.
- Support rich product listings with multi-image drag-and-drop uploads, reordering, auto-discount calculation, and draft/sold states.
- Prevent double-booking of single-stock items via atomic database operations and verify negotiated prices server-side.
- Provide real-time buyer-seller messaging (`Socket.IO`), live notifications, verified transaction reviews, and Recharts analytics.
- Run 100% locally with zero paid APIs, cloud storage dependencies, or real payment gateways.

---

## 5. Existing System

Informal hostel chat broadcasts and general classifieds lack:
- Category taxonomies tailored to B.Tech / university students (e.g., Mini Drafters, Casio ClassWiz calculators, Lab Coats).
- Atomic reservation preventing two students from claiming the same item.
- Automated price-drop alerts on wishlisted items.
- Administrative audit trails, report resolution, and platform analytics.

---

## 6. Proposed System

CampusCart unifies storefront browsing, personal buying/selling dashboards, real-time messaging, price negotiation, and campus administration into one cohesive MERN application:
- **15 Specialized Student Categories** with dynamic listing counts.
- **Offline Campus Pickup Checkout** (`Cash on Meet` / `UPI on Meet`) at designated public campus landmarks.
- **Protected Admin Console** providing user suspension, listing moderation, review moderation, report resolution, and CSV exports.

---

## 7. Software Requirements

| Component | Specification |
|---|---|
| Operating System | Windows 10 / 11 (or Linux / macOS) |
| Runtime | Node.js v18+ (tested on v26.15.1), npm v11+ |
| Database | MongoDB Community Server (tested on 9.0.9) & Mongoose 8.9.5 |
| Frontend Stack | React 18.3, Vite 6, Tailwind CSS 3.4, Zustand 5, Recharts 2.15, Framer Motion 11, React Hook Form 7 |
| Backend Stack | Express 4.21, Socket.IO 4.8, bcrypt 6, jsonwebtoken 9, Multer 2.5, Helmet 8, Express Validator 7 |
| Testing & QA | Vitest 3, Supertest 7, React Testing Library 16, ESLint 8, Prettier 3, Python 3 + ReportLab/Pillow |

---

## 8. Hardware Requirements

| Resource | Minimum | Recommended |
|---|---|---|
| Processor | Dual-Core 2.0 GHz (x64) | Quad-Core Intel i5 / AMD Ryzen 5+ |
| RAM | 4 GB | 8 GB or 16 GB |
| Storage | 2 GB free disk space | 10 GB SSD |
| Display | 1280x720 | 1440x900 / 1920x1080 |

---

## 9. Technology Stack

- **MongoDB + Mongoose:** Document database storing 13 interconnected collections with text and compound indexes.
- **Express.js + Node.js:** Modular MVC REST API server on port `5001` with centralized error handling.
- **React 18 + Vite:** Fast single-page storefront and dashboard UI on port `5174` with vendor chunk optimization.
- **Tailwind CSS + Lucide React:** Design system built around Primary Emerald (`#059669`), Dark Emerald (`#064E3B`), Accent Orange (`#F97316`), Plus Jakarta Sans headings, and Inter body typography.
- **Socket.IO:** Authenticated WebSocket rooms for instant chat, typing indicators, read receipts, and live alerts.

---

## 10. System Architecture

CampusCart follows a 4-layer architecture separating React presentation (`:5174`), hardened Express API & Socket.IO services (`:5001`), MongoDB persistence (`:27017/campuscart`), and local Multer disk media storage (`/uploads`).

![System Architecture Diagram](./diagrams/system_architecture.png)

---

## 11. Database Design

Thirteen Mongoose schemas model users, catalog categories, listings, shopping carts, wishlists, negotiation offers, campus pickup orders, conversations, messages, verified reviews, notifications, reports, and audit logs. See [`DATABASE.md`](./DATABASE.md) for complete field definitions and indexes.

![Database ER Diagram](./diagrams/er_diagram.png)

---

## 12. Module Descriptions

1. **Authentication & Role Access (`authController.js`, `auth.js`, `csrf.js`):** Student registration (hardcoded `student` role), separate `/login` and `/admin/login`, bcrypt hashing, HTTP-only JWT cookies, double-submit CSRF tokens, profile updates, and avatar uploads.
2. **Product Catalog & Media Pipeline (`productController.js`, `multer.js`):** Multi-image uploads (max 6 files, 5 MB), magic-byte verification, cover reordering, auto-discount calculation, draft/sold transitions, and wishlist price-drop triggers.
3. **Advanced Search & Filtering (`productController.js`, `SearchBar.jsx`):** Debounced typeahead suggestions, recent search history, category, min/max price, condition, brand, pickup location, negotiable toggle, seller rating filter, multi-sort, grid/list layout, and pagination.
4. **Shopping Cart, Negotiation & Atomic Orders (`cartController.js`, `offerController.js`, `orderController.js`):** Save-for-later support, multi-round buyer/seller counteroffers, server-side accepted price checks, and atomic conditional `findOneAndUpdate` locking preventing concurrent single-stock overselling.
5. **Real-Time Chat & Notifications (`conversationController.js`, `socketHandler.js`, `notificationController.js`):** Cookie-authenticated Socket.IO rooms, participant-only access, typing status, read receipts, blocking, reporting, and 14 notification triggers.
6. **Verified Reviews & Smart Recommendations (`reviewController.js`, `recommendationService.js`):** Completed-order review enforcement, seller rating aggregation, and local rule-based scoring across browsing, wishlist, purchase history, condition, and popularity.
7. **Admin Governance & Analytics (`adminController.js`, `analyticsService.js`):** User suspension, product moderation, category management, report resolution, activity logs, Recharts aggregations, and formula-safe CSV downloads.

![Level 1 Data Flow Diagram](./diagrams/dfd_diagram.png)

![Use Case Diagram](./diagrams/use_case_diagram.png)

---

## 13. Implementation Highlights

- **36 Functional Frontend Routes** across storefront discovery, student workflows, and protected admin management.
- **60 Pre-Generated Local Studio Product Assets** (`server/uploads/seed/`) paired with an idempotent, non-destructive `seed.js` script covering 15 students, 1 administrator, 15 categories, 10 orders, 7 verified reviews, 4 offers, chat history, and notifications.
- **227+ Explanatory Source-Code Comments** structured for clarity during academic viva review.

---

## 14. Application Screenshots

- Homepage (Light & Dark Mode): `docs/screenshots/01-homepage-light.png`, `02-homepage-dark.png`
- Explore & Filters: `03-explore-filters.png`
- Product Details: `04-product-details.png`
- Student Dashboard: `05-student-dashboard.png`
- Sell Product Uploader: `06-sell-product.png`
- Shopping Cart: `07-shopping-cart.png`
- Real-Time Messages: `08-messages-chat.png`
- Admin Dashboard & Recharts Analytics: `09-admin-dashboard.png`, `10-admin-analytics.png`
- Mobile Responsive (`375px`): `11-mobile-375px.png`

---

## 15. Testing

- **Automated Testing (`npm test`):** 15 Vitest/Supertest test files (35 total tests: 17 backend API integration tests on `campuscart_test` DB + 18 frontend unit/component tests) all passing with zero failures.
- **Static & Build Verification:** `npm run build` and `npm run lint` succeed with 0 errors and 0 warnings.
- **Browser QA:** Headless Chromium sweep across 25+ routes and 5 viewports (`375px`, `768px`, `1024px`, `1440px`, `1920px`) confirmed zero console errors, zero failed network requests, zero broken images, and zero horizontal overflow.

---

## 16. Results

CampusCart delivers a responsive, resilient, and completely self-contained local student marketplace capable of concurrent stock protection, live chat, real-time notifications, data-driven admin analytics, and reproducible Windows setup via `npm install`, `npm run seed`, and `npm run dev`.

---

## 17. Future Enhancements

- College email domain OTP verification for self-service campus onboarding.
- One-time QR meetup confirmation codes scanned during physical handoff.
- Semester textbook bundle listings and PWA offline browsing cache.

---

## 18. Conclusion

CampusCart fulfills all academic and engineering objectives by combining modern UI/UX design with robust database concurrency controls, clean REST + WebSocket architecture, comprehensive automated testing, and thorough documentation.

---

## 19. References

1. MongoDB Documentation — Atomic Operations & Indexing: https://www.mongodb.com/docs/
2. Mongoose ODM v8 Guides: https://mongoosejs.com/docs/
3. Express.js Security Best Practices: https://expressjs.com/en/advanced/best-practice-security.html
4. React 18 & Vite Official Guides: https://react.dev/ and https://vite.dev/
5. Socket.IO v4 Documentation: https://socket.io/docs/v4/
6. Tailwind CSS & Recharts Documentation: https://tailwindcss.com/ and https://recharts.org/
