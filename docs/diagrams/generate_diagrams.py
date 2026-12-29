"""
Generates four clean, high-resolution architectural diagrams for CampusCart:
1. system_architecture.png
2. er_diagram.png
3. dfd_diagram.png
4. use_case_diagram.png
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.dirname(__file__)
W, H = 1600, 1040

EMERALD = (5, 150, 105)
DARK_EMERALD = (6, 78, 59)
MINT_BG = (236, 253, 245)
ORANGE = (249, 115, 22)
ORANGE_BG = (255, 247, 237)
NAVY = (17, 24, 39)
SLATE_BG = (248, 250, 252)
BORDER = (203, 213, 225)
MUTED = (100, 116, 139)
WHITE = (255, 255, 255)
BLUE = (37, 99, 235)
BLUE_BG = (239, 246, 255)


def font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def new_canvas(title, subtitle):
    img = Image.new("RGB", (W, H), SLATE_BG)
    draw = ImageDraw.Draw(img)
    draw.rectangle([0, 0, W, 110], fill=DARK_EMERALD)
    draw.text((48, 24), title, fill=WHITE, font=font(32, True))
    draw.text((48, 68), subtitle, fill=(209, 250, 229), font=font(18, False))
    draw.rounded_rectangle([W - 290, 32, W - 48, 78], radius=14, fill=EMERALD)
    draw.text((W - 266, 44), "CampusCart MERN", fill=WHITE, font=font(19, True))
    return img, draw


def box(draw, x, y, w, h, title, lines, fill=WHITE, outline=EMERALD, header_fill=None):
    draw.rounded_rectangle([x, y, x + w, y + h], radius=16, fill=fill, outline=outline, width=3)
    if header_fill:
        draw.rounded_rectangle([x, y, x + w, y + 46], radius=14, fill=header_fill)
        draw.rectangle([x, y + 30, x + w, y + 46], fill=header_fill)
        draw.text((x + 16, y + 11), title, fill=WHITE, font=font(17, True))
        ty = y + 58
    else:
        draw.text((x + 16, y + 14), title, fill=NAVY, font=font(18, True))
        ty = y + 46
    for ln in lines:
        draw.text((x + 16, ty), ln, fill=MUTED if header_fill else NAVY, font=font(14, False))
        ty += 23


def draw_label_pill(draw, cx, cy, label):
    f = font(13, True)
    bb = draw.textbbox((0, 0), label, font=f)
    tw = bb[2] - bb[0]
    pw = tw + 20
    draw.rounded_rectangle(
        [cx - pw // 2, cy - 13, cx + pw // 2, cy + 13],
        radius=9,
        fill=WHITE,
        outline=BORDER,
        width=2,
    )
    draw.text((cx - tw // 2, cy - 8), label, fill=NAVY, font=f)


def arrow(draw, x1, y1, x2, y2, color=NAVY, label=None, label_t=0.5):
    draw.line([(x1, y1), (x2, y2)], fill=color, width=3)
    ang = math.atan2(y2 - y1, x2 - x1)
    size = 11
    p1 = (x2 - size * math.cos(ang - 0.45), y2 - size * math.sin(ang - 0.45))
    p2 = (x2 - size * math.cos(ang + 0.45), y2 - size * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), p1, p2], fill=color)
    if label:
        mx = int(x1 + (x2 - x1) * label_t)
        my = int(y1 + (y2 - y1) * label_t)
        draw_label_pill(draw, mx, my, label)


def polyline_arrow(draw, pts, color=NAVY, label=None, label_pt=None):
    for i in range(len(pts) - 1):
        draw.line([pts[i], pts[i + 1]], fill=color, width=3)
    x1, y1 = pts[-2]
    x2, y2 = pts[-1]
    ang = math.atan2(y2 - y1, x2 - x1)
    size = 11
    p1 = (x2 - size * math.cos(ang - 0.45), y2 - size * math.sin(ang - 0.45))
    p2 = (x2 - size * math.cos(ang + 0.45), y2 - size * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), p1, p2], fill=color)
    if label and label_pt:
        draw_label_pill(draw, label_pt[0], label_pt[1], label)


def build_system_architecture():
    img, draw = new_canvas(
        "System Architecture Diagram",
        "Layered MERN Client-Server, Real-Time Socket.IO & Local Storage Architecture",
    )

    box(
        draw, 40, 150, 395, 760,
        "1. Presentation Layer (React 18 + Vite :5174)",
        [
            "• 36 Pages (Storefront, Dashboard, Admin)",
            "• Tailwind CSS + Plus Jakarta Sans / Inter",
            "• Light & Dark Mode (Zustand + localStorage)",
            "• React Hook Form Client Validation",
            "• Recharts Data Visualizations",
            "• Framer Motion Micro-interactions",
            "",
            "State & Transport:",
            "• Zustand (Auth, Cart, Wishlist, Notify)",
            "• Axios Client (withCredentials + CSRF)",
            "• Socket.IO Client (Chat & Live Alerts)",
            "• Vite Dev Proxy (/api, /uploads, /socket.io)",
        ],
        fill=WHITE, outline=BLUE, header_fill=BLUE,
    )

    box(
        draw, 580, 150, 440, 760,
        "2. Application & API Layer (Express :5001)",
        [
            "Security Middleware Pipeline:",
            "• Helmet HTTP Headers & Restricted CORS",
            "• Double-Submit Cookie CSRF (X-XSRF-TOKEN)",
            "• HTTP-Only JWT Auth + Role Guard",
            "• Express Rate Limiter & Input Validator",
            "• Multer + Magic-Byte File Verification",
            "",
            "Controllers & Domain Services:",
            "• Auth, Categories, Products & Filters",
            "• Atomic Single-Stock Order Reservation",
            "• Price Negotiation & Offer Counterflow",
            "• Rule-Based Recommendation Engine",
            "• Verified Purchase Review Aggregator",
            "• Socket.IO Chat & Notification Rooms",
            "• Admin Moderation & CSV Formula Export",
        ],
        fill=WHITE, outline=EMERALD, header_fill=DARK_EMERALD,
    )

    box(
        draw, 1170, 150, 390, 430,
        "3. Database Layer (MongoDB :27017)",
        [
            "Database: campuscart (13 Collections)",
            "• Users, Categories, Products",
            "• Carts, Wishlists, Orders",
            "• Offers, Reviews, Notifications",
            "• Conversations, Messages",
            "• Reports, ActivityLogs",
            "• Text, Compound & Unique Indexes",
            "• Atomic findOneAndUpdate Locks",
        ],
        fill=MINT_BG, outline=EMERALD, header_fill=EMERALD,
    )

    box(
        draw, 1170, 620, 390, 290,
        "4. Local Media Storage (Disk)",
        [
            "Served via Express Static (/uploads)",
            "• /uploads/products/ (User Uploads)",
            "• /uploads/avatars/ (Profile Photos)",
            "• /uploads/seed/ (60 Studio Assets)",
            "• Max 5 MB / file, 6 files / product",
            "• Auto-cleanup on Listing Delete",
        ],
        fill=ORANGE_BG, outline=ORANGE, header_fill=ORANGE,
    )

    arrow(draw, 435, 360, 580, 360, BLUE, "HTTP + Cookie")
    arrow(draw, 435, 560, 580, 560, EMERALD, "Socket.IO WS")
    arrow(draw, 1020, 360, 1170, 360, DARK_EMERALD, "Mongoose ODM")
    arrow(draw, 1020, 740, 1170, 740, ORANGE, "Multer Disk I/O")

    img.save(os.path.join(OUT_DIR, "system_architecture.png"))


def build_er_diagram():
    img, draw = new_canvas(
        "Database Entity-Relationship (ER) Diagram",
        "13 MongoDB Collections, Primary/Foreign ObjectId References & Cardinality",
    )

    # Row 1: Users | Products | Wishlists & Carts | Categories
    box(draw, 40, 155, 300, 210, "Users", ["_id (PK), email (UQ), rollNo (UQ)", "role (student|admin), bcrypt hash", "branch, year, ratingAverage", "recentlyViewed[], blockedUsers[]"], header_fill=DARK_EMERALD)
    box(draw, 430, 155, 355, 220, "Products", ["_id (PK), seller -> Users", "category -> Categories, price, discount", "condition, pickupLocation, images[]", "status (draft|avail|reserved|sold)", "approvalStatus, stock, viewCount"], header_fill=DARK_EMERALD)
    box(draw, 875, 155, 300, 200, "Wishlists & Carts", ["user -> Users (UQ)", "Carts: items[{product, offerId}]", "Wishlists: items[{product, price}]"], header_fill=DARK_EMERALD)
    box(draw, 1265, 155, 295, 200, "Categories", ["_id (PK), name (UQ), slug (UQ)", "icon, color, description", "isActive, displayOrder"], header_fill=DARK_EMERALD)

    # Row 2: Offers | Orders | Reviews | Notifications
    box(draw, 40, 445, 310, 210, "Offers", ["_id (PK), product -> Products", "buyer -> Users, seller -> Users", "proposed, counter, acceptedPrice", "status (Pending..Expired), history[]"], header_fill=DARK_EMERALD)
    box(draw, 430, 445, 355, 225, "Orders", ["_id (PK), orderNumber (UQ)", "buyer -> Users, seller -> Users", "items[{product, unitPrice, offerId}]", "totalAmount, pickupLocation", "status (Pending..Completed|Cancel)"], header_fill=DARK_EMERALD)
    box(draw, 875, 445, 310, 210, "Reviews", ["_id (PK), order -> Orders (UQ)", "product -> Products, seller -> Users", "reviewer -> Users, rating (1-5)", "comment, isReported, isHidden"], header_fill=DARK_EMERALD)
    box(draw, 1250, 445, 310, 210, "Notifications", ["_id (PK), recipient -> Users", "actor -> Users, type (14 events)", "title, message, link, isRead"], header_fill=DARK_EMERALD)

    # Row 3: Conversations | Messages | Reports & ActivityLogs
    box(draw, 100, 745, 370, 200, "Conversations", ["_id (PK), participantKey (UQ)", "participants[2] -> Users, product -> Products", "lastMessage, unreadCounts, blockedBy[]"], header_fill=DARK_EMERALD)
    box(draw, 580, 745, 360, 200, "Messages", ["_id (PK), conversation -> Conversations", "sender -> Users, recipient -> Users", "text, isRead, readAt, timestamps"], header_fill=DARK_EMERALD)
    box(draw, 1050, 745, 450, 200, "Reports & ActivityLogs", ["Reports: reporter -> Users, targetType, status", "ActivityLogs: actor -> Users, action, entityType", "description, ipAddress, createdAt"], header_fill=DARK_EMERALD)

    # Clean non-overlapping orthogonal & straight arrows
    arrow(draw, 340, 255, 430, 255, EMERALD, "1:N lists")
    arrow(draw, 785, 255, 875, 255, ORANGE, "M:N saved")
    polyline_arrow(draw, [(1412, 155), (1412, 130), (620, 130), (620, 155)], BLUE, "1:N classifies", (1020, 130))
    arrow(draw, 608, 375, 608, 445, DARK_EMERALD, "1:N ordered")
    polyline_arrow(draw, [(475, 375), (475, 408), (195, 408), (195, 445)], ORANGE, "1:N offers", (315, 408))
    arrow(draw, 785, 550, 875, 550, BLUE, "1:1 review")
    arrow(draw, 470, 845, 580, 845, EMERALD, "1:N msgs")

    img.save(os.path.join(OUT_DIR, "er_diagram.png"))


def build_dfd_diagram():
    img, draw = new_canvas(
        "Data Flow Diagram (Level 1 DFD)",
        "End-to-End Student, Admin & Real-Time Data Flows across CampusCart Processes",
    )

    box(draw, 50, 170, 240, 145, "Student Buyer", ["Registers / Logs In", "Searches & Filters", "Negotiates & Orders"], fill=BLUE_BG, outline=BLUE, header_fill=BLUE)
    box(draw, 50, 430, 240, 145, "Student Seller", ["Uploads Listings", "Accepts / Counters", "Completes Pickup"], fill=MINT_BG, outline=EMERALD, header_fill=EMERALD)
    box(draw, 50, 700, 240, 145, "Administrator", ["Moderates Content", "Resolves Reports", "Exports CSV / Charts"], fill=ORANGE_BG, outline=ORANGE, header_fill=ORANGE)

    box(draw, 480, 150, 330, 140, "1.0 Auth & Profile", ["JWT Cookie + Bcrypt", "CSRF Validation", "Role Access Guard"], fill=WHITE, outline=DARK_EMERALD, header_fill=DARK_EMERALD)
    box(draw, 480, 340, 330, 140, "2.0 Catalog & Search", ["Multer Local Uploads", "Multi-Facet Filter", "Recommendations"], fill=WHITE, outline=DARK_EMERALD, header_fill=DARK_EMERALD)
    box(draw, 480, 530, 330, 150, "3.0 Offers & Orders", ["Counteroffer Flow", "Atomic Stock Lock", "Pickup Lifecycle"], fill=WHITE, outline=DARK_EMERALD, header_fill=DARK_EMERALD)
    box(draw, 480, 730, 330, 150, "4.0 Chat & Analytics", ["Socket.IO Messaging", "Verified Reviews", "Recharts & CSV"], fill=WHITE, outline=DARK_EMERALD, header_fill=DARK_EMERALD)

    stores = [
        (1060, 165, 480, 110, "D1: Users & ActivityLogs", ["Credentials, Roles, Recently Viewed, Audit Trails"]),
        (1060, 330, 480, 120, "D2: Products, Categories & Uploads", ["Listings, Auto-Discounts, Local Image Files"]),
        (1060, 505, 480, 130, "D3: Cart, Wishlist, Offers & Orders", ["Reserved Stock, Agreed Prices, Status History"]),
        (1060, 695, 480, 160, "D4: Messages, Reviews, Reports & Alerts", ["Persisted Chats, Star Ratings, Admin Queue"]),
    ]
    for x, y, w, h, t, l in stores:
        box(draw, x, y, w, h, t, l, fill=MINT_BG, outline=EMERALD)

    arrow(draw, 290, 215, 480, 215, BLUE, "Credentials", 0.45)
    polyline_arrow(draw, [(290, 275), (345, 275), (345, 600), (480, 600)], BLUE, "Checkout Req", (385, 600))
    arrow(draw, 290, 475, 480, 405, EMERALD, "Listing Form", 0.42)
    arrow(draw, 290, 775, 480, 795, ORANGE, "Moderation", 0.48)

    arrow(draw, 810, 215, 1060, 215, DARK_EMERALD, "Read / Write")
    arrow(draw, 810, 405, 1060, 390, DARK_EMERALD, "Query / Save")
    arrow(draw, 810, 595, 1060, 570, DARK_EMERALD, "Atomic Lock")
    arrow(draw, 810, 800, 1060, 775, DARK_EMERALD, "Log / Emit")

    img.save(os.path.join(OUT_DIR, "dfd_diagram.png"))


def build_use_case_diagram():
    img, draw = new_canvas(
        "Use Case Diagram",
        "Actor Capabilities Across Student Buyers, Student Sellers & Campus Administrators",
    )

    draw.rounded_rectangle([380, 140, 1220, 960], radius=24, fill=WHITE, outline=DARK_EMERALD, width=4)
    draw.text((660, 155), "CampusCart Marketplace System", fill=DARK_EMERALD, font=font(24, True))

    box(draw, 50, 210, 240, 160, "Student Buyer", ["Browses, Searches", "Buys & Negotiates", "Reviews & Chats"], fill=BLUE_BG, outline=BLUE, header_fill=BLUE)
    box(draw, 50, 520, 240, 160, "Student Seller", ["Lists Products", "Uploads Photos", "Manages Sales"], fill=MINT_BG, outline=EMERALD, header_fill=EMERALD)
    box(draw, 1310, 360, 240, 190, "Administrator", ["Audits Platform", "Moderates Listings", "Views Analytics", "Exports CSV"], fill=ORANGE_BG, outline=ORANGE, header_fill=ORANGE)

    buyer_cases = [
        (430, 220, "Register & Login (JWT Cookie)"),
        (430, 290, "Search, Filter & View Recommendations"),
        (430, 360, "Manage Wishlist & Shopping Cart"),
        (430, 430, "Propose Price Offer / Counteroffer"),
        (430, 500, "Checkout & Track Campus Pickup"),
        (430, 570, "Submit Verified 5-Star Seller Review"),
    ]
    seller_cases = [
        (430, 660, "Create / Edit Listing + Reorder Photos"),
        (430, 730, "Accept / Reject / Counter Buyer Offers"),
        (430, 800, "Accept Order -> Ready -> Complete Sale"),
        (430, 870, "Real-Time Socket.IO Chat & Alerts"),
    ]
    admin_cases = [
        (830, 250, "Suspend / Reactivate Student Accounts"),
        (830, 330, "Approve / Reject / Feature Listings"),
        (830, 410, "Manage 15+ Product Categories"),
        (830, 490, "Moderate Reviews & Resolve Reports"),
        (830, 570, "Inspect Recharts Analytics Dashboard"),
        (830, 650, "Audit Activity Logs & Export CSV"),
    ]

    for x, y, txt in buyer_cases:
        draw.rounded_rectangle([x, y, x + 350, y + 48], radius=24, fill=BLUE_BG, outline=BLUE, width=2)
        draw.text((x + 18, y + 14), txt, fill=NAVY, font=font(15, True))
        draw.line([(290, 280), (x, y + 24)], fill=BLUE, width=2)

    for x, y, txt in seller_cases:
        draw.rounded_rectangle([x, y, x + 350, y + 48], radius=24, fill=MINT_BG, outline=EMERALD, width=2)
        draw.text((x + 18, y + 14), txt, fill=NAVY, font=font(15, True))
        draw.line([(290, 600), (x, y + 24)], fill=EMERALD, width=2)

    for x, y, txt in admin_cases:
        draw.rounded_rectangle([x, y, x + 350, y + 50], radius=25, fill=ORANGE_BG, outline=ORANGE, width=2)
        draw.text((x + 18, y + 15), txt, fill=NAVY, font=font(15, True))
        draw.line([(1310, 455), (x + 350, y + 25)], fill=ORANGE, width=2)

    img.save(os.path.join(OUT_DIR, "use_case_diagram.png"))


if __name__ == "__main__":
    build_system_architecture()
    build_er_diagram()
    build_dfd_diagram()
    build_use_case_diagram()
    print("Generated all 4 architectural diagrams in", OUT_DIR)
