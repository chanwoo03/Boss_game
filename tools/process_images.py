#!/usr/bin/env python3
"""
GPT로 만든 이미지를 게임용 크기/형식으로 바꿔서 assets/ 에 넣는 스크립트.

사용법:
    python3 -I tools/process_images.py <원본_폴더> assets

<원본_폴더> 구조 (assets/ 와 같은 폴더 이름):
    office/ classroom/ seatmate/ lecture/   ← bg.png, cover.png, boss_*.png
    items/                                  ← <물건id>.png
    hands/                                  ← fist.png, hold.png, watergun.png, finger.png

변환 규칙:
    bg.png       → RGB (투명 없음), 크기 그대로 (1536x1024 권장)
    cover.png    → RGBA, 크기 그대로. 1536x1024로 왔으면 아래 400px만 잘라 1536x400
    boss_*.png   → RGBA, 512x768 (원본 1024x1536의 절반)
    items/*.png  → RGBA, 256x256
    hands/*.png  → RGBA, 512x512
같은 이름의 파일은 덮어씁니다. 원본 폴더 밖의 파일은 건드리지 않습니다.
"""
import os
import sys

from PIL import Image

SIZES = {'items': (256, 256), 'hands': (512, 512)}


def convert(path, folder, name):
    im = Image.open(path)
    if name == 'bg.png':
        return im.convert('RGB')
    im = im.convert('RGBA')
    if name == 'cover.png':
        if im.height > 400 and im.width >= 1536 and im.height >= 1000:
            im = im.crop((0, im.height - 400 * im.height // 1024, im.width, im.height))
            im = im.resize((1536, 400), Image.LANCZOS)
        return im
    if name.startswith('boss_'):
        return im.resize((512, 768), Image.LANCZOS)
    if folder in SIZES:
        return im.resize(SIZES[folder], Image.LANCZOS)
    return im


def main(src, dst):
    count = 0
    for folder in sorted(os.listdir(src)):
        sdir = os.path.join(src, folder)
        if not os.path.isdir(sdir) or folder.startswith(('.', '__')):
            continue
        os.makedirs(os.path.join(dst, folder), exist_ok=True)
        for name in sorted(os.listdir(sdir)):
            if not name.lower().endswith('.png'):
                continue
            out = convert(os.path.join(sdir, name), folder, name)
            out.save(os.path.join(dst, folder, name.lower()), optimize=True)
            print(f'{folder}/{name.lower()}  {out.size[0]}x{out.size[1]} {out.mode}')
            count += 1
    print(f'{count}개 처리 완료')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
