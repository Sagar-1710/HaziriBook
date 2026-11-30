"""Generates the Expo icon set from assets/icon-source.png (one 1024x1024 logo)."""

from PIL import Image

SRC = "assets/icon-source.png"
BG = (250, 192, 4)  # logo's yellow, used as adaptive background color
SAFE = 0.62  # emblem scale for adaptive foreground/monochrome safe zone


def load():
    return Image.open(SRC).convert("RGBA")


def emblem(scale):
    """Full logo scaled down and centred on a transparent 1024 canvas."""
    base = load()
    size = int(1024 * scale)
    small = base.resize((size, size), Image.LANCZOS)
    canvas = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    off = (1024 - size) // 2
    canvas.paste(small, (off, off))
    return canvas


def monochrome(scale, threshold=120):
    """Dark parts of the emblem as a single-colour silhouette on transparent."""
    art = emblem(scale).convert("RGB")
    src = art.load()
    out = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    dst = out.load()
    for y in range(1024):
        for x in range(1024):
            r, g, b = src[x, y]
            if (r + g + b) / 3 < threshold:
                dst[x, y] = (0, 0, 0, 255)
    return out


def main():
    load().save("assets/icon.png")
    load().resize((48, 48), Image.LANCZOS).save("assets/favicon.png")

    emblem(SAFE).save("assets/android-icon-foreground.png")
    Image.new("RGBA", (1024, 1024), BG + (255,)).save("assets/android-icon-background.png")
    monochrome(SAFE).save("assets/android-icon-monochrome.png")

    # Launch splash: emblem on transparent, drawn over the yellow window background.
    emblem(0.55).save("assets/splash-icon.png")


if __name__ == "__main__":
    main()
