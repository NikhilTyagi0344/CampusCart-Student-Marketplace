# CampusCart User Manual

Welcome to **CampusCart – Student Marketplace**. This guide covers everyday workflows for Student Buyers, Student Sellers, and Campus Administrators.

---

## 1. Getting Started (Students)

1. Open `http://localhost:5174` in your browser.
2. Click **Register** to create a student account using your Full Name, College Email, Roll Number, Branch, Academic Year, and Password (minimum 8 characters), or click **Login** and use the local demo helper (`aarav.sharma@campuscart.edu.in` / `Student@123`).
3. Toggle Light or Dark Mode anytime using the Sun/Moon icon in the top navigation bar.

---

## 2. Buying on CampusCart

1. **Discover Items:** Browse the 15 categories on the Homepage or open **Explore** (`/explore`) to filter by keyword, price range, condition, brand, pickup landmark, negotiable status, or seller rating.
2. **Inspect Details:** Click any product card to view zoomable photos, discount percentage, seller rating, and pickup spot.
3. **Negotiate (Optional):** On negotiable listings, click **Make an Offer**, propose a price, and track seller counteroffers under **Offers** (`/offers`).
4. **Chat with Seller:** Click **Message Seller** to open a real-time chat thread with typing indicators and read receipts.
5. **Buy Now or Add to Cart:** Use **Add to Cart** (with Save-for-Later support) or **Buy Now** to proceed to `/checkout`.
6. **Campus Pickup Checkout:** Choose a verified campus landmark, preferred meetup window, and offline payment method (`UPI on Meet` or `Cash on Meet`), then confirm your reservation.
7. **Complete & Review:** Meet on campus, inspect the item before paying, and once the seller marks the order **Completed**, submit your verified 5-star review under **Order Details** or **Reviews** (`/reviews`).

---

## 3. Selling on CampusCart

1. Click **Sell Product** (`/sell`) in the header or Student Dashboard sidebar.
2. Drag and drop up to 6 JPG, PNG, or WEBP photos (max 5 MB each). Use the left/right arrows below each thumbnail to set your Cover Photo.
3. Enter title, category, description, original MRP, selling price (discount calculates automatically), condition, brand, purchase year, and campus pickup location.
4. Click **Save as Draft** to finish later, or **Publish Listing** to go live immediately.
5. Manage inventory under **My Listings** (`/dashboard/listings`), respond to offers under **Offers**, and progress buyer orders (`Pending -> Accepted -> Ready for Pickup -> Completed`) under **My Sales** (`/dashboard/sales`).

---

## 4. Administrator Guide

1. Visit `/admin/login` and sign in (`admin@campuscart.edu.in` / `Admin@1234` for local demo).
2. **Admin Overview (`/admin`):** Monitor live student, product, order, and pending report metrics.
3. **Manage Users (`/admin/users`):** Search students and suspend or reactivate accounts.
4. **Manage Products (`/admin/products`):** Approve/reject listings, toggle featured items, and add/toggle marketplace categories.
5. **Manage Orders (`/admin/orders`):** Inspect transactions or cancel disputed reservations to restore stock.
6. **Analytics (`/admin/analytics`):** Review Recharts visualizations for sales revenue, registration trends, top categories, and order status distribution.
7. **Moderation & Logs (`/admin/reports`):** Resolve reported listings/reviews/chats, inspect activity logs, and export CSV reports.
