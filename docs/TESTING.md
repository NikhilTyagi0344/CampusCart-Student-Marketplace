# CampusCart Testing & Quality Assurance Report

This report documents the actual automated test execution and headless Chromium QA verification performed on **CampusCart – Student Marketplace**.

---

## 1. Automated Test Suite Results (`npm test`)

All backend integration tests execute against an isolated test MongoDB database (`mongodb://127.0.0.1:27017/campuscart_test`) so the development `campuscart` database is never altered. Frontend unit and React Testing Library suites run in `jsdom` via Vitest.

### Summary (Latest Run After Final Edits)

| Workspace | Test File | Tests Passed | Coverage Focus |
|---|---|---:|---|
| Server | `tests/auth.test.js` | 4 | CSRF 403 block, student registration, bcrypt hash, student role enforcement, duplicate guard, `/api/auth/session`, HTTP-only cookie login/logout, password change, admin separation, suspended user guard |
| Server | `tests/products.test.js` | 2 | Multer local PNG upload, magic-byte rejection of fake PNGs, auto discount calculation, listing deletion, multi-criteria filtering, `viewCount` increment, wishlist price-drop notification |
| Server | `tests/cartWishlist.test.js` | 1 | Self-add block, cart pricing summary, Save for Later toggle, item removal, wishlist toggle syncing `Product.wishlistCount` |
| Server | `tests/ordersOffers.test.js` | 2 | Counteroffer workflow & server-side checkout price verification, self-purchase block, **concurrent single-stock race guard** (`201` vs `409`), order lifecycle (`Pending -> Completed`), unauthorized access (`403`), cancellation stock rollback |
| Server | `tests/socialAdmin.test.js` | 2 | Participant-only chat privacy (`403`), notifications unread/read-all, verified-purchase review enforcement, duplicate review guard (`409`), seller `ratingAverage` math, admin authorization, analytics API, CSV export, CastError `400` & `404` |
| Server | `tests/recommendations.test.js` | 1 | Category affinity ranking from `recentlyViewed` and `affordableAlternatives` filtering |
| Server | `tests/dashboardReports.test.js` | 2 | Formula-injection sanitization in `toCsv`, Student Dashboard KPI aggregation, report submission & admin resolution hiding flagged product |
| Server | `tests/categoriesAndEdgeCases.test.js` | 2 | Admin category CRUD, in-use category delete protection, draft visibility (`404` to non-owners), offer withdrawal |
| Server | `tests/profile.test.js` | 1 | Profile update, avatar upload + magic-byte validation, public seller storefront |
| Server | `tests/multiSellerCheckout.test.js` | 1 | Multi-seller cart splitting into per-seller orders and compensating rollback on conflict |
| Server | `tests/notificationsAndReviews.test.js` | 1 | Notification deletion and review edit/delete seller rating recalculation |
| Client | `tests/formatters.test.js` | 3 | `formatINR` Indian Rupee formatting, `evaluatePasswordStrength`, `getAssetUrl` |
| Client | `tests/store.test.js` | 2 | Zustand `useThemeStore` light/dark toggle + storage persistence, `useAuthStore` badge counter bounds |
| Client | `tests/components.test.jsx` | 3 | `BrandLogo`, `ProductCard`, `RatingStars` rendering |
| Client | `tests/uiControls.test.jsx` | 4 | `ConditionBadge`, `StatusBadge`, `ConfirmDialog` callbacks, `Pagination`, `EmptyState` |
| Client | `tests/pages.test.jsx` | 4 | `AboutUsPage`, `HelpFaqPage` search filtering, `SafetyGuidelinesPage`, `NotFoundPage` |
| Client | `tests/galleryUploader.test.jsx` | 2 | `ProductImageGallery` thumbnail switching & lightbox zoom, `DragDropImageUploader` reordering & removal |
| Client | `tests/searchAndNav.test.jsx` | 3 | `SearchBar` trimmed submit, `MobileBottomNav` 5-tab routes, `Footer` links |
| **Total** | **18 Test Files** | **40 Tests** | **40 Passed, 0 Failed** |

---

## 2. Production Build & Static Analysis

- **`npm run build` (`vite build`):** Succeeded with zero errors; configured vendor chunk splitting (`react-vendor`, `charts-vendor`, `motion-vendor`) keeping every bundle under 500 KB.
- **`npm run lint` (`eslint` across `server` and `client`):** Exited with `0` errors and `0` warnings (`--max-warnings 0`).

---

## 3. Live Chromium Browser QA & Responsive Verification

Headless Google Chrome (`1440x900` primary sweep + `375px`, `768px`, `1024px`, `1440px`, `1920px` responsive checks) verified the live Vite + Express/Socket.IO application:

- **Console & Network Health:** `0` console errors, `0` uncaught page errors, `0` failed HTTP `4xx/5xx` requests across all public, student, and admin views.
- **Image Integrity:** All 60 local studio product thumbnails (`server/uploads/seed/*.png`) loaded with `naturalWidth > 0`.
- **Responsive Viewport Verification (`scrollWidth <= innerWidth`):**
  - `375px` (Mobile Guest & Logged-in): `scrollWidth = 375`, zero horizontal overflow, sticky `MobileBottomNav` active.
  - `768px` (Tablet): `scrollWidth = 768`, zero overflow.
  - `1024px` (Small Laptop): `scrollWidth = 1024`, zero overflow.
  - `1440px` (Desktop): `scrollWidth = 1440`, zero overflow.
  - `1920px` (Full HD): `scrollWidth = 1920`, zero overflow.

### Issues Uncovered & Fixed During QA
1. **Guest Boot 401 Console Warning:** Initial `/api/auth/me` probe returned `401` when guests visited `/`. Added non-erroring `GET /api/auth/session` (`optionalAuth`) returning `200 { authenticated: false }`, eliminating browser console errors while keeping `/api/auth/me` strictly protected.
2. **Chat Window Jump on Load:** `scrollIntoView()` in `MessagesPage` scrolled the outer document below the navbar. Switched to scrolling `messagesContainerRef.current.scrollTop` internally.
3. **Mobile `375px` Navbar Overflow:** Tightened `< sm` BrandLogo wordmark sizing and navbar icon spacing, reducing `375px` `scrollWidth` from `422px` down to `375px` for both guest and authenticated sessions.
4. **Admin Pie Chart Label Clipping:** Switched `AnalyticsDashboardPage` Order Status chart to a clean Donut chart with a bottom Recharts `<Legend />`.
5. **Category Card Text Truncation:** Replaced single-line `truncate` with `line-clamp-2` on `HomePage` so full category names such as *Computer Accessories* render completely.
6. **Node 26 `localStorage` Guard:** Hardened `useThemeStore.js` and Vitest `setup.js` so `localStorage` checks never throw in non-browser runtimes.
