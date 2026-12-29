# CampusCart – Student Marketplace: Project Abstract

**Project Title:** CampusCart – Student Marketplace  
**Tagline:** *Buy Smart. Sell Easy. Stay Connected.*  
**Author:** Nikhil Tyagi  
**Architecture:** MERN Stack (MongoDB, Express.js, React 18, Node.js) + Socket.IO  

---

## Abstract

College students frequently purchase expensive textbooks, scientific calculators, laptops, bicycles, stationery kits, and hostel appliances at the start of an academic year, only to leave them unused once courses conclude. Existing generic classifieds platforms lack campus-specific context, peer accountability, price negotiation workflows tailored to student budgets, and localized campus pickup coordination, while unstructured hostel messaging groups suffer from poor searchability, unverified listings, and stale availability.

**CampusCart – Student Marketplace** addresses this gap through a dedicated, full-stack MERN web application engineered specifically for intra-campus peer-to-peer commerce. The application implements a clean Emerald and Slate shopping storefront (`React 18`, `Vite`, `Tailwind CSS`, `Framer Motion`, `Zustand`, `Recharts`) backed by a hardened `Node.js` and `Express.js` REST + `Socket.IO` server and a 13-collection `MongoDB` database managed via `Mongoose`.

Key engineering capabilities include:
- **Secure Role-Separated Authentication:** Student registration (with password strength evaluation and duplicate roll-number/email guards), separate student and administrator login portals, `bcrypt` password hashing, HTTP-only `JWT` session cookies, Double-Submit Cookie `CSRF` protection (`X-XSRF-TOKEN`), `Helmet`, restricted `CORS`, and rate limiting.
- **Full Listing & Media Pipeline:** Multi-image drag-and-drop uploads stored locally via `Multer` with MIME, extension, and file magic-byte validation, image reordering, automatic discount calculation, draft/sold lifecycle toggles, and wishlist price-drop notifications.
- **Atomic Peer-to-Peer Commerce:** Server-side accepted offer validation and atomic conditional single-stock reservation (`findOneAndUpdate`) preventing race-condition double purchases, paired with offline campus pickup coordination (Cash or UPI on meetup).
- **Real-Time Communication & Engagement:** `Socket.IO` private product conversations with typing indicators, read receipts, user blocking, conversation reporting, and instant notification delivery.
- **Rule-Based Recommendations & Admin Governance:** Local scoring algorithms driven by browsing history, wishlist activity, purchases, and condition metrics alongside a protected Administrator Console offering user suspension, listing moderation, report resolution, live `Recharts` analytics, audit logs, and formula-safe CSV exports.

CampusCart runs 100% locally without external cloud storage, paid APIs, or online payment gateways, and is validated through 40 automated Vitest/Supertest tests and multi-viewport Chromium browser verification.
