"""
Generates a professionally formatted A4 Academic Project Report PDF
at docs/CampusCart_Project_Report.pdf using ReportLab, embedding
CampusCart's verified architectural diagrams and live Chromium screenshots.
"""
import os
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

BASE_DIR = os.path.dirname(__file__)
OUT_PDF = os.path.join(BASE_DIR, "CampusCart_Project_Report.pdf")
DIAG_DIR = os.path.join(BASE_DIR, "diagrams")
SHOT_DIR = os.path.join(BASE_DIR, "screenshots")

EMERALD = colors.HexColor("#059669")
DARK_EMERALD = colors.HexColor("#064E3B")
ORANGE = colors.HexColor("#F97316")
NAVY = colors.HexColor("#111827")
MUTED = colors.HexColor("#4B5563")
MINT_BG = colors.HexColor("#ECFDF5")
BORDER = colors.HexColor("#D1D5DB")


def draw_header_footer(canvas, doc):
    page_num = canvas.getPageNumber()
    canvas.saveState()
    if page_num > 1:
        # Running Header
        canvas.setStrokeColor(EMERALD)
        canvas.setLineWidth(0.8)
        canvas.line(20 * mm, A4[1] - 16 * mm, A4[0] - 20 * mm, A4[1] - 16 * mm)
        canvas.setFont("Helvetica-Bold", 8.5)
        canvas.setFillColor(DARK_EMERALD)
        canvas.drawString(20 * mm, A4[1] - 13.5 * mm, "CampusCart – Student Marketplace")
        canvas.setFont("Helvetica", 8.5)
        canvas.setFillColor(MUTED)
        canvas.drawRightString(A4[0] - 20 * mm, A4[1] - 13.5 * mm, "Project Report")

        # Running Footer
        canvas.setStrokeColor(BORDER)
        canvas.line(20 * mm, 16 * mm, A4[0] - 20 * mm, 16 * mm)
        canvas.setFont("Helvetica", 8.5)
        canvas.setFillColor(MUTED)
        canvas.drawString(20 * mm, 11 * mm, "Author: Nikhil Tyagi | Buy Smart. Sell Easy. Stay Connected.")
        canvas.drawRightString(A4[0] - 20 * mm, 11 * mm, f"Page {page_num}")
    else:
        # Decorative cover page accent strip
        canvas.setFillColor(DARK_EMERALD)
        canvas.rect(0, A4[1] - 28 * mm, A4[0], 28 * mm, stroke=0, fill=1)
        canvas.setFillColor(EMERALD)
        canvas.rect(0, A4[1] - 31 * mm, A4[0], 3 * mm, stroke=0, fill=1)
        canvas.setFillColor(ORANGE)
        canvas.rect(0, 0, A4[0], 5 * mm, stroke=0, fill=1)
    canvas.restoreState()


def build_styles():
    base = getSampleStyleSheet()
    return {
        "cover_tag": ParagraphStyle(
            "CoverTag",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=11,
            textColor=EMERALD,
            alignment=TA_CENTER,
            spaceAfter=10,
        ),
        "cover_title": ParagraphStyle(
            "CoverTitle",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=28,
            leading=34,
            textColor=NAVY,
            alignment=TA_CENTER,
            spaceAfter=8,
        ),
        "cover_sub": ParagraphStyle(
            "CoverSub",
            parent=base["Normal"],
            fontName="Helvetica-BoldOblique",
            fontSize=14,
            textColor=ORANGE,
            alignment=TA_CENTER,
            spaceAfter=18,
        ),
        "cover_desc": ParagraphStyle(
            "CoverDesc",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=11.5,
            leading=17,
            textColor=MUTED,
            alignment=TA_CENTER,
            spaceAfter=22,
        ),
        "h1": ParagraphStyle(
            "SectionH1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15.5,
            leading=20,
            textColor=DARK_EMERALD,
            spaceBefore=12,
            spaceAfter=6,
            keepWithNext=True,
        ),
        "h2": ParagraphStyle(
            "SectionH2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12.5,
            leading=16,
            textColor=EMERALD,
            spaceBefore=9,
            spaceAfter=4,
            keepWithNext=True,
        ),
        "body": ParagraphStyle(
            "BodyTextCC",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10.2,
            leading=15,
            textColor=NAVY,
            alignment=TA_JUSTIFY,
            spaceAfter=6,
        ),
        "bullet": ParagraphStyle(
            "BulletCC",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=10,
            leading=14.5,
            leftIndent=14,
            textColor=NAVY,
            spaceAfter=4,
        ),
        "caption": ParagraphStyle(
            "CaptionCC",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=9,
            textColor=MUTED,
            alignment=TA_CENTER,
            spaceBefore=4,
            spaceAfter=10,
        ),
    }


def make_table(rows, col_widths):
    base = getSampleStyleSheet()
    hdr_style = ParagraphStyle(
        "TblHdr",
        parent=base["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9.2,
        leading=12,
        textColor=colors.white,
    )
    cell_style = ParagraphStyle(
        "TblCell",
        parent=base["Normal"],
        fontName="Helvetica",
        fontSize=8.8,
        leading=12.5,
        textColor=NAVY,
    )
    wrapped = []
    for r_idx, row in enumerate(rows):
        style_to_use = hdr_style if r_idx == 0 else cell_style
        wrapped.append([Paragraph(str(cell), style_to_use) for cell in row])

    tbl = Table(wrapped, colWidths=col_widths, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), DARK_EMERALD),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, MINT_BG]),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    return tbl


def fit_image(path, max_w_mm=166, max_h_mm=106):
    from PIL import Image as PILImage

    with PILImage.open(path) as im:
        iw, ih = im.size
    ratio = min((max_w_mm * mm) / iw, (max_h_mm * mm) / ih)
    return Image(path, width=iw * ratio, height=ih * ratio)


def build_pdf():
    doc = SimpleDocTemplate(
        OUT_PDF,
        pagesize=A4,
        leftMargin=20 * mm,
        rightMargin=20 * mm,
        topMargin=22 * mm,
        bottomMargin=22 * mm,
        title="CampusCart – Student Marketplace Project Report",
        author="Nikhil Tyagi",
    )
    st = build_styles()
    story = []

    # ---------------- COVER PAGE ----------------
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("HOLISTIC ASSESSMENT PROJECT REPORT", st["cover_tag"]))
    story.append(Paragraph("CampusCart – Student Marketplace", st["cover_title"]))
    story.append(Paragraph("Buy Smart. Sell Easy. Stay Connected.", st["cover_sub"]))
    story.append(
        Paragraph(
            "A Full-Stack MERN Web Application for Safe Peer-to-Peer Campus Commerce, "
            "Price Negotiation, Real-Time Socket.IO Messaging, and Administrative Analytics.",
            st["cover_desc"],
        )
    )
    story.append(Spacer(1, 4 * mm))

    meta_rows = [
        ["Project Attribute", "Details"],
        ["Application Name", "CampusCart – Student Marketplace"],
        ["Architecture", "MERN Stack (MongoDB, Express.js, React 18, Node.js) + Socket.IO"],
        ["Author / Contributor", "Nikhil Tyagi"],
        ["Source Repository", "https://github.com/NikhilTyagi0344/CampusCart-Student-Marketplace"],
        ["Local Execution Ports", "Frontend: http://localhost:5174  |  Backend: http://localhost:5001"],
        ["Local Database", "MongoDB (mongodb://127.0.0.1:27017/campuscart)"],
    ]
    story.append(make_table(meta_rows, [48 * mm, 122 * mm]))
    story.append(Spacer(1, 6 * mm))

    hp_shot = os.path.join(SHOT_DIR, "01-homepage-light.png")
    if os.path.exists(hp_shot):
        story.append(fit_image(hp_shot, 124, 68))
        story.append(Paragraph("CampusCart Storefront Preview (Desktop 1440px)", st["caption"]))

    story.append(PageBreak())

    # ---------------- 1. ABSTRACT ----------------
    story.append(Paragraph("1. Abstract", st["h1"]))
    story.append(
        Paragraph(
            "College students regularly purchase expensive textbooks, scientific calculators, laptops, "
            "bicycles, stationery kits, and hostel supplies that remain useful long after a semester ends. "
            "CampusCart – Student Marketplace provides a dedicated, locally deployable MERN web platform "
            "designed specifically for intra-campus student trading. Unlike public classifieds or unstructured "
            "hostel chat groups, CampusCart offers 15 academic and student-life categories, multi-facet search, "
            "multi-image drag-and-drop uploads with reordering, atomic single-stock order reservation, "
            "multi-round price negotiation, real-time Socket.IO messaging, verified-purchase seller ratings, "
            "local rule-based product recommendations, and a protected administrator analytics console.",
            st["body"],
        )
    )

    # ---------------- 2. INTRODUCTION ----------------
    story.append(Paragraph("2. Introduction", st["h1"]))
    story.append(
        Paragraph(
            "Campus life creates a recurring circular economy: graduating seniors and upper-year students "
            "accumulate clean books, drawing instruments, electronics, and dorm furniture while incoming "
            "batches need the exact same resources at student-friendly budgets. CampusCart digitizes this "
            "exchange with a polished shopping interface (Emerald #059669, Dark Emerald #064E3B, Accent Orange #F97316) "
            "paired with zero-commission offline campus pickup handoffs.",
            st["body"],
        )
    )

    # ---------------- 3. PROBLEM STATEMENT ----------------
    story.append(Paragraph("3. Problem Statement", st["h1"]))
    for pt in [
        "Fragmented chat broadcasts bury listings within hours and lack price, condition, or category filtering.",
        "Public classifieds expose students to anonymous off-campus strangers and unclear item availability.",
        "Absence of concurrency locks allows multiple buyers to dispute claims over single-unit student items.",
        "Sellers and buyers lack structured negotiation history, verified seller reviews, and moderation oversight.",
    ]:
        story.append(Paragraph(f"• {pt}", st["bullet"]))

    # ---------------- 4. OBJECTIVES ----------------
    story.append(Paragraph("4. Objectives", st["h1"]))
    for pt in [
        "Deliver an accessible, responsive 36-page React storefront, student dashboard, and admin console with Light and Dark themes.",
        "Enforce role-separated authentication using bcrypt hashing, HTTP-only JWT cookies, and Double-Submit Cookie CSRF protection.",
        "Store uploaded product photos and user avatars locally via Multer with MIME, extension, and binary magic-byte validation.",
        "Guarantee concurrency safety on single-stock items via atomic conditional MongoDB updates and server-verified offer prices.",
        "Enable Socket.IO real-time messaging, 14 automated notification types, verified transaction reviews, and Recharts admin analytics.",
    ]:
        story.append(Paragraph(f"• {pt}", st["bullet"]))

    # ---------------- 5 & 6. EXISTING vs PROPOSED SYSTEM ----------------
    story.append(Paragraph("5. Existing System", st["h1"]))
    story.append(
        Paragraph(
            "Existing campus trading relies heavily on ad-hoc social messaging threads or general-purpose classified portals. "
            "These channels lack student roll-number metadata, automated discount badges, wishlist price-drop alerts, "
            "atomic inventory reservation, and campus landmark pickup scheduling.",
            st["body"],
        )
    )
    story.append(Paragraph("6. Proposed System", st["h1"]))
    story.append(
        Paragraph(
            "CampusCart introduces a purpose-built peer-to-peer marketplace operating 100% locally with zero paid external "
            "dependencies. Buyers inspect items physically at verified public landmarks (such as Main Library Steps or SAC) "
            "and pay via Cash or UPI on meetup. Atomic database reservation prevents double-buying, while a protected "
            "Administrator Console oversees account suspension, listing moderation, report resolution, and CSV exports.",
            st["body"],
        )
    )

    # ---------------- 7 & 8. SOFTWARE & HARDWARE REQUIREMENTS ----------------
    story.append(Paragraph("7. Software Requirements", st["h1"]))
    sw_rows = [
        ["Category", "Software & Versions Used"],
        ["Operating System", "Windows 10 / 11 (compatible with macOS and Linux)"],
        ["Runtime & Package Manager", "Node.js v26.15.1 (v18+ supported), npm v11.21.3"],
        ["Database", "MongoDB Community Server 9.0.9 & Mongoose ODM 8.9.5"],
        ["Frontend Libraries", "React 18.3.1, Vite 6.0, Tailwind CSS 3.4, Zustand 5, Recharts 2.15, Framer Motion 11"],
        ["Backend Libraries", "Express 4.21, Socket.IO 4.8, bcrypt 6.0, jsonwebtoken 9.0, Multer 2.5, Helmet 8.0"],
        ["Testing & Quality", "Vitest 3.0, Supertest 7.0, React Testing Library 16.2, ESLint 8.57, Prettier 3.4"],
    ]
    story.append(make_table(sw_rows, [52 * mm, 114 * mm]))

    story.append(Paragraph("8. Hardware Requirements", st["h1"]))
    hw_rows = [
        ["Resource", "Minimum Specification", "Recommended Specification"],
        ["Processor", "Dual-Core 2.0 GHz x64 CPU", "Quad-Core Intel i5 / Ryzen 5 or higher"],
        ["Memory (RAM)", "4 GB RAM", "8 GB – 16 GB RAM"],
        ["Disk Storage", "2 GB free space", "10 GB SSD storage"],
        ["Display Resolution", "1280 × 720 px", "1440 × 900 or 1920 × 1080 px"],
    ]
    story.append(make_table(hw_rows, [45 * mm, 58 * mm, 63 * mm]))

    # ---------------- 9. TECHNOLOGY STACK ----------------
    story.append(Paragraph("9. Technology Stack", st["h1"]))
    tech_rows = [
        ["Layer", "Technologies & Role"],
        ["Frontend UI & Routing", "React 18, React Router DOM 6, Tailwind CSS, Plus Jakarta Sans & Inter fonts, Lucide icons"],
        ["State & Forms", "Zustand stores (Auth, Cart, Wishlist, Notifications, Theme), React Hook Form, React Hot Toast"],
        ["Charts & Motion", "Recharts (Area, Bar, Line, Donut analytics charts), Framer Motion (wishlist & modal animations)"],
        ["API & Real-Time", "Express.js REST API (:5001), Express Validator, Helmet, CORS, Rate Limiting, Socket.IO WebSockets"],
        ["Database & Security", "MongoDB (:27017/campuscart), bcrypt hashing, HTTP-only JWT cookies, Double-Submit CSRF, Multer"],
    ]
    story.append(make_table(tech_rows, [46 * mm, 120 * mm]))

    story.append(PageBreak())

    # ---------------- 10. SYSTEM ARCHITECTURE ----------------
    story.append(Paragraph("10. System Architecture", st["h1"]))
    story.append(
        Paragraph(
            "CampusCart follows a clean four-layer client-server architecture: (1) React + Vite presentation layer "
            "serving 36 routes on port 5174, (2) Express.js + Socket.IO application server on port 5001 enforcing Helmet, "
            "CORS, CSRF, JWT authentication, and validation middleware, (3) MongoDB database campuscart on port 27017, "
            "and (4) local disk storage (/uploads) managed via Multer.",
            st["body"],
        )
    )
    arch_img = os.path.join(DIAG_DIR, "system_architecture.png")
    if os.path.exists(arch_img):
        story.append(fit_image(arch_img, 166, 108))
        story.append(Paragraph("Figure 1: CampusCart Layered System Architecture Diagram", st["caption"]))

    # ---------------- 11. DATABASE DESIGN ----------------
    story.append(Paragraph("11. Database Design", st["h1"]))
    story.append(
        Paragraph(
            "The campuscart MongoDB database models 13 collections with ObjectId references, unique constraints, "
            "full-text product search indexing, and compound query indexes.",
            st["body"],
        )
    )
    er_img = os.path.join(DIAG_DIR, "er_diagram.png")
    if os.path.exists(er_img):
        story.append(fit_image(er_img, 166, 108))
        story.append(Paragraph("Figure 2: Database Entity-Relationship (ER) Diagram", st["caption"]))

    story.append(PageBreak())

    db_rows = [
        ["Collection", "Primary Purpose & Key Constraints"],
        ["Users", "Student/admin profiles, unique email & rollNumber, bcrypt password, ratingAverage, recentlyViewed[]"],
        ["Categories", "15 campus categories with unique name & slug, Lucide icon identifier, displayOrder"],
        ["Products", "Listings, auto-calculated discountPercent, condition, pickup spot, status (draft|available|reserved|sold)"],
        ["Carts & Wishlists", "Per-student unique cart (with Save-for-Later & agreed offerId) and wishlist price tracking"],
        ["Offers", "Price proposals, seller counteroffers, acceptedPrice, status lifecycle, history[] audit trail"],
        ["Orders", "Unique orderNumber, seller-grouped items, pickup details, offline payment method, statusHistory[]"],
        ["Conversations & Messages", "Unique participantKey per product thread, unreadCounts Map, block flags, read timestamps"],
        ["Reviews", "Verified-purchase 1–5 star ratings with unique (order, reviewer) and (product, reviewer) indexes"],
        ["Notifications, Reports & ActivityLogs", "14 notification event types, moderation report queue, and system audit trail"],
    ]
    story.append(make_table(db_rows, [48 * mm, 118 * mm]))

    # ---------------- 12. MODULE DESCRIPTIONS & DFD / USE CASE ----------------
    story.append(Paragraph("12. Module Descriptions", st["h1"]))
    for m in [
        "<b>Authentication & Access Control:</b> Student registration (hardcoded student role), password strength evaluation, separate Student and Admin login portals, HTTP-only JWT cookies, Double-Submit CSRF verification, and suspension checks.",
        "<b>Product Catalog & Media Upload:</b> Drag-and-drop multi-image uploader (up to 6 images, 5 MB each), image deletion and cover reordering, magic-byte file verification, automatic discount calculation, draft/sold toggles, and wishlist price-drop alerts.",
        "<b>Search, Filters & Recommendations:</b> Debounced typeahead search suggestions, user search history, 15 category filters, price min/max, condition, brand, pickup location, seller rating, sort options, and local rule-based scoring.",
        "<b>Cart, Price Negotiation & Atomic Orders:</b> Save-for-later cart management, multi-round buyer/seller counteroffers, server-side accepted offer validation, and atomic conditional stock locking (findOneAndUpdate) preventing double purchases.",
        "<b>Real-Time Messaging & Notifications:</b> Authenticated Socket.IO rooms supporting instant messages, typing indicators, read receipts, participant blocking, conversation reporting, and live notification bell counts.",
        "<b>Verified Reviews & Admin Governance:</b> Completed-order verified reviews with seller rating recalculation, plus protected Admin Console for user/product/order/review moderation, report resolution, Recharts analytics, and formula-safe CSV exports.",
    ]:
        story.append(Paragraph(f"• {m}", st["bullet"]))

    dfd_img = os.path.join(DIAG_DIR, "dfd_diagram.png")
    if os.path.exists(dfd_img):
        story.append(Spacer(1, 4 * mm))
        story.append(fit_image(dfd_img, 166, 102))
        story.append(Paragraph("Figure 3: Level 1 Data Flow Diagram (DFD)", st["caption"]))

    story.append(PageBreak())

    uc_img = os.path.join(DIAG_DIR, "use_case_diagram.png")
    if os.path.exists(uc_img):
        story.append(fit_image(uc_img, 166, 104))
        story.append(Paragraph("Figure 4: CampusCart Use Case Diagram", st["caption"]))

    # ---------------- 13. IMPLEMENTATION ----------------
    story.append(Paragraph("13. Implementation", st["h1"]))
    story.append(
        Paragraph(
            "The project is organized into a clean npm workspace combining client/ (React 18 + Vite on port 5174) and "
            "server/ (Express + Socket.IO on port 5001). All 36 routes—including public storefront pages, protected student "
            "workflows, and protected administrator console views—are wired to live MongoDB endpoints. A reusable, non-destructive "
            "seed script (server/seeds/seed.js) generates 15 student accounts, 1 demonstration administrator, 15 categories, "
            "60 realistic Indian Rupee listings with pre-rendered studio visuals, 10 orders, 7 verified reviews, 4 offers, "
            "sample conversations, notifications, reports, and audit logs. Source files include 227+ explanatory comments tailored "
            "for second-year Computer Science clarity.",
            st["body"],
        )
    )

    # ---------------- 14. SCREENSHOTS ----------------
    story.append(PageBreak())
    story.append(Paragraph("14. Application Screenshots", st["h1"]))
    shots_to_embed = [
        ("02-homepage-dark.png", "Homepage — Dark Mode Theme & Hero Illustration"),
        ("03-explore-filters.png", "Explore Marketplace — Keyword Search & Multi-Facet Filters"),
        ("04-product-details.png", "Product Details — Zoomable Gallery, Actions & Seller Card"),
        ("05-student-dashboard.png", "Student Dashboard — KPI Cards & Monthly Sales Graph"),
        ("08-messages-chat.png", "Real-Time Messaging — Product-Specific Buyer/Seller Chat"),
        ("09-admin-dashboard.png", "Administrator Console — Live Metrics & Platform Logs"),
        ("10-admin-analytics.png", "Admin Analytics — Recharts Aggregations from MongoDB"),
        ("11-mobile-375px.png", "Mobile Responsive View (375px) — Zero Overflow & Bottom Nav"),
    ]
    for idx, (fname, cap) in enumerate(shots_to_embed):
        p = os.path.join(SHOT_DIR, fname)
        if os.path.exists(p):
            max_w = 80 if "375px" in fname else 156
            max_h = 105 if "375px" in fname else 92
            story.append(fit_image(p, max_w, max_h))
            story.append(Paragraph(cap, st["caption"]))
            if idx % 2 == 1 and idx < len(shots_to_embed) - 1:
                story.append(PageBreak())

    # ---------------- 15. TESTING ----------------
    story.append(Paragraph("15. Testing", st["h1"]))
    story.append(
        Paragraph(
            "Comprehensive verification was executed across both backend integration APIs (using Supertest against an isolated "
            "campuscart_test MongoDB database) and frontend UI components (using Vitest + React Testing Library), alongside "
            "live headless Chromium browser audits across 5 screen widths.",
            st["body"],
        )
    )
    test_rows = [
        ["Verification Suite", "Scope & Verified Outcome"],
        ["Backend Integration (Vitest + Supertest)", "11 test files, 19 tests passed (Auth/CSRF, Multer magic bytes, Search, Cart/Wishlist, Atomic concurrency lock, Multi-seller checkout, Offer verification, Chat privacy, Verified reviews, Admin analytics & CSV)"],
        ["Frontend Unit & Component (Vitest + RTL)", "7 test files, 21 tests passed (INR formatters, Password strength, Zustand Theme/Auth stores, ProductCard, Gallery/Zoom, Uploader reorder, SearchBar, MobileNav, UI controls, Support pages)"],
        ["Production Build & Linting", "npm run build succeeded cleanly; ESLint exited with 0 errors and 0 warnings across server & client"],
        ["Browser QA (Headless Chromium)", "25+ routes verified: 0 console errors, 0 failed HTTP requests, all 60 local images loaded, zero horizontal overflow at 375px, 768px, 1024px, 1440px, and 1920px"],
    ]
    story.append(make_table(test_rows, [54 * mm, 112 * mm]))

    # ---------------- 16, 17, 18, 19. RESULTS, FUTURE, CONCLUSION, REFERENCES ----------------
    story.append(Paragraph("16. Results", st["h1"]))
    story.append(
        Paragraph(
            "CampusCart runs reproducibly on a local Windows workstation using npm install, npm run seed, and npm run dev. "
            "All 40 automated tests pass, production builds bundle cleanly into vendor-split chunks under 500 KB, and all "
            "buyer, seller, and administrator workflows operate seamlessly against local MongoDB.",
            st["body"],
        )
    )

    story.append(Paragraph("17. Future Enhancements", st["h1"]))
    for pt in [
        "College domain email OTP verification during self-registration.",
        "QR-code meetup verification tokens to confirm physical pickup handoffs.",
        "Semester textbook bundle packs and offline Progressive Web App (PWA) caching.",
    ]:
        story.append(Paragraph(f"• {pt}", st["bullet"]))

    story.append(Paragraph("18. Conclusion", st["h1"]))
    story.append(
        Paragraph(
            "CampusCart – Student Marketplace demonstrates how modern full-stack MERN engineering, thoughtful UI/UX design, "
            "atomic database concurrency guarantees, real-time WebSocket communication, and rigorous automated testing come "
            "together to solve an authentic everyday campus challenge safely and transparently.",
            st["body"],
        )
    )

    story.append(Paragraph("19. References", st["h1"]))
    for ref in [
        "1. MongoDB Documentation — Atomic Operations & Compound Indexing: https://www.mongodb.com/docs/",
        "2. Mongoose ODM v8 Official Guides: https://mongoosejs.com/docs/",
        "3. Express.js Security Best Practices: https://expressjs.com/en/advanced/best-practice-security.html",
        "4. React 18 & Vite Official Documentation: https://react.dev/ and https://vite.dev/",
        "5. Socket.IO v4 Real-Time Communication Docs: https://socket.io/docs/v4/",
        "6. Tailwind CSS & Recharts Documentation: https://tailwindcss.com/ and https://recharts.org/",
    ]:
        story.append(Paragraph(ref, st["bullet"]))

    doc.build(story, onFirstPage=draw_header_footer, onLaterPages=draw_header_footer)
    print("Generated PDF:", OUT_PDF)


if __name__ == "__main__":
    build_pdf()
