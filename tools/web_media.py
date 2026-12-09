#!/usr/bin/env python3
"""드라이브 원본 → 사이트용 파일 (images/pXXX/).

    python3 tools/web_media.py 원본폴더 P004 [--motion P004_07_Exhibition_02.mp4 P004_07_Exhibition_03.mp4]

- 이름 규칙: 프로젝트 번호를 떼고 소문자. P004_05_Brand_07.jpg → images/p004/05_brand_07.webp
- 사진: 긴 쪽 2400px, webp 품질 80. 원본이 더 작으면 그대로 크기 유지.
- 도식·그래픽(파일 이름에 mapping, type, diagram, graph, chart, prologue 가 들어간 png): 3200px, 품질 88. 글자가 뭉개지지 않게.
- --motion 으로 지정한 영상: 소리 없는 H.264 mp4(폭 1080px, 반복 재생용)와 6초 지점 장면 포스터(_poster.webp).
- 그 밖의 영상은 만들지 않는다. 누르면 재생되는 영상은 드라이브 플레이어로 연결한다.
원본은 건드리지 않는다. 필요: Pillow, ffmpeg.
"""
import argparse, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
GRAPHIC = re.compile(r'(mapping|type|diagram|graph|chart|prologue|map|process|consortium|research|scenario|greetingcard|monitoring|consortium|attendance|prototype|branding|participation|identity|character|recruitment|olymcup|mbti|researchprocess|board|problemcards|hintcards|gameelements|global)', re.I)


def site_name(path):
    # 한글 등은 빼고 영문·숫자·밑줄만 (import_sheet.py 의 ascii_name 과 같은 규칙)
    s = re.sub(r'^P\d{3}_', '', path.stem)
    s = re.sub(r'[^A-Za-z0-9_-]+', '_', s)
    return re.sub(r'_+', '_', s).strip('_').lower()


def image(src, dst):
    big = src.suffix.lower() == '.png' and GRAPHIC.search(src.stem)
    max_side, q = (3200, 88) if big else (2400, 80)
    im = ImageOps.exif_transpose(Image.open(src))
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[-1]); im = bg
    elif im.mode != 'RGB':
        im = im.convert('RGB')
    if max(im.size) > max_side:
        im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=q, method=6)
    return im.size


def motion(src, dst_mp4, dst_poster):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(src), '-an',
                    '-vf', "scale='min(1080,iw)':-2", '-c:v', 'libx264', '-preset', 'veryfast',
                    '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(dst_mp4)], check=True)
    with tempfile.TemporaryDirectory() as tmp:
        frame = Path(tmp) / 'f.png'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', '6', '-i', str(dst_mp4), '-frames:v', '1', str(frame)], check=True)
        image(frame, dst_poster)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('pid')
    ap.add_argument('--motion', nargs='*', default=[])
    a = ap.parse_args()
    src = Path(a.src)
    out = ROOT / 'images' / a.pid.lower()
    out.mkdir(parents=True, exist_ok=True)
    motions = {Path(m).name for m in a.motion}
    for f in sorted(src.rglob('*')):
        if not f.is_file():
            continue
        ext = f.suffix.lower()
        n = site_name(f)
        if ext in ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'):
            size = image(f, out / f'{n}.webp')
            print(f'{f.name} → {n}.webp {size[0]}×{size[1]} {(out / f"{n}.webp").stat().st_size // 1024}KB')
        elif ext in ('.mp4', '.mov') and f.name in motions:
            motion(f, out / f'{n}.mp4', out / f'{n}_poster.webp')
            print(f'{f.name} → {n}.mp4 {(out / f"{n}.mp4").stat().st_size // 1024}KB + {n}_poster.webp')
    missing = motions - {f.name for f in src.rglob('*')}
    if missing:
        print('! 찾지 못한 영상: ' + ', '.join(sorted(missing)), file=sys.stderr)


if __name__ == '__main__':
    main()
