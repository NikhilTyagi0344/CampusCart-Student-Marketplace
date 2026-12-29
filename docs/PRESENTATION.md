# CampusCart – Project Presentation Content (15 Slides)

---

### Slide 1: Title Slide
- **Title:** CampusCart – Student Marketplace
- **Subtitle:** *Buy Smart. Sell Easy. Stay Connected.*
- **Stack:** MongoDB • Express.js • React 18 • Node.js • Socket.IO
- **Author:** Nikhil Tyagi

### Slide 2: Problem Statement
- College students spend heavily on single-semester textbooks, calculators, lab coats, drafters, and cycles.
- Graduating batches discard usable items while incoming freshers overpay retail MRP.
- Hostel WhatsApp/Telegram groups suffer from spam, buried messages, no price filters, and zero accountability.
- Generic external marketplaces lack student trust and require awkward off-campus meetups.

### Slide 3: Proposed Solution & Objectives
- Dedicated intra-campus marketplace with 15 academic and student-life categories.
- Safe peer-to-peer offline pickup (`Cash on Meet` / `UPI on Meet`) with zero commission fees.
- Direct price negotiation (`Make an Offer`, seller `Counteroffer`) and real-time `Socket.IO` chat.
- Verified transaction reviews and protected Admin moderation console.

### Slide 4: Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Zustand, React Router, React Hook Form, Framer Motion, Recharts, Lucide React.
- **Backend:** Node.js, Express.js, Mongoose, JWT (HTTP-only cookies), bcrypt, Multer, Socket.IO, Helmet, Express Validator.
- **Testing & QA:** Vitest, Supertest, React Testing Library, Headless Chromium responsive audit.

### Slide 5: System Architecture
- Layered 4-tier architecture: Presentation (`:5174`), Express/Socket.IO API (`:5001`), MongoDB (`:27017`), Local Disk Storage (`/uploads`).
- *(Insert `docs/diagrams/system_architecture.png`)*

### Slide 6: Database Design (13 Collections)
- `Users`, `Categories`, `Products`, `Carts`, `Wishlists`, `Offers`, `Orders`, `Conversations`, `Messages`, `Reviews`, `Notifications`, `Reports`, `ActivityLogs`.
- Full-text search index, unique compound review constraints, and automatic discount pre-validate hooks.
- *(Insert `docs/diagrams/er_diagram.png`)*

### Slide 7: Security Architecture
- Bcrypt password hashing + `select: false`.
- HTTP-only JWT cookie (`campuscart_token`) + Double-Submit Cookie CSRF (`X-XSRF-TOKEN`).
- Multer upload hardening: MIME type, extension, size limit (5 MB), and binary **magic-byte verification**.
- Role separation (`/login` vs `/admin/login`), rate limiters, Helmet, restricted CORS, formula-safe CSV export.

### Slide 8: Core Buying & Selling Workflow
- Drag-and-drop multi-photo upload with cover reordering and auto-discount badge.
- Multi-facet search (`q`, category, price range, condition, brand, pickup spot, seller rating, sort).
- Wishlist price-drop notifications when sellers lower prices.
- *(Insert `docs/screenshots/01-homepage-light.png` and `03-explore-filters.png`)*

### Slide 9: Atomic Checkout & Price Negotiation
- Offer lifecycle: `Pending -> Countered / Accepted / Rejected / Withdrawn`.
- Server-side offer validation prevents price tampering.
- Atomic conditional `findOneAndUpdate` (`stock >= 1` -> `reserved`) prevents concurrent double-buying of single-stock items.

### Slide 10: Real-Time Communication & Notifications
- `Socket.IO` cookie-authenticated rooms (`user:<id>`, `conversation:<id>`).
- Live typing indicators, read receipts, user blocking, and conversation reporting.
- Real-time notification bell across 14 marketplace events.
- *(Insert `docs/screenshots/08-messages-chat.png`)*

### Slide 11: Student Dashboard & Rule-Based Recommendations
- 7 live KPI cards, 6-month Recharts revenue graph, listing view analytics, and recent activity.
- Local recommendation engine scoring category affinity (browsing, wishlist, purchases), price proximity, condition, and popularity without external AI APIs.
- *(Insert `docs/screenshots/05-student-dashboard.png`)*

### Slide 12: Protected Admin Console & Analytics
- User suspension/reactivation, listing approval/rejection, category management, review moderation, report queue, and activity logs.
- 4 live MongoDB-backed Recharts dashboards + CSV export.
- *(Insert `docs/screenshots/09-admin-dashboard.png` and `10-admin-analytics.png`)*

### Slide 13: Automated Testing & Browser QA
- **18 test files / 40 automated tests passing** (Vitest + Supertest + React Testing Library) against isolated `campuscart_test` DB.
- **0 console errors, 0 failed requests** across 25+ visited pages in Chromium.
- **5 responsive viewports verified:** `375px`, `768px`, `1024px`, `1440px`, `1920px` with zero horizontal overflow.

### Slide 14: Future Scope
- Campus `.edu` OTP email verification.
- QR-code pickup handoff confirmation tokens.
- Semester textbook bundle listings and PWA offline support.

### Slide 15: Conclusion & Q&A
- Complete, locally executable MERN marketplace delivering safe, zero-fee student commerce.
- Thank you — Ready for live demo & Viva Q&A!
