#!/usr/bin/env python3
"""Generate Open Graph image, favicons, and a real PNG logo from the brand mark."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
SOURCE_LOGO = PUBLIC / "logo.png"

NAVY = (11, 16, 32, 255)
PRIMARY = (79, 91, 146, 255)
CYAN = (34, 211, 238, 255)
BLUE = (59, 130, 246, 255)
WHITE = (255, 255, 255, 255)
MUTED = (198, 205, 230, 255)
SURFACE = (251, 248, 255, 255)


def load_logo() -> Image.Image:
    image = Image.open(SOURCE_LOGO).convert("RGBA")
    return image


def rounded_logo(logo: Image.Image, size: int) -> Image.Image:
    resized = logo.resize((size, size), Image.Resampling.LANCZOS)
    return resized


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def generate_og_image(logo: Image.Image) -> None:
    width, height = 1200, 630
    canvas = Image.new("RGBA", (width, height), NAVY)
    draw = ImageDraw.Draw(canvas)

    for y in range(height):
        t = y / (height - 1)
        r = int(11 + (28 - 11) * t)
        g = int(16 + (36 - 16) * t)
        b = int(32 + (78 - 32) * t)
        draw.line([(0, y), (width, y)], fill=(r, g, b, 255))

    glow = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((-120, -180, 520, 420), fill=(34, 211, 238, 55))
    glow_draw.ellipse((760, 220, 1380, 820), fill=(99, 102, 241, 70))
    canvas = Image.alpha_composite(canvas, glow.filter(ImageFilter.GaussianBlur(48)))
    draw = ImageDraw.Draw(canvas)

    mark = rounded_logo(logo, 168)
    canvas.paste(mark, (72, 88), mark)

    title_font = font("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 64)
    subtitle_font = font("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 28)
    chip_font = font("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
    draw.text((268, 108), "Switch Point", font=title_font, fill=WHITE)
    draw.text((268, 186), "Digital Product Studio  ·  Egypt & UAE", font=subtitle_font, fill=MUTED)
    draw.text((72, 300), "Tashil  ·  Tashil Gift  ·  Tashil Data Sharing", font=subtitle_font, fill=CYAN)
    draw.text((72, 352), "Attendance, loyalty rewards, and supplier-retailer data sharing", font=chip_font, fill=MUTED)
    draw.text((72, 400), "Employee check-in  ·  Branch rewards  ·  Shared sales & inventory", font=chip_font, fill=WHITE)

    chips = ["Flutter", "Angular", "Firebase", "SaaS"]
    x = 72
    for chip in chips:
        bbox = draw.textbbox((0, 0), chip, font=chip_font)
        chip_w = bbox[2] - bbox[0] + 36
        chip_h = 44
        y = 500
        draw.rounded_rectangle((x, y, x + chip_w, y + chip_h), radius=22, fill=(79, 91, 146, 255))
        draw.text((x + 18, y + 8), chip, font=chip_font, fill=WHITE)
        x += chip_w + 12

    draw.rectangle((0, 0, 12, height), fill=BLUE)
    canvas.convert("RGB").save(PUBLIC / "og-image.png", format="PNG", optimize=True)


def generate_favicons(logo: Image.Image) -> None:
    icon_512 = rounded_logo(logo, 512)
    icon_512.save(PUBLIC / "logo.png", format="PNG", optimize=True)

    apple = rounded_logo(logo, 180)
    apple.save(PUBLIC / "apple-touch-icon.png", format="PNG", optimize=True)

    fav32 = rounded_logo(logo, 32)
    fav32.save(PUBLIC / "favicon-32x32.png", format="PNG", optimize=True)
    fav32.save(PUBLIC / "favicon.png", format="PNG", optimize=True)

    fav16 = rounded_logo(logo, 16)
    fav16.save(PUBLIC / "favicon-16x16.png", format="PNG", optimize=True)

    rounded_logo(logo, 256).save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )


def main() -> None:
    logo = load_logo()
    generate_og_image(logo)
    generate_favicons(logo)
    print("Wrote og-image.png, logo.png, favicon.ico, favicon PNGs, and apple-touch-icon.png")


if __name__ == "__main__":
    main()
