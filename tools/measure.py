#!/usr/bin/env python3
"""
이미지를 넣은 뒤 위치를 맞출 때 쓰는 측정 도구.

1) 엄폐물(cover.png)의 숨는 기준선 찾기 → config.js 의 coverLine
    python3 -I tools/measure.py cover assets/classroom/cover.png
   각 줄(행)마다 "불투명한 픽셀 비율"을 출력합니다.
   비율이 크게 뛰는 첫 줄(예: 0.25 → 0.87)이 책상/파티션 윗면입니다.
   그 줄의 높이 비율(두 번째 숫자)을 coverLine 에 넣으세요.

2) 배경(bg.png)의 바닥선 찾기 → config.js 의 bossPos.y
    python3 -I tools/measure.py bg assets/office/bg.png out.png
   게임 화면 크기(960x600)로 줄이고 50px마다 빨간 눈금을 그린 out.png 를 만듭니다.
   그림을 열어서 바닥이 시작하는 y 를 읽고, 상사의 발이 그 근처(조금 아래)에 오게 bossPos.y 를 정하세요.
"""
import sys

from PIL import Image, ImageDraw


def cover(path):
    im = Image.open(path).convert('RGBA')
    a = im.getchannel('A').load()
    w, h = im.size
    for y in range(0, h, 8):
        filled = sum(1 for x in range(0, w, 4) if a[x, y] > 128) / (w / 4)
        print(f'y={y:4d}  높이비율={y / h:.3f}  불투명={filled:.2f}')


def bg(path, out):
    im = Image.open(path).convert('RGB').resize((960, 600))
    d = ImageDraw.Draw(im)
    for y in range(0, 600, 50):
        d.line([(0, y), (960, y)], fill=(255, 0, 0))
        d.text((2, y + 1), str(y), fill=(255, 0, 0))
    im.save(out)
    print('저장:', out)


if __name__ == '__main__':
    if len(sys.argv) >= 3 and sys.argv[1] == 'cover':
        cover(sys.argv[2])
    elif len(sys.argv) >= 4 and sys.argv[1] == 'bg':
        bg(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
