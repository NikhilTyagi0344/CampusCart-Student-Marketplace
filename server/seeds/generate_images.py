"""
Generates 60 crisp studio-styled local PNG product visuals (800x600) in server/uploads/seed/
so CampusCart works 100% offline with zero external image URLs or copyright issues.
"""
import os
import math
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads", "seed")
os.makedirs(OUT_DIR, exist_ok=True)


def load_font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def hex_to_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def draw_vertical_gradient(img, top_hex, bottom_hex):
    w, h = img.size
    draw = ImageDraw.Draw(img)
    r1, g1, b1 = hex_to_rgb(top_hex)
    r2, g2, b2 = hex_to_rgb(bottom_hex)
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(r1 + (r2 - r1) * t)
        g = int(g1 + (g2 - g1) * t)
        b = int(b1 + (b2 - b1) * t)
        draw.line([(0, y), (w, y)], fill=(r, g, b))


def draw_studio_floor(draw, w, h, accent_rgb):
    # Subtle studio horizon & product drop shadow
    draw.rectangle([0, int(h * 0.72), w, h], fill=(241, 245, 249))
    draw.line([(0, int(h * 0.72)), (w, int(h * 0.72))], fill=(226, 232, 240), width=2)
    draw.ellipse([210, 415, 590, 470], fill=(203, 213, 225))
    draw.ellipse([255, 426, 545, 460], fill=(148, 163, 184))


def draw_book(draw, primary, secondary, title_hint, brand):
    # Back cover thickness
    draw.rounded_rectangle([280, 125, 530, 435], radius=16, fill=(30, 41, 59))
    # Pages edge
    draw.rounded_rectangle([274, 132, 520, 428], radius=14, fill=(248, 250, 252))
    # Front cover
    draw.rounded_rectangle([265, 118, 505, 422], radius=14, fill=primary)
    # Spine highlight
    draw.rectangle([265, 118, 294, 422], fill=secondary)
    # Decorative cover accent band
    draw.rectangle([294, 195, 505, 265], fill=(255, 255, 255))
    f_brand = load_font(17, bold=True)
    f_title = load_font(19, bold=True)
    short_book = title_hint.split("(")[0].strip()
    if len(short_book) > 17:
        short_book = short_book[:17].rsplit(" ", 1)[0]
    draw.text((312, 146), brand.upper()[:16], fill=(236, 253, 245), font=f_brand)
    draw.text((312, 218), short_book, fill=(17, 24, 39), font=f_title)
    # Bookmark ribbon
    draw.polygon([(450, 422), (470, 422), (470, 452), (460, 442), (450, 452)], fill=(249, 115, 22))


def draw_calculator(draw, primary, secondary, brand):
    # Body
    draw.rounded_rectangle([300, 108, 500, 435], radius=22, fill=(31, 41, 55))
    draw.rounded_rectangle([308, 116, 492, 427], radius=18, fill=(51, 65, 85))
    # Solar panel + LCD screen
    draw.rounded_rectangle([326, 134, 474, 210], radius=10, fill=(209, 250, 229))
    draw.rounded_rectangle([404, 138, 468, 154], radius=4, fill=(30, 41, 59))
    f_lcd = load_font(17, bold=True)
    draw.text((334, 170), "sin(pi/4)=0.71", fill=(6, 78, 59), font=f_lcd)
    # Keypad grid
    for row in range(5):
        for col in range(4):
            x = 328 + col * 38
            y = 232 + row * 36
            btn_col = primary if (row == 4 and col == 3) else (secondary if row == 0 else (226, 232, 240))
            draw.rounded_rectangle([x, y, x + 28, y + 24], radius=6, fill=btn_col)
    f_b = load_font(14, bold=True)
    draw.text((328, 118), brand.upper()[:12], fill=(248, 250, 252), font=f_b)


def draw_laptop(draw, primary, secondary):
    # Screen lid
    draw.rounded_rectangle([205, 120, 595, 365], radius=18, fill=(30, 41, 59))
    draw.rounded_rectangle([220, 135, 580, 345], radius=10, fill=primary)
    # UI window inside screen
    draw.rounded_rectangle([245, 160, 555, 325], radius=10, fill=(255, 255, 255))
    draw.rectangle([245, 160, 555, 190], fill=secondary)
    draw.ellipse([260, 169, 272, 181], fill=(239, 68, 68))
    draw.ellipse([280, 169, 292, 181], fill=(245, 158, 11))
    draw.ellipse([300, 169, 312, 181], fill=(16, 185, 129))
    draw.rectangle([268, 210, 430, 226], fill=(203, 213, 225))
    draw.rectangle([268, 240, 510, 254], fill=(226, 232, 240))
    draw.rectangle([268, 268, 470, 282], fill=(226, 232, 240))
    # Base chassis
    draw.polygon([(170, 365), (630, 365), (660, 420), (140, 420)], fill=(148, 163, 184))
    draw.rounded_rectangle([140, 415, 660, 432], radius=8, fill=(100, 116, 139))
    draw.rounded_rectangle([350, 382, 450, 408], radius=6, fill=(203, 213, 225))


def draw_smartphone(draw, primary, secondary):
    # Chassis
    draw.rounded_rectangle([310, 105, 490, 435], radius=28, fill=(17, 24, 39))
    draw.rounded_rectangle([322, 118, 478, 422], radius=22, fill=primary)
    # Camera island & wallpaper glow
    draw.ellipse([388, 128, 412, 140], fill=(17, 24, 39))
    draw.ellipse([345, 175, 455, 285], fill=secondary)
    draw.rounded_rectangle([342, 310, 458, 355], radius=12, fill=(255, 255, 255))
    draw.rounded_rectangle([342, 368, 458, 402], radius=12, fill=(236, 253, 245))


def draw_headphones(draw, primary, secondary):
    # Headband arc
    draw.arc([255, 110, 545, 395], start=180, end=360, fill=(30, 41, 59), width=26)
    draw.arc([265, 120, 535, 385], start=185, end=355, fill=primary, width=12)
    # Left earcup
    draw.rounded_rectangle([225, 250, 295, 390], radius=34, fill=(30, 41, 59))
    draw.rounded_rectangle([235, 265, 275, 375], radius=20, fill=primary)
    draw.rounded_rectangle([278, 260, 305, 380], radius=14, fill=secondary)
    # Right earcup
    draw.rounded_rectangle([505, 250, 575, 390], radius=34, fill=(30, 41, 59))
    draw.rounded_rectangle([525, 265, 565, 375], radius=20, fill=primary)
    draw.rounded_rectangle([495, 260, 522, 380], radius=14, fill=secondary)


def draw_keyboard(draw, primary, secondary):
    # Mechanical keyboard deck
    draw.rounded_rectangle([145, 185, 655, 395], radius=20, fill=(30, 41, 59))
    draw.rounded_rectangle([160, 200, 640, 380], radius=14, fill=(51, 65, 85))
    # Rows of keycaps
    for r in range(4):
        for c in range(12):
            kx = 175 + c * 38
            ky = 215 + r * 36
            if r == 3 and 3 <= c <= 7:
                if c == 3:
                    draw.rounded_rectangle([kx, ky, kx + 180, ky + 28], radius=6, fill=primary)
                continue
            key_col = secondary if (c == 0 or (r == 0 and c == 11)) else (241, 245, 249)
            draw.rounded_rectangle([kx, ky, kx + 30, ky + 28], radius=6, fill=key_col)


def draw_mouse(draw, primary, secondary):
    # Mouse body
    draw.rounded_rectangle([320, 125, 480, 415], radius=76, fill=(30, 41, 59))
    draw.rounded_rectangle([332, 136, 468, 404], radius=66, fill=primary)
    draw.line([(400, 136), (400, 250)], fill=(15, 23, 42), width=4)
    draw.rounded_rectangle([391, 168, 409, 212], radius=8, fill=secondary)
    # Subtle RGB light strip
    draw.arc([340, 265, 460, 395], start=20, end=160, fill=secondary, width=6)


def draw_bicycle(draw, primary, secondary):
    # Wheels
    draw.ellipse([160, 250, 330, 420], outline=(30, 41, 59), width=14)
    draw.ellipse([470, 250, 640, 420], outline=(30, 41, 59), width=14)
    draw.ellipse([235, 325, 255, 345], fill=secondary)
    draw.ellipse([545, 325, 565, 345], fill=secondary)
    # Frame diamond
    draw.line([(245, 335), (380, 335), (480, 220), (335, 220), (245, 335)], fill=primary, width=14)
    draw.line([(380, 335), (330, 185)], fill=primary, width=12)
    draw.line([(555, 335), (470, 175)], fill=primary, width=12)
    # Seat & handlebars
    draw.rounded_rectangle([295, 172, 360, 192], radius=8, fill=(17, 24, 39))
    draw.line([(450, 175), (505, 170)], fill=(17, 24, 39), width=12)


def draw_desk_or_chair(draw, primary, secondary):
    # Study desk / furniture silhouette
    draw.rounded_rectangle([185, 185, 615, 220], radius=10, fill=primary)
    draw.rectangle([215, 220, 240, 415], fill=(51, 65, 85))
    draw.rectangle([560, 220, 585, 415], fill=(51, 65, 85))
    # Drawer block
    draw.rounded_rectangle([435, 220, 560, 325], radius=8, fill=secondary)
    draw.rectangle([482, 248, 514, 256], fill=(255, 255, 255))
    draw.rectangle([482, 292, 514, 300], fill=(255, 255, 255))


def draw_lamp_or_hostel(draw, primary, secondary):
    # Base
    draw.rounded_rectangle([320, 395, 480, 425], radius=12, fill=(30, 41, 59))
    # Neck
    draw.line([(400, 395), (355, 270), (425, 165)], fill=(71, 85, 105), width=14)
    # Shade + warm glow
    draw.polygon([(385, 165), (495, 145), (520, 205), (405, 215)], fill=primary)
    draw.polygon([(412, 215), (515, 205), (545, 360), (355, 360)], fill=(254, 243, 199))


def draw_backpack(draw, primary, secondary):
    # Handle
    draw.arc([355, 100, 445, 165], start=180, end=360, fill=(30, 41, 59), width=14)
    # Main body
    draw.rounded_rectangle([270, 130, 530, 425], radius=48, fill=primary)
    # Front pocket
    draw.rounded_rectangle([295, 265, 505, 400], radius=24, fill=secondary)
    # Zipper line
    draw.line([(310, 240), (490, 240)], fill=(248, 250, 252), width=6)
    draw.rounded_rectangle([385, 295, 415, 325], radius=6, fill=(248, 250, 252))


def draw_sports(draw, primary, secondary):
    # Cricket bat + ball or badminton look
    draw.rounded_rectangle([375, 105, 425, 195], radius=12, fill=(30, 41, 59))
    draw.rounded_rectangle([340, 190, 460, 425], radius=18, fill=(245, 158, 11))
    draw.polygon([(340, 260), (460, 220), (460, 315), (340, 355)], fill=primary)
    # Ball
    draw.ellipse([475, 330, 555, 410], fill=secondary)
    draw.arc([488, 342, 542, 398], start=35, end=210, fill=(255, 255, 255), width=4)


def draw_lab_or_electronics(draw, primary, secondary):
    # Circuit / lab kit board
    draw.rounded_rectangle([225, 155, 575, 395], radius=18, fill=primary)
    draw.rounded_rectangle([250, 180, 355, 285], radius=8, fill=(30, 41, 59))
    draw.rounded_rectangle([395, 185, 545, 250], radius=8, fill=(241, 245, 249))
    # Pins / LEDs
    for i in range(6):
        draw.ellipse([260 + i * 48, 325, 284 + i * 48, 349], fill=secondary if i % 2 == 0 else (255, 255, 255))


def draw_usb_or_accessory(draw, primary, secondary):
    # Portable SSD / USB drive
    draw.rounded_rectangle([285, 175, 515, 405], radius=24, fill=(30, 41, 59))
    draw.rounded_rectangle([300, 190, 500, 390], radius=18, fill=primary)
    draw.rounded_rectangle([355, 120, 445, 180], radius=8, fill=(203, 213, 225))
    draw.rectangle([372, 138, 390, 156], fill=(51, 65, 85))
    draw.rectangle([410, 138, 428, 156], fill=(51, 65, 85))
    draw.ellipse([388, 335, 412, 359], fill=secondary)


def render_product_image(filename, category_slug, brand, title, bg_top, bg_bot, primary_hex, secondary_hex):
    img = Image.new("RGB", (800, 600), (248, 250, 252))
    draw_vertical_gradient(img, bg_top, bg_bot)
    draw = ImageDraw.Draw(img)
    primary = hex_to_rgb(primary_hex)
    secondary = hex_to_rgb(secondary_hex)

    draw_studio_floor(draw, 800, 600, primary)

    lower_title = title.lower()
    if category_slug == "laptops":
        draw_laptop(draw, primary, secondary)
    elif category_slug == "smartphones":
        draw_smartphone(draw, primary, secondary)
    elif category_slug == "headphones":
        draw_headphones(draw, primary, secondary)
    elif category_slug == "scientific-calculators" or "calculator" in lower_title or "fx-" in lower_title:
        draw_calculator(draw, primary, secondary, brand)
    elif category_slug in ("academic-books", "engineering-books") or "algorithms" in lower_title or "clean code" in lower_title or "python" in lower_title:
        draw_book(draw, primary, secondary, title, brand)
    elif "keyboard" in lower_title and "casio" not in lower_title:
        draw_keyboard(draw, primary, secondary)
    elif "mouse" in lower_title:
        draw_mouse(draw, primary, secondary)
    elif "stand" in lower_title or "cooling" in lower_title:
        draw_laptop(draw, primary, secondary)
    elif "ssd" in lower_title or "usb" in lower_title or "drive" in lower_title:
        draw_usb_or_accessory(draw, primary, secondary)
    elif category_slug == "bicycles":
        draw_bicycle(draw, primary, secondary)
    elif category_slug == "furniture" or "table" in lower_title or "chair" in lower_title or "rack" in lower_title:
        draw_desk_or_chair(draw, primary, secondary)
    elif "lamp" in lower_title or category_slug == "hostel-essentials":
        draw_lamp_or_hostel(draw, primary, secondary)
    elif "backpack" in lower_title or "bag" in lower_title:
        draw_backpack(draw, primary, secondary)
    elif category_slug == "sports-equipment":
        draw_sports(draw, primary, secondary)
    else:
        draw_lab_or_electronics(draw, primary, secondary)

    # Clean brand & label footer pill on the studio floor (word-safe truncation)
    f_badge = load_font(16, bold=True)
    short_title = title.split("(")[0].strip()
    if len(short_title) > 32:
        short_title = short_title[:30].rsplit(" ", 1)[0]
    label_text = f"{brand}  •  {short_title}"
    bbox = draw.textbbox((0, 0), label_text, font=f_badge)
    tw = bbox[2] - bbox[0]
    pill_x1 = max(40, 400 - tw // 2 - 22)
    pill_x2 = min(760, 400 + tw // 2 + 22)
    draw.rounded_rectangle([pill_x1, 495, pill_x2, 540], radius=22, fill=(255, 255, 255), outline=(226, 232, 240), width=2)
    draw.text((pill_x1 + 22, 508), label_text, fill=(17, 24, 39), font=f_badge)

    out_path = os.path.join(OUT_DIR, filename)
    img.save(out_path, "PNG", optimize=True)


# Generate images from shared JSON catalog if passed or standalone test
if __name__ == "__main__":
    import json
    catalog_path = os.path.join(os.path.dirname(__file__), "catalog_data.json")
    with open(catalog_path, "r", encoding="utf-8") as f:
        items = json.load(f)
    for idx, item in enumerate(items, 1):
        render_product_image(
            item["imageFile"],
            item["categorySlug"],
            item["brand"],
            item["title"],
            item.get("bgTop", "#ECFDF5"),
            item.get("bgBot", "#F8FAFC"),
            item.get("primaryColor", "#059669"),
            item.get("secondaryColor", "#F97316"),
        )
    print(f"Generated {len(items)} crisp local product images in {OUT_DIR}")
