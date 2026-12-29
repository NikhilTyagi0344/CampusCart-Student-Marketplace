# CampusCart REST & Socket.IO API Reference

**Base URL:** `http://localhost:5001/api` (proxied on `/api` via Vite at `http://localhost:5174`)  
**Authentication:** HTTP-only `campuscart_token` JWT cookie (or `Authorization: Bearer <token>`).  
**CSRF Protection:** Double-submit cookie (`XSRF-TOKEN`) required as `X-XSRF-TOKEN` header on all `POST`, `PUT`, `PATCH`, and `DELETE` requests.

---

## 1. Health & Authentication (`/api/auth`, `/api/health`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server and MongoDB connection status |
| `GET` | `/api/auth/csrf-token` | Public | Issues and returns `XSRF-TOKEN` cookie value |
| `GET` | `/api/auth/session` | Public (`optionalAuth`) | Non-erroring SPA session probe returning user & badge counts or `authenticated: false` |
| `POST` | `/api/auth/register` | Public | Registers a new `student` account (never allows public admin registration) |
| `POST` | `/api/auth/login` | Public | Authenticates student account and sets HTTP-only cookie |
| `POST` | `/api/auth/admin-login` | Public | Dedicated admin portal login validating `role === 'admin'` |
| `POST` | `/api/auth/logout` | Public | Clears `campuscart_token` HTTP-only cookie |
| `GET` | `/api/auth/me` | Protected | Returns authenticated user profile & unread counts (`401` if guest) |
| `PUT` | `/api/auth/profile` | Protected | Updates profile details and notification preferences |
| `POST` | `/api/auth/avatar` | Protected | Uploads profile image (`multipart/form-data`, `avatar`) with magic-byte check |
| `PUT` | `/api/auth/change-password` | Protected | Verifies current password and saves new bcrypt hash |
| `DELETE` | `/api/auth/search-history` | Protected | Clears user's stored search history |
| `GET` | `/api/auth/sellers/:id` | Public | Returns public seller storefront, ratings, active listings, and reviews |

---

## 2. Categories & Products (`/api/categories`, `/api/products`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/categories` | Public | Lists active categories with live active product counts |
| `GET` | `/api/categories/:slug` | Public | Single category details and product count |
| `POST` | `/api/categories` | Admin | Creates a new category |
| `PUT` | `/api/categories/:id` | Admin | Updates or toggles active state of a category |
| `DELETE` | `/api/categories/:id` | Admin | Deletes an unused category |
| `GET` | `/api/products/homepage` | Public (`optionalAuth`) | Aggregated homepage sections and live DB statistics |
| `GET` | `/api/products` | Public (`optionalAuth`) | Multi-facet search (`q`, `category`, `minPrice`, `maxPrice`, `condition`, `brand`, `pickupLocation`, `negotiable`, `availableOnly`, `minSellerRating`, `sort`, `page`, `limit`) |
| `GET` | `/api/products/suggestions` | Public (`optionalAuth`) | Live search suggestions and user search history |
| `GET` | `/api/products/recommendations` | Public (`optionalAuth`) | Personalized rule-based recommendations and trending products |
| `GET` | `/api/products/my-listings` | Protected | Lists seller's own listings across all statuses (`draft`, `available`, `reserved`, `sold`) |
| `GET` | `/api/products/:id` | Public (`optionalAuth`) | Detailed listing view, increments `viewCount`, updates `recentlyViewed`, returns similar & affordable alternatives |
| `POST` | `/api/products` | Protected | Creates listing with up to 6 Multer-uploaded local images |
| `PUT` | `/api/products/:id` | Owner / Admin | Updates listing, reorders/deletes images, triggers wishlist price-drop alerts |
| `PATCH` | `/api/products/:id/status` | Owner / Admin | Toggles listing status between `available`, `draft`, and `sold` |
| `DELETE` | `/api/products/:id` | Owner / Admin | Deletes listing (blocked if active order exists) and removes local image files |

---

## 3. Cart, Wishlist, Orders & Offers

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/cart` | Protected | Fetches active & saved-for-later items with verified offer pricing and savings summary |
| `POST` | `/api/cart/items` | Protected | Adds available listing (blocks self-listing) |
| `PATCH` | `/api/cart/items/:productId` | Protected | Toggles `savedForLater` flag |
| `DELETE` | `/api/cart/items/:productId` | Protected | Removes single item from cart |
| `DELETE` | `/api/cart` | Protected | Clears active cart items |
| `GET` | `/api/wishlist` | Protected | Lists wishlisted items with price-drop indicators |
| `POST` | `/api/wishlist/toggle` | Protected | Adds/removes product and syncs `Product.wishlistCount` |
| `DELETE` | `/api/wishlist/:productId` | Protected | Removes product from wishlist |
| `POST` | `/api/orders` | Protected | Places Buy Now or Cart pickup order with atomic single-stock lock and server-verified offer pricing |
| `GET` | `/api/orders/purchases` | Protected | Lists buyer's orders |
| `GET` | `/api/orders/sales` | Protected | Lists seller's incoming orders |
| `GET` | `/api/orders/:id` | Participant / Admin | Order detail view and review eligibility check |
| `PATCH` | `/api/orders/:id/status` | Participant / Admin | Transitions `Pending -> Accepted -> Ready for Pickup -> Completed` or `Cancelled` (with stock release) |
| `GET` | `/api/offers` | Protected | Lists sent and received offers |
| `POST` | `/api/offers` | Protected | Submits price proposal on negotiable listing |
| `PATCH` | `/api/offers/:id/respond` | Participant | Handles `accept`, `reject`, `counter`, `withdraw`, `accept_counter`, `reject_counter` |

---

## 4. Messaging, Reviews, Notifications, Reports, Dashboard & Admin

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/conversations` | Protected | Lists user conversations |
| `POST` | `/api/conversations` | Protected | Creates or resumes product-specific chat |
| `GET` | `/api/conversations/:id/messages` | Participant | Fetches messages and marks unread incoming messages read |
| `POST` | `/api/conversations/:id/messages` | Participant | Persists message and broadcasts over Socket.IO |
| `POST` | `/api/conversations/:id/block` | Participant | Blocks or unblocks chat counterpart |
| `POST` | `/api/conversations/:id/report` | Participant | Flags conversation to admin moderation |
| `GET` | `/api/reviews/my` | Protected | Received, written, and eligible completed orders for review |
| `GET` | `/api/reviews/seller/:sellerId` | Public | Public reviews for a seller |
| `POST` | `/api/reviews` | Verified Buyer | Submits 1-5 star review on `Completed` order and updates seller rating |
| `PUT` / `DELETE` | `/api/reviews/:id` | Reviewer | Updates or deletes own review and recalculates seller rating |
| `POST` | `/api/reviews/:id/report` | Protected | Flags inappropriate review |
| `GET` | `/api/notifications` | Protected | Notification list & unread counter |
| `PATCH` | `/api/notifications/read-all` | Protected | Marks all user notifications as read |
| `PATCH` / `DELETE` | `/api/notifications/:id(/read)` | Protected | Marks single notification read or deletes it |
| `POST` | `/api/reports` | Protected | Submits report for listing, review, conversation, or user |
| `GET` | `/api/dashboard/student` | Protected | Student dashboard KPIs, 6-month sales series, view stats, activity |
| `GET` | `/api/admin/analytics` | Admin | Admin KPIs and Recharts time-series / category / order aggregations |
| `GET` | `/api/admin/users` | Admin | Paginated student search & status list |
| `PATCH` | `/api/admin/users/:id/suspend` | Admin | Suspends or reactivates student account |
| `GET` | `/api/admin/products` | Admin | Paginated product moderation list |
| `PATCH` | `/api/admin/products/:id/moderate` | Admin | Approves, rejects, or toggles featured status |
| `GET` | `/api/admin/orders` | Admin | Global order management list |
| `GET` / `PATCH` | `/api/admin/reports(/:id)` | Admin | Views or resolves/dismisses reports |
| `GET` / `PATCH` | `/api/admin/reviews(/:id/moderate)` | Admin | Views or hides/restores reviews |
| `GET` | `/api/admin/activity-logs` | Admin | Platform audit logs |
| `GET` | `/api/admin/export/:type` | Admin | Formula-safe CSV export (`users`, `products`, `orders`, `activity-logs`) |

---

## 5. Socket.IO Real-Time Events

- **Authentication Handshake:** Validates `campuscart_token` HTTP-only cookie and joins personal room `user:<userId>`.
- **Client -> Server Events:** `conversation:join`, `conversation:leave`, `typing:start`, `typing:stop`.
- **Server -> Client Events:** `message:new`, `message:read`, `typing:update`, `conversation:updated`, `notification:new`.
