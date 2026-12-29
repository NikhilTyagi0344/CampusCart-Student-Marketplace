# CampusCart Architectural & Design Diagrams

Visual diagrams are stored both as rendered high-resolution PNGs in [`docs/diagrams/`](./diagrams/) (for offline academic viewing and PDF embedding) and as Mermaid diagrams below.

---

## 1. System Architecture Diagram

![System Architecture Diagram](./diagrams/system_architecture.png)

```mermaid
flowchart LR
    Client["React 18 + Vite (:5174)\nTailwind CSS • Zustand • Recharts • Framer Motion"]
    API["Express.js API & Socket.IO (:5001)\nHelmet • CORS • CSRF • JWT Cookie • Rate Limiter"]
    Mongo["MongoDB (:27017 / campuscart)\n13 Collections • Atomic Stock Reservation"]
    Disk["Local Disk Storage (/uploads)\nMulter + Magic-Byte Validation"]

    Client -->|"HTTPS/HTTP + X-XSRF-TOKEN"| API
    Client <-->|"Socket.IO WebSocket"| API
    API <-->|"Mongoose ODM"| Mongo
    API <-->|"Image Read/Write"| Disk
```

---

## 2. Database Entity-Relationship (ER) Diagram

![Database ER Diagram](./diagrams/er_diagram.png)

```mermaid
erDiagram
    USERS ||--o{ PRODUCTS : "lists"
    CATEGORIES ||--o{ PRODUCTS : "classifies"
    USERS ||--|| CARTS : "owns"
    USERS ||--|| WISHLISTS : "owns"
    USERS ||--o{ OFFERS : "proposes_or_receives"
    PRODUCTS ||--o{ OFFERS : "negotiated_on"
    USERS ||--o{ ORDERS : "buys_or_sells"
    ORDERS ||--o| REVIEWS : "verified_by"
    CONVERSATIONS ||--o{ MESSAGES : "contains"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ REPORTS : "submits"
    USERS ||--o{ ACTIVITY_LOGS : "triggers"
```

---

## 3. Data Flow Diagram (Level 1 DFD)

![Data Flow Diagram](./diagrams/dfd_diagram.png)

```mermaid
flowchart TD
    Buyer(("Student Buyer"))
    Seller(("Student Seller"))
    Admin(("Administrator"))

    P1["1.0 Auth & Session\n(JWT Cookie, Bcrypt, CSRF)"]
    P2["2.0 Catalog & Search\n(Multer Uploads, Filters, Recommendations)"]
    P3["3.0 Offers & Orders\n(Negotiation, Atomic Stock Lock, Lifecycle)"]
    P4["4.0 Messaging, Reviews & Analytics\n(Socket.IO, Ratings, Recharts, CSV)"]

    D1[("D1: Users & ActivityLogs")]
    D2[("D2: Products, Categories & Disk")]
    D3[("D3: Cart, Wishlist, Offers, Orders")]
    D4[("D4: Conversations, Messages, Reviews, Reports, Notifications")]

    Buyer -->|Credentials| P1
    Buyer -->|Search / Checkout| P2
    Buyer -->|Offer / Order| P3
    Buyer -->|Chat / Review| P4

    Seller -->|Product Form & Photos| P2
    Seller -->|Counteroffer / Handoff| P3
    Seller -->|Chat Reply| P4

    Admin -->|Suspend / Moderate / Export| P4

    P1 <--> D1
    P2 <--> D2
    P3 <--> D3
    P4 <--> D4
```

---

## 4. Use Case Diagram

![Use Case Diagram](./diagrams/use_case_diagram.png)

```mermaid
flowchart LR
    Buyer["Student Buyer"]
    Seller["Student Seller"]
    Admin["Administrator"]

    subgraph CampusCart["CampusCart Marketplace System"]
        UC1["Register & Login (JWT Cookie)"]
        UC2["Search, Filter & Recommendations"]
        UC3["Wishlist & Shopping Cart"]
        UC4["Price Offer & Counteroffer"]
        UC5["Atomic Checkout & Campus Pickup"]
        UC6["Verified 5-Star Seller Review"]
        UC7["Create / Edit Listing & Photos"]
        UC8["Manage Sales & Order Lifecycle"]
        UC9["Real-Time Socket.IO Chat"]
        UC10["Moderate Users, Listings & Reports"]
        UC11["Analytics Dashboard & CSV Export"]
    end

    Buyer --- UC1
    Buyer --- UC2
    Buyer --- UC3
    Buyer --- UC4
    Buyer --- UC5
    Buyer --- UC6
    Buyer --- UC9

    Seller --- UC1
    Seller --- UC7
    Seller --- UC4
    Seller --- UC8
    Seller --- UC9

    Admin --- UC10
    Admin --- UC11
```
