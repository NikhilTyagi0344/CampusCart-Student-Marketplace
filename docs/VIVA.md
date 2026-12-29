# CampusCart – 50 Viva Questions & Answers

Prepared for 2nd-Year B.Tech Computer Science Holistic Assessment defense, grounded directly in CampusCart’s actual codebase.

---

### Section A: Project Concept & Architecture (Q1–Q10)

1. **What problem does CampusCart solve?**  
   CampusCart provides a dedicated intra-campus marketplace where students buy and sell textbooks, calculators, laptops, cycles, and hostel essentials directly with peers, avoiding middleman fees, generic scam-prone classifieds, and disorganized hostel chat groups.

2. **Why did you choose the MERN stack?**  
   JavaScript/JSON flows uniformly across MongoDB documents, the Node/Express REST & Socket.IO server, and the React 18 frontend, minimizing context switching and simplifying schema-to-UI integration.

3. **Why did you choose Vite over Create React App?**  
   Vite uses native ES modules in development for instant startup and hot module replacement (~800ms), and Rollup chunking in production (`client/vite.config.js`), whereas CRA is deprecated and slower.

4. **How are the frontend and backend connected locally?**  
   The Express server listens on port `5001` and the React Vite dev server runs on port `5174`. Vite proxies `/api`, `/uploads`, and `/socket.io` requests to `http://127.0.0.1:5001` so same-origin cookies and WebSockets work seamlessly.

5. **Why did you separate `server/app.js` from `server/server.js`?**  
   `createApp()` in `app.js` configures Express middleware and routes without calling `httpServer.listen()`, allowing Supertest integration tests (`server/tests/testApp.js`) to run against the Express app directly without port conflicts.

6. **How is state managed on the frontend?**  
   CampusCart uses lightweight **Zustand** stores (`useAuthStore`, `useCartStore`, `useWishlistStore`, `useNotificationStore`, `useThemeStore`) for global reactive state alongside component-local hooks and `react-hook-form`.

7. **Why did you choose Zustand instead of Redux Toolkit?**  
   Zustand requires minimal boilerplate, avoids provider wrapper pyramids, and supports reading/updating state outside React components (such as clearing stale auth state inside Axios 401 response interceptors).

8. **How does CampusCart handle offline/local payments safely?**  
   CampusCart enforces **Campus Pickup & Offline Payment Only** (`Cash on Meet` or `UPI on Meet`). No card numbers, CVVs, or banking credentials are ever collected or stored.

9. **What are the 36 pages supported by CampusCart?**  
   They span public discovery (Home, Explore, Categories, Product Details, Seller Profile, About, Help/FAQ, Safety, 404), student workflows (Register, Login, Dashboard, Sell, Edit, My Listings, Wishlist, Cart, Checkout, Order Confirmation, Purchases, Sales, Order Details, Profile, Edit Profile, Messages, Notifications, Offers, Reviews, Settings), and protected admin console pages (Admin Login, Admin Dashboard, Manage Users, Manage Products, Manage Orders, Analytics, Reported Listings).

10. **How does Light/Dark mode persist across reloads?**  
    `useThemeStore` stores `'light'` or `'dark'` in `localStorage` under `campuscart_theme` (with defensive guards for non-browser environments) and toggles the `dark` class on `document.documentElement` for Tailwind CSS `darkMode: 'class'`.

---

### Section B: Database & Schema Design (Q11–Q20)

11. **How many MongoDB collections does CampusCart use?**  
    Thirteen collections: `Users`, `Categories`, `Products`, `Carts`, `Wishlists`, `Offers`, `Orders`, `Conversations`, `Messages`, `Reviews`, `Notifications`, `Reports`, and `ActivityLogs`.

12. **Why did you enable `mongoose.set('strictQuery', true)`?**  
    In `server/config/db.js`, `strictQuery` strips unrecognized filter keys from Mongoose queries so accidental undefined filters cannot match unintended documents.

13. **How are product discounts calculated?**  
    In `server/models/Product.js`, a `pre('validate')` hook verifies `sellingPrice <= originalPrice` and automatically computes `discountPercent = Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)`.

14. **Which indexes improve search and query speed?**  
    `Product` uses a full-text index across `title`, `description`, `brand`, `categoryName`, and `tags`, plus compound indexes on `(status, approvalStatus, category, sellingPrice)`, `(seller, status, createdAt)`, `viewCount`, and `createdAt`.

15. **How do you prevent duplicate user registrations?**  
    `User` defines unique indexes on `email` and sparse unique index on `rollNumber`, and `authController.registerStudent` checks both before insertion, returning HTTP `409 Conflict`.

16. **How do you prevent duplicate reviews for the same purchase?**  
    `Review.js` declares unique compound indexes on `{ order: 1, reviewer: 1 }` and `{ product: 1, reviewer: 1 }`, backed by controller checks in `reviewController.js`.

17. **How is seller average rating maintained without expensive runtime scans on every card?**  
    Whenever a review is created, edited, or deleted, `recalculateSellerRating()` runs a MongoDB `$group` aggregation on non-hidden reviews and persists `ratingAverage` and `ratingCount` directly on the seller's `User` document.

18. **Why does `Conversation` have a `participantKey` field?**  
    Sorting both participant IDs and combining them with the `productId` (`sortedIds__productId`) inside a unique `participantKey` guarantees only one thread exists per buyer-seller-product pair.

19. **What is stored in `Order.items` snapshots (`titleSnapshot`, `unitPrice`)?**  
    Snapshots preserve the exact product title, thumbnail, and verified price at checkout time even if the seller later edits or deletes the original listing.

20. **How does `seed.js` stay reusable and non-destructive?**  
    `server/seeds/seed.js` checks existing unique `slug`, `email`, and `orderNumber` records before inserting, skipping existing demo documents without wiping user-created records unless `--reset` is explicitly passed.

---

### Section C: Security & Authentication (Q21–Q30)

21. **How are passwords secured in CampusCart?**  
    Passwords are never stored in plaintext. `User.js` hashes passwords using `bcrypt` in a `pre('save')` hook and hides the `password` field by default via `select: false` and `toJSON()`.

22. **Why store JWT in an HTTP-only cookie instead of `localStorage`?**  
    HTTP-only cookies (`campuscart_token`) cannot be read by `document.cookie` JavaScript, protecting user sessions from XSS token theft.

23. **How do you mitigate CSRF attacks when using cookies?**  
    `server/middleware/csrf.js` implements the Double-Submit Cookie pattern: the server sets a readable `XSRF-TOKEN` cookie, and Axios attaches `X-XSRF-TOKEN` on every `POST`, `PUT`, `PATCH`, and `DELETE` request, verified in constant time with `crypto.timingSafeEqual`.

24. **How do you prevent public administrator registration?**  
    `registerStudent` ignores any `role` field in `req.body` and hardcodes `role: 'student'`. Admin routes require both `protect` and `authorizeRoles('admin')`, and admins sign in through the separate `/api/auth/admin-login` endpoint.

25. **Why did you add `GET /api/auth/session` alongside `GET /api/auth/me`?**  
    Calling `/api/auth/me` on page load caused browsers to log a red `401` console error for guest visitors. `/api/auth/session` uses `optionalAuth` and returns `200 { authenticated: false }` cleanly for guests while `/api/auth/me` strictly returns `401`.

26. **How do you secure file uploads in Multer?**  
    `server/config/multer.js` restricts file size (`5 MB`), max files (`6`), MIME types (`image/jpeg`, `image/png`, `image/webp`), extensions, generates random UUID filenames, and inspects **leading magic bytes** on disk (`assertValidUploadedImages`) to reject disguised non-image files.

27. **How is regex injection (ReDoS) prevented during keyword searches?**  
    All user-typed search terms pass through `escapeRegex()` (`server/utils/slugify.js`) before constructing MongoDB `RegExp` queries.

28. **How do you protect CSV exports from spreadsheet formula injection?**  
    `server/utils/csvExport.js` prefixes any cell starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) before quoting CSV cells.

29. **What happens when an admin suspends a student?**  
    `isSuspended` is set to `true` on `User`. Both `loginStudent` and the `protect` middleware check `user.isSuspended` and immediately reject access with HTTP `403 Forbidden`.

30. **How does rate limiting work in CampusCart?**  
    `express-rate-limit` applies a general `/api` limiter and a stricter `authLimiter` on `/register`, `/login`, and `/admin-login` to mitigate brute-force credential attacks.

---

### Section D: Business Logic & Concurrency (Q31–Q40)

31. **How do you prevent two buyers from purchasing the same single-stock product simultaneously?**  
    In `orderController.js`, checkout executes an atomic conditional update:
    `Product.findOneAndUpdate({ _id: pid, status: 'available', approvalStatus: 'approved', stock: { $gte: 1 }, seller: { $ne: buyerId } }, { $inc: { stock: -1 }, $set: { status: 'reserved' } })`.
    MongoDB processes this single-document update atomically; the second concurrent buyer receives `null` and gets HTTP `409 Conflict`.

32. **What happens if the second item in a multi-item cart checkout fails reservation?**  
    The `catch` block triggers `releaseReservedProducts()`, performing a compensating rollback on any products already locked earlier in that checkout request so no orphan reservations remain.

33. **How do you prevent client-side price tampering during checkout?**  
    `createOrder` never reads item prices from `req.body`. It fetches `product.sellingPrice` from MongoDB and checks `Offer.findOne({ buyer, product, status: 'Accepted' })` server-side to apply verified negotiated prices.

34. **What happens when a buyer or seller cancels an active order?**  
    `updateOrderStatus` checks valid transition rules, sets status to `Cancelled`, atomically restores reserved products back to `status: 'available'` and `stock: 1`, logs the transition, and notifies the counterpart.

35. **Can a student buy or offer on their own product?**  
    No. `addToCart`, `createOffer`, `createOrder`, and `createReview` explicitly check `seller.toString() === req.user._id.toString()` and reject self-transactions.

36. **How does the price negotiation state machine work?**  
    A buyer creates a `Pending` offer below `sellingPrice`. The seller can `Accept`, `Reject`, or `Counter` (setting `counterPrice` and `status: 'Countered'`). The buyer can `Withdraw` a pending offer or `Accept/Decline` a counteroffer, with full history recorded in `Offer.history[]`.

37. **How does wishlist price-drop notification work?**  
    When `updateProduct` saves a lower `sellingPrice` than before on an available product, it queries `Wishlist.find({ 'items.product': product._id })` and creates `wishlist_price_drop` notifications pushed live over Socket.IO.

38. **How does your recommendation algorithm work without external AI APIs?**  
    `recommendationService.js` scores candidate listings using local MongoDB signals: category weights from `user.recentlyViewed` (+3), `Wishlist` (+5), and past `Orders` (+4), price proximity within ±40% of the user's average price interest, condition tier bonus, seller `ratingAverage`, popularity (`viewCount` & `wishlistCount`), and discount percentage.

39. **How do "Similar Products" and "Affordable Alternatives" differ?**  
    `Similar Products` filters the same category within `0.4x` to `1.6x` of the viewed product's price sorted by popularity, whereas `Affordable Alternatives` queries strictly cheaper items (`sellingPrice < product.sellingPrice`) in the same category sorted ascending by price.

40. **How are multi-seller shopping carts handled at checkout?**  
    Checkout groups reserved cart items by `seller` ID and creates one `Order` document per seller, enabling each seller to independently accept, prepare, and complete their own campus pickup.

---

### Section E: Real-Time Messaging, Testing & UI/UX (Q41–Q50)

41. **How is Socket.IO authenticated securely?**  
    In `server/sockets/socketHandler.js`, `io.use()` parses the raw HTTP handshake `Cookie` header to extract and verify the `campuscart_token` JWT before permitting socket connection.

42. **How are private chats restricted to participants only?**  
    REST routes call `assertParticipant(conversation, req.user._id)` returning `403` for outsiders, and Socket.IO `conversation:join` checks `conv.participants` before calling `socket.join('conversation:' + id)`.

43. **How do typing indicators and read receipts work?**  
    When typing, the client emits `typing:start` and schedules a 1.1s debounced `typing:stop` event. Opening a conversation calls `GET /api/conversations/:id/messages`, marks unread messages `isRead: true`, resets `unreadCounts`, and emits `message:read` to the chat room.

44. **How do you prevent excessive API queries during live search?**  
    `SearchBar.jsx` uses a custom `useDebounce` hook (`280ms` delay) before querying `/api/products/suggestions`.

45. **How does `DragDropImageUploader` allow reordering images without re-uploading?**  
    Each image entry tracks `{ id, url, file?, isExisting }`. Reordering updates the array index; on submit, existing URLs are sent in `existingImages` JSON order while new `File` objects upload via `multipart/form-data`.

46. **How did you ensure the test suite does not wipe development demo data?**  
    `server/tests/testApp.js` explicitly connects to a separate `mongodb://127.0.0.1:27017/campuscart_test` database, leaving the seeded `campuscart` database untouched.

47. **How did you test the concurrent single-stock race condition?**  
    In `server/tests/ordersOffers.test.js`, two distinct authenticated Supertest buyer agents execute `Promise.all([buyerA.post('/api/orders'), buyerB.post('/api/orders')])` simultaneously; the test asserts statuses `[201, 409]` sorted.

48. **What did live browser QA reveal and fix?**  
    Headless Chromium checks caught a `401` guest boot log (fixed via `/api/auth/session`), window-level chat scrolling (fixed with container `scrollTop`), `375px` navbar overflow (fixed by responsive icon spacing & small mobile wordmark), and pie label clipping (fixed with Donut legend).

49. **What charts are displayed in the Admin Analytics Dashboard?**  
    Four live MongoDB-aggregated Recharts visualizations: Monthly Sales Revenue & GMV Area Chart, Student Registration Trends Line Chart, Top Performing Categories Horizontal Bar Chart, and Order Status Distribution Donut Chart.

50. **What future enhancements could extend CampusCart?**  
    College email domain OTP verification, semester textbook bundle listings, QR-code meetup handoff confirmation tokens, push notifications via Service Workers, and multi-campus tenant isolation.
