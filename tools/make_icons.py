"""统一生成桌面与安卓的启动图标。

用法（在仓库根目录）：
    python tools/make_icons.py

输出：
    desktop/build/icon.ico   多尺寸 Windows 图标
    desktop/build/icon.png   256px 预览图
    android/res/mipmap-*/ic_launcher.png
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESKTOP = os.path.join(ROOT, "desktop", "build")
ANDROID_RES = os.path.join(ROOT, "android", "res")
SIZE = 1024

TOP = (37, 99, 235)
BOTTOM = (79, 70, 229)


def draw_icon() -> Image.Image:
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # 渐变底
    grad = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grad)
    for y in range(SIZE):
        t = y / (SIZE - 1)
        color = tuple(int(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
        gdraw.line([(0, y), (SIZE, y)], fill=color + (255,))

    # 圆角遮罩
    mask = Image.new("L", (SIZE, SIZE), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([0, 0, SIZE - 1, SIZE - 1], radius=int(SIZE * 0.22), fill=255)
    img.paste(grad, (0, 0), mask)

    # 白色气泡
    bx0, by0, bx1, by1 = int(SIZE * 0.20), int(SIZE * 0.24), int(SIZE * 0.80), int(SIZE * 0.68)
    draw.rounded_rectangle([bx0, by0, bx1, by1], radius=int(SIZE * 0.10), fill=(255, 255, 255, 255))
    tail = [
        (int(SIZE * 0.30), by1 - int(SIZE * 0.02)),
        (int(SIZE * 0.26), int(SIZE * 0.79)),
        (int(SIZE * 0.44), by1 - int(SIZE * 0.02)),
    ]
    draw.polygon(tail, fill=(255, 255, 255, 255))

    # 三个点
    r = int(SIZE * 0.045)
    cy = (by0 + by1) // 2
    for cx in (int(SIZE * 0.36), int(SIZE * 0.50), int(SIZE * 0.64)):
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(37, 99, 235, 255))

    return img


def main() -> None:
    os.makedirs(DESKTOP, exist_ok=True)
    icon = draw_icon()

    icon.resize((256, 256), Image.LANCZOS).save(os.path.join(DESKTOP, "icon.png"))
    icon.resize((256, 256), Image.LANCZOS).save(
        os.path.join(DESKTOP, "icon.ico"),
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print("desktop icon ->", os.path.join("desktop", "build", "icon.ico"))

    densities = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, size in densities.items():
        target = os.path.join(ANDROID_RES, folder)
        os.makedirs(target, exist_ok=True)
        icon.resize((size, size), Image.LANCZOS).save(os.path.join(target, "ic_launcher.png"))
        print("android icon ->", os.path.join("android", "res", folder, "ic_launcher.png"))


if __name__ == "__main__":
    main()
