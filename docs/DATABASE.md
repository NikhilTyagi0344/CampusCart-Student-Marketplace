# CampusCart Database Architecture (`campuscart`)

CampusCart uses local **MongoDB** (`mongodb://127.0.0.1:27017/campuscart`) with **Mongoose ODM** (`strictQuery: true`). The database comprises **13 collections** designed with normalized `ObjectId` references, compound search indexes, unique constraints, and automatic timestamps.

![Database ER Diagram](./diagrams/er_diagram.png)

---

## Collection Specifications

### 1. `users` (`server/models/User.js`)
Stores registered students and platform administrators.
- **Key Fields:** `fullName`, `email` (unique, lowercase), `rollNumber` (unique sparse, uppercase), `branch`, `academicYear`, `password` (`select: false`, bcrypt hashed in `pre('save')`), `role` (`'student' | 'admin'`, hardcoded `'student'` during public registration), `avatar`, `bio`, `phone`, `hostelOrBlock`, `isSuspended`, `suspensionReason`, `ratingAverage`, `ratingCount`, `recentlyViewed[]` (capped at 15/20), `searchHistory[]`, `blockedUsers[]`, `notificationPreferences`, `lastLoginAt`.
- **Indexes:** `email` (unique), `rollNumber` (unique sparse), `role`, `isSuspended`.

### 2. `categories` (`server/models/Category.js`)
Defines the 15 canonical campus marketplace categories (`Academic Books`, `Engineering Books`, `Scientific Calculators`, `Laptops`, `Smartphones`, `Headphones`, `Electronics`, `Computer Accessories`, `Hostel Essentials`, `Furniture`, `Bicycles`, `Sports Equipment`, `Stationery`, `Lab Equipment`, `Others`).
- **Key Fields:** `name` (unique), `slug` (unique, lowercase), `icon`, `color`, `description`, `isActive`, `displayOrder`.

### 3. `products` (`server/models/Product.js`)
Stores marketplace listings, local media arrays, pricing, and stock state.
- **Key Fields:** `title`, `slug`, `description`, `category` (`ObjectId -> Category`), `categoryName`, `seller` (`ObjectId -> User`), `originalPrice`, `sellingPrice`, `discountPercent` (auto-computed in `pre('validate')`), `condition` (`Brand New | Like New | Good | Fair | Used`), `brand`, `purchaseYear`, `isNegotiable`, `pickupLocation`, `images[]` (`{ url, filename, order }`), `status` (`draft | available | reserved | sold`), `approvalStatus` (`approved | pending | rejected`), `rejectionReason`, `isFeatured`, `viewCount`, `wishlistCount`, `stock`, `tags[]`.
- **Indexes:** Full-text index on `{ title, description, brand, categoryName, tags }`, compound `{ status: 1, approvalStatus: 1, category: 1, sellingPrice: 1 }`, `{ seller: 1, status: 1, createdAt: -1 }`, `{ viewCount: -1 }`, `{ createdAt: -1 }`.

### 4. `carts` (`server/models/Cart.js`)
Stores active checkout items and "Save for Later" entries per student.
- **Key Fields:** `user` (unique `ObjectId -> User`), `items[]` (`{ product, savedForLater, agreedPrice, offerId, addedAt }`).

### 5. `wishlists` (`server/models/Wishlist.js`)
Tracks wishlisted listings and the price at save time to detect price drops.
- **Key Fields:** `user` (unique `ObjectId -> User`), `items[]` (`{ product, priceWhenAdded, addedAt }`).

### 6. `offers` (`server/models/Offer.js`)
Persists multi-round buyer-seller price negotiation and audit trails.
- **Key Fields:** `product`, `buyer`, `seller`, `proposedPrice`, `counterPrice`, `acceptedPrice`, `message`, `sellerMessage`, `status` (`Pending | Accepted | Rejected | Countered | Withdrawn | Expired`), `history[]`, `expiresAt`.
- **Indexes:** `{ product: 1, buyer: 1, status: 1 }`, `{ seller: 1, status: 1, createdAt: -1 }`.

### 7. `orders` (`server/models/Order.js`)
Records campus pickup orders with snapshot pricing and lifecycle history.
- **Key Fields:** `orderNumber` (unique `CC-YYYY-XXXXX`), `buyer`, `seller`, `items[]` (`{ product, titleSnapshot, imageSnapshot, originalPrice, unitPrice, offerId }`), `totalOriginalAmount`, `totalAmount`, `discountSavings`, `pickupLocation`, `pickupSlot`, `buyerNote`, `paymentMethod` (`Campus Pickup - Cash on Meet | Campus Pickup - UPI on Meet`), `status` (`Pending | Accepted | Ready for Pickup | Completed | Cancelled`), `statusHistory[]`, `cancellationReason`, `cancelledBy`, `completedAt`.
- **Concurrency Note:** Checkout executes conditional `Product.findOneAndUpdate({ _id, status: 'available', approvalStatus: 'approved', stock: { $gte: 1 }, seller: { $ne: buyerId } }, { $inc: { stock: -1 }, $set: { status: 'reserved' } })` with compensating rollback on conflict.

### 8. `conversations` (`server/models/Conversation.js`)
Links two participants around a specific listing.
- **Key Fields:** `participants[2]`, `participantKey` (unique sorted participant IDs + product ID), `product`, `lastMessage`, `unreadCounts` (Map), `blockedBy[]`, `isReported`.

### 9. `messages` (`server/models/Message.js`)
Stores individual chat messages with read receipt timestamps.
- **Key Fields:** `conversation` (`ObjectId -> Conversation`), `sender`, `recipient`, `text`, `isRead`, `readAt`.

### 10. `reviews` (`server/models/Review.js`)
Stores verified-purchase seller ratings and comments.
- **Key Fields:** `product`, `order`, `reviewer`, `seller`, `rating` (1–5), `title`, `comment`, `isReported`, `reportReason`, `isHidden`.
- **Indexes:** Unique `{ order: 1, reviewer: 1 }` and `{ product: 1, reviewer: 1 }` preventing duplicate reviews.

### 11. `notifications` (`server/models/Notification.js`)
Stores 14 event types (`product_approved`, `product_rejected`, `new_message`, `new_offer`, `offer_accepted`, `offer_rejected`, `offer_countered`, `new_order`, `order_accepted`, `order_ready`, `order_completed`, `order_cancelled`, `wishlist_price_drop`, `new_review`).
- **Indexes:** `{ recipient: 1, isRead: 1, createdAt: -1 }`.

### 12. `reports` (`server/models/Report.js`)
Stores moderation reports for listings, reviews, conversations, or users (`Pending | Reviewed | Resolved | Dismissed`).

### 13. `activitylogs` (`server/models/ActivityLog.js`)
Records audit events (`USER_REGISTERED`, `USER_LOGIN`, `ADMIN_LOGIN`, `PRODUCT_CREATED`, `PRODUCT_DELETED`, `ORDER_PLACED`, `ORDER_COMPLETED`, `USER_SUSPENDED`, `REPORT_RESOLVED`, etc.) for administrative review.
