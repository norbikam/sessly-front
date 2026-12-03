#!/usr/bin/env python3
"""Build Sessly icons from the official square logo PNG.

The mark is a white geometric S on a vertical gradient:
two concentric arcs, a 45° bar, and horizontal end cuts.
The full-bleed rasters are Lanczos resamples of the PNG.
The adaptive foreground is the white S, scaled inside Android's safe circle.
"""

from __future__ import annotations

import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "assets" / "brand"
IMAGES = ROOT / "assets" / "images"
MASTER = BRAND / "sessly-mark-master.png"
OFFICIAL_CANDIDATES = [
    MASTER,
    Path("/home/ubuntu/.cursor/projects/workspace/uploads/sessly-logo-final_3283.png"),
]

# Fractions of the canvas, measured on the 3000px master.
RIN = 0.22550
ROUT = 0.34160
HW = 0.05185
HCUT = 0.05317
TOP = (161, 153, 253)  # #A199FD
BOTTOM = (253, 146, 114)  # #FD9272
ADAPTIVE_SCALE = 0.88  # outer radius 0.342 * 0.88 sits inside the 0.33 safe radius

VIEW = 1024


def find_source() -> Path:
    for path in OFFICIAL_CANDIDATES:
        if path.exists():
            return path
    raise SystemExit("Official logo PNG not found")


def gradient(h: int, w: int) -> np.ndarray:
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    channels = [
        TOP[i] * (1 - t) + BOTTOM[i] * t for i in range(3)
    ]
    g = np.stack(channels, axis=-1)
    return np.broadcast_to(g, (h, w, 3)).copy()


def save_png(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, optimize=True)
    print(f"wrote {path} ({im.size[0]}x{im.size[1]} {im.mode})")


def resample(im: Image.Image, size: int) -> Image.Image:
    if im.size == (size, size):
        return im
    return im.resize((size, size), Image.Resampling.LANCZOS)


def scale_centered(im: Image.Image, scale: float, size: int) -> Image.Image:
    side = max(1, int(round(size * scale)))
    scaled = im.resize((side, side), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    offset = (size - side) // 2
    canvas.alpha_composite(scaled, (offset, offset))
    return canvas


def svg_mark(size: int = VIEW) -> str:
    cx = cy = size / 2
    rin, rout, hw, h = RIN * size, ROUT * size, HW * size, HCUT * size
    # Pull the arc's diagonal cut slightly into the bar so the join has no seam.
    k_cut = (hw - size * 0.003) * math.sqrt(2)

    def on_horizontal(radius: float) -> tuple[float, float]:
        u = math.sqrt(max(0.0, radius * radius - h * h))
        return cx + u, cy - h

    def on_bar(radius: float) -> tuple[float, float]:
        a, b, c = 2.0, -2.0 * k_cut, k_cut * k_cut - radius * radius
        root = math.sqrt(b * b - 4 * a * c)
        points = []
        for sign in (1, -1):
            u = (-b + sign * root) / (2 * a)
            points.append((cx + u, cy + (u - k_cut)))
        return min(points, key=lambda p: p[0] + p[1])

    def xy(point: tuple[float, float]) -> str:
        return f"{point[0]:.2f},{point[1]:.2f}"

    right_out, right_in = on_horizontal(rout), on_horizontal(rin)
    left_out, left_in = on_bar(rout), on_bar(rin)
    arc = (
        f"M {xy(right_out)} "
        f"A {rout:.2f} {rout:.2f} 0 0 0 {xy(left_out)} "
        f"L {xy(left_in)} "
        f"A {rin:.2f} {rin:.2f} 0 0 1 {xy(right_in)} Z"
    )
    length = 2 * (rout + hw + 8)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size:g} {size:g}" role="img" aria-label="Sessly">
  <defs>
    <linearGradient id="bg" x1="{cx:.2f}" y1="0" x2="{cx:.2f}" y2="{size:g}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#A199FD"/>
      <stop offset="1" stop-color="#FD9272"/>
    </linearGradient>
    <clipPath id="disk"><circle cx="{cx:.2f}" cy="{cy:.2f}" r="{rout:.2f}"/></clipPath>
  </defs>
  <rect width="{size:g}" height="{size:g}" fill="url(#bg)"/>
  <g fill="#fff">
    <rect x="{cx - length / 2:.2f}" y="{cy - hw:.2f}" width="{length:.2f}" height="{hw * 2:.2f}" transform="rotate(45 {cx:.2f} {cy:.2f})" clip-path="url(#disk)"/>
    <path d="{arc}"/>
    <path d="{arc}" transform="rotate(180 {cx:.2f} {cy:.2f})"/>
  </g>
</svg>
"""


def svg_glyph(fill: str) -> str:
    marked = svg_mark()
    # Drop the background rectangle; keep the white/black S.
    body = marked.replace('fill="#fff"', f'fill="{fill}"')
    body = body.replace(
        f'<rect width="{VIEW:g}" height="{VIEW:g}" fill="url(#bg)"/>\n  ',
        "",
    )
    return body


def write_wordmark_svg() -> None:
    scale = 320 / VIEW
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 360" role="img" aria-label="Sessly">
  <g transform="translate(24 20) scale({scale:.6})">
    {svg_mark().split("<svg", 1)[1].split(">", 1)[1].rsplit("</svg>", 1)[0]}
  </g>
  <text x="380" y="230" fill="#1E293B" font-family="Inter, Avenir Next, Helvetica Neue, Arial, sans-serif" font-size="148" font-weight="800" letter-spacing="-3">Sessly</text>
</svg>
"""
    (BRAND / "sessly-logo.svg").write_text(svg)


def render_wordmark_png() -> None:
    canvas = Image.new("RGBA", (1280, 360), (0, 0, 0, 0))
    mark = Image.open(IMAGES / "sessly-mark.png").convert("RGBA").resize((320, 320), Image.Resampling.LANCZOS)
    canvas.paste(mark, (24, 20))
    draw = ImageDraw.Draw(canvas)
    font_path = Path("/usr/share/fonts/truetype/macos/Inter-Bold.ttf")
    font = ImageFont.truetype(str(font_path), 148) if font_path.exists() else ImageFont.load_default()
    draw.text((380, 148), "Sessly", font=font, fill=(30, 41, 59, 255))
    save_png(canvas, BRAND / "sessly-logo-1280.png")


def render_svg(svg: str, size: int) -> Image.Image:
    svg_path = Path("/tmp/sessly-brand.svg")
    png_path = Path("/tmp/sessly-brand.png")
    svg_path.write_text(svg)
    script = f"""
import {{ readFileSync, writeFileSync }} from 'node:fs';
import {{ Resvg }} from '@resvg/resvg-js';
const png = new Resvg(readFileSync({str(svg_path)!r}), {{
  fitTo: {{ mode: 'width', value: {size} }},
  background: 'rgba(0,0,0,0)',
}}).render().asPng();
writeFileSync({str(png_path)!r}, png);
"""
    subprocess.check_call(["node", "--input-type=module", "-e", script], cwd=ROOT)
    return Image.open(png_path).convert("RGBA")


def main() -> None:
    source = find_source()
    official = Image.open(source).convert("RGB")
    master = resample(official, 1024)
    save_png(master, MASTER)

    full_sizes = {
        IMAGES / "icon.png": 1024,
        IMAGES / "adaptive-icon.png": 1024,
        IMAGES / "splash-icon.png": 1024,
        IMAGES / "sessly-mark.png": 1024,
        IMAGES / "favicon.png": 48,
        IMAGES / "apple-touch-icon.png": 180,
        BRAND / "sessly-mark-1024.png": 1024,
        BRAND / "sessly-app-icon-1024.png": 1024,
    }
    for path, size in full_sizes.items():
        save_png(resample(master, size), path)

    (BRAND / "sessly-mark.svg").write_text(svg_mark())
    (BRAND / "sessly-app-icon.svg").write_text(svg_mark())
    (BRAND / "sessly-glyph.svg").write_text(svg_glyph("#fff"))
    (BRAND / "sessly-mark-mono.svg").write_text(svg_glyph("#111827"))
    write_wordmark_svg()

    glyph = render_svg(svg_glyph("#fff"), 1024)
    foreground = scale_centered(glyph, ADAPTIVE_SCALE, 1024)
    save_png(foreground, IMAGES / "android-icon-foreground.png")
    save_png(resample(glyph, 96), IMAGES / "notification-icon.png")

    mono = foreground.copy()
    pixels = np.array(mono)
    pixels[..., 0:3] = 0
    save_png(Image.fromarray(pixels, "RGBA"), IMAGES / "android-icon-monochrome.png")
    mono_preview = Image.new("RGBA", (1024, 1024), (248, 250, 252, 255))
    mono_preview.alpha_composite(Image.fromarray(pixels, "RGBA"))
    save_png(mono_preview.convert("RGB"), BRAND / "sessly-mark-mono-1024.png")

    bg = Image.fromarray(np.round(gradient(1024, 1024)).astype(np.uint8), "RGB")
    save_png(bg, IMAGES / "android-icon-background.png")

    render_wordmark_png()


if __name__ == "__main__":
    main()
