"""Builds Jatra's gallery film for the Liberty engine (public/js/hero3d.js).

A sequence of slow camera moves over six photographs, cross-faded, graded as one film:
  chapter I  = film frames 0..242   (Sylhet tea -> Srimangal railway -> Jaintapur lilies)
  chapter II = film frames 242..501 (Jaintapur -> Cox's Bazar -> Sajek mist -> Sajek at sunset)

Frame 0 is the picture that hangs on the wall (painting.webp). Frames 0..36 show exactly the part of it given by
FILM_IN_PAINTING (the engine lays them over the picture there), then the push carries on at the same pace and eases.
The last frame is the picture that hangs on the wall at night (painting-night.webp); the film comes to rest on it.

Packed as the engine reads it: uint32 count, count + 1 uint32 absolute byte offsets, then the WebP frames.
Usage (from frontend/): python scripts/make-film.py src/assets/photos public
"""
import io
import math
import struct
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

PHOTOS, PUBLIC = Path(sys.argv[1]), Path(sys.argv[2])
HD, SD = (1600, 900), (1280, 720)   # the photos are about 1600 px wide: larger frames would only be upscaled
LAST = 501

FILM_IN_PAINTING = [[0, 1.0000, 0.0000, 0.0000, 1.0000, 1.0000], [4, 1.0082, 0.0036, 0.0015, 0.9918, 0.9918], [8, 1.0196, 0.0089, 0.0032, 0.9808, 0.9808],
                    [12, 1.0345, 0.0160, 0.0053, 0.9666, 0.9666], [16, 1.0536, 0.0248, 0.0079, 0.9492, 0.9492], [20, 1.0772, 0.0356, 0.0110, 0.9284, 0.9284],
                    [24, 1.1060, 0.0482, 0.0146, 0.9042, 0.9042], [28, 1.1408, 0.0628, 0.0187, 0.8765, 0.8765], [32, 1.1825, 0.0792, 0.0232, 0.8456, 0.8456],
                    [36, 1.2321, 0.0973, 0.0282, 0.8116, 0.8116]]


def lerp(a, b, t):
    return a + (b - a) * t


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def in_painting(f):
    """[left, top, width, height] as shares of the picture, as the engine interpolates them."""
    T = FILM_IN_PAINTING
    i = 1
    while i < len(T) - 1 and T[i][0] < f:
        i += 1
    a, b = T[i - 1], T[i]
    k = min(1.0, max(0.0, (f - a[0]) / (b[0] - a[0])))
    return [lerp(a[j], b[j], k) for j in range(2, 6)]


def load(name, top=0.5):
    """A 16:9 crop of the photo (`top`: where the crop sits in its height, 0 top, 1 bottom)."""
    im = Image.open(PHOTOS / f"{name}.webp").convert("RGB")
    w, h = im.size
    ch = w * 9 / 16
    if ch > h:
        cw = h * 16 / 9
        x0 = (w - cw) / 2
        return im, (x0, 0.0, cw, float(h))
    y0 = (h - ch) * top
    return im, (0.0, y0, float(w), ch)


class Move:
    """A camera move over one photo: the view is a 16:9 window, `zoom(f)` times smaller than the base crop, centred
    on `centre(f)` (shares of the base crop), kept inside the photo."""

    def __init__(self, photo, top, zoom, centre, soft=1.0):
        self.im, self.base = load(photo, top)
        self.zoom, self.centre = zoom, centre
        self.soft = soft   # Gaussian blur radius at HD: fine foliage costs the most bytes, and the engine's grain and sharpening sit on top

    def rect(self, f):
        x0, y0, bw, bh = self.base
        z = self.zoom(f)
        cx, cy = self.centre(f)
        w, h = bw / z, bh / z
        W, H = self.im.size
        x = min(max(x0 + cx * bw - w / 2, 0.0), W - w)
        y = min(max(y0 + cy * bh - h / 2, 0.0), H - h)
        return (x, y, x + w, y + h)

    def frame(self, f, size):
        im = self.im.resize(size, Image.LANCZOS, box=self.rect(f))
        return im.filter(ImageFilter.GaussianBlur(self.soft * size[0] / HD[0])) if self.soft else im


# ---- Shot 1: the tea garden. Registered on the picture to frame 36, then the push eases out. ----
V36 = (math.log(1.2321) - math.log(1.1825)) / 4   # ln-zoom per frame at frame 36 (the pace the dive hands over at)
VCX = ((0.0973 + 0.8116 / 2) - (0.0792 + 0.8456 / 2)) / 4
VCY = ((0.0282 + 0.8116 / 2) - (0.0232 + 0.8456 / 2)) / 4
EASE, SLOW = 26, 0.0016


def tea_zoom(f):
    if f <= 36:
        return 1 / in_painting(f)[2]
    # pace eases from V36 to SLOW over EASE frames (integrated exactly, frame by frame)
    z = math.log(1.2321)
    for k in range(36, int(f)):
        z += lerp(V36, SLOW, smooth((k + 0.5 - 36) / EASE))
    k = int(f)
    z += (f - k) * lerp(V36, SLOW, smooth((k + 0.5 - 36) / EASE))
    return math.exp(z)


def tea_centre(f):
    if f <= 36:
        r = in_painting(f)
        return (r[0] + r[2] / 2, r[1] + r[3] / 2)
    d = f - 36
    fall = 30 * (1 - math.exp(-d / 30))   # the drift slows with the push
    return (0.0973 + 0.8116 / 2 + VCX * fall, 0.0282 + 0.8116 / 2 + VCY * fall)


def push(z0, z1, a, b, ease_in=True, ease_out=True):
    """Zoom from z0 at frame a to z1 at frame b, evenly in ln-zoom (eased at either end if asked)."""
    def zoom(f):
        t = min(1.0, max(0.0, (f - a) / (b - a)))
        if ease_in and ease_out:
            t = smooth(t)
        elif ease_out:
            t = 1 - (1 - t) ** 2
        elif ease_in:
            t = t * t
        return math.exp(lerp(math.log(z0), math.log(z1), t))
    return zoom


def drift(c0, c1, a, b, ease=True):
    def centre(f):
        t = min(1.0, max(0.0, (f - a) / (b - a)))
        if ease:
            t = smooth(t)
        return (lerp(c0[0], c1[0], t), lerp(c0[1], c1[1], t))
    return centre


SHOTS = [   # (from frame, to frame, move); neighbours overlap where they cross-fade
    (0, 128, Move("sylhet-tea-garden", 0.45, tea_zoom, tea_centre)),
    (112, 208, Move("srimangal-railway", 0.5, push(1.02, 1.32, 112, 208, False, False), drift((0.56, 0.5), (0.66, 0.52), 112, 208, False), soft=1.5)),
    (192, 272, Move("jaintapur-lilies", 0.6, push(1.06, 1.22, 192, 272, False, False), drift((0.44, 0.52), (0.54, 0.5), 192, 272, False))),
    (256, 406, Move("coxs-bazar-boat", 0.5, push(1.03, 1.3, 256, 406, False, False), drift((0.5, 0.52), (0.44, 0.54), 256, 406, False))),
    (390, 440, Move("sajek-mist", 0.35, push(1.05, 1.16, 390, 440, False, False), drift((0.6, 0.5), (0.54, 0.48), 390, 440, False))),
    (420, LAST, Move("sajek-sunset", 0.55, push(1.0, 1.14, 420, LAST, False, True), drift((0.5, 0.5), (0.55, 0.52), 420, LAST, True))),
]


def grade(im):
    """One look for every photo: a little less saturation, warm highlights, a soft S-curve, lifted blacks."""
    a = np.asarray(im, dtype=np.float32) / 255.0
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    a = lum[..., None] + (a - lum[..., None]) * 0.9
    a = a * np.array([1.025, 1.0, 0.965], dtype=np.float32)
    a = np.clip(a, 0, 1)
    a = a + (a * a * (3 - 2 * a) - a) * 0.22
    a = a * 0.95 + 0.028
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def frame(f, size):
    live = [(a, b, m) for (a, b, m) in SHOTS if a <= f <= b]
    if len(live) == 1:
        return grade(live[0][2].frame(f, size))
    (a1, b1, m1), (a2, b2, m2) = live[0], live[1]
    t = smooth((f - a2) / (b1 - a2))
    img = Image.blend(m1.frame(f, size), m2.frame(f, size), t)
    return grade(img)


def webp(im, q):
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=q, method=5)
    return buf.getvalue()


def pack(frames, path):
    head = 4 + 4 * (len(frames) + 1)
    offsets = [head]
    for b in frames:
        offsets.append(offsets[-1] + len(b))
    with open(path, "wb") as out:
        out.write(struct.pack(f"<I{len(offsets)}I", len(frames), *offsets))
        for b in frames:
            out.write(b)
    print(path.name, len(frames), "frames", round(offsets[-1] / 1e6, 2), "MB")


def render(f):
    big = frame(f, HD)
    return webp(big, 45), webp(big.resize(SD, Image.LANCZOS), 42)


def main():
    film_dir = PUBLIC / "assets" / "film"
    film_dir.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor() as pool:   # frames are independent: one per core
        out = list(pool.map(render, range(LAST + 1), chunksize=8))
    hd, sd = [a for a, _ in out], [b for _, b in out]
    first, last = frame(0, HD), frame(LAST, HD)
    pack(hd[:243], film_dir / "ch1-hd.bin")
    pack(hd[242:], film_dir / "ch2-hd.bin")
    pack(sd[:243], film_dir / "ch1-720.bin")
    pack(sd[242:], film_dir / "ch2-720.bin")

    hall = PUBLIC / "assets" / "hall"
    hall.mkdir(parents=True, exist_ok=True)
    first.save(hall / "painting.webp", "WEBP", quality=86, method=6)
    last.save(hall / "painting-night.webp", "WEBP", quality=86, method=6)

    pics = PUBLIC / "assets" / "paintings"
    pics.mkdir(parents=True, exist_ok=True)
    for _, _, move in SHOTS:   # the overlay shows the stills large, so without the film's softening
        move.soft = 0
    frame(0, HD).save(pics / "sylhet.webp", "WEBP", quality=84)
    frame(LAST, HD).save(pics / "sajek.webp", "WEBP", quality=84)
    first.resize((440, 248), Image.LANCZOS).save(pics / "sylhet-thumb.webp", "WEBP", quality=82)
    last.resize((440, 248), Image.LANCZOS).save(pics / "sajek-thumb.webp", "WEBP", quality=82)

    # the two pictures on the side walls of the room (4:3)
    for name, out in (("srimangal-railway", "side-left"), ("coxs-bazar-boat", "side-right")):
        im = Image.open(PHOTOS / f"{name}.webp").convert("RGB")
        w, h = im.size
        cw = h * 4 / 3
        im = im.crop(((w - cw) / 2, 0, (w + cw) / 2, h)).resize((640, 480), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
        grade(im).save(hall / f"{out}.webp", "WEBP", quality=70)


if __name__ == "__main__":
    main()
