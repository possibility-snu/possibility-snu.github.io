#!/usr/bin/env python3
"""Portfolio & Archive 엑셀 → data/projects.json 의 작업 한 개.

엑셀의 Index 행과 프로젝트 탭(Section | Block Type | Layout | Content | Media Link | Note)을 읽어
사이트 자료 형식으로 바꾼다. 영문(_en)은 이미 들어 있는 같은 작업의 번역을 블록 순서대로 이어 받는다.

    python3 tools/import_sheet.py 엑셀.xlsx P004 memory-food-2026 --names media_names.json [--write]

--names : 드라이브 파일 ID → 파일 이름 표(JSON). 이미지와 영상을 images/p004/<이름>.webp|.mp4 로 연결하는 데 쓴다.
          표에 없는 ID는 "drive:<ID>" 로 남겨서 무엇이 빠졌는지 보이게 한다.
--write : data/projects.json, data/knowledge.json 에 바로 반영. 없으면 결과만 화면에 출력.

웹용 파일 만들기는 tools/web_media.py.
"""
import argparse, json, re, sys
from pathlib import Path

try:
    import openpyxl
except ImportError:
    sys.exit('openpyxl 이 필요하다: pip install openpyxl')

ROOT = Path(__file__).resolve().parent.parent
SECTION_KEY = {'starting point': 'starting', 'exploration': 'exploration', 'outcomes': 'outcomes', 'further exploration': 'further'}
AREA_KEY = {'social': 'social', 'circular': 'circular', 'education': 'education'}
DRIVE_ID = re.compile(r'/d/([A-Za-z0-9_-]{20,})')


def drive_ids(cell):
    return DRIVE_ID.findall(cell or '')


def media_name(fid, names):
    """드라이브 파일 이름 → 사이트 파일 이름: 프로젝트 번호를 떼고 소문자로. P004_05_Brand_07.jpg → 05_brand_07"""
    title = names.get(fid)
    if not title:
        return None
    stem = Path(title).stem
    stem = re.sub(r'^P\d{3}_', '', stem)
    return ascii_name(stem)


def ascii_name(stem):
    """웹 주소용: 한글 등은 빼고 영문·숫자·밑줄만. P010_04_Products_01_고다현_작품_1 → 04_products_01_1"""
    s = re.sub(r'[^A-Za-z0-9_-]+', '_', stem)
    return re.sub(r'_+', '_', s).strip('_').lower()


YT = re.compile(r'https?://(?:www\.)?(?:youtube\.com|youtu\.be)/\S+')


def media_urls(cell):
    """줄바꿈 순서대로 영상 주소. 드라이브는 /view 주소로 정리, 유튜브는 그대로."""
    out = []
    for tok in re.split(r'\s+', cell or ''):
        if YT.match(tok):
            out.append(tok)
        else:
            m = DRIVE_ID.search(tok)
            if m:
                out.append(f'https://drive.google.com/file/d/{m.group(1)}/view')
    return out


def media_url(cell, fid):
    u = media_urls(cell)
    return u[0] if u else f'https://drive.google.com/file/d/{fid}/view'


def video_titles(note, n):
    """Note의 '영상별 제목: A / B / C.' → [A, B, C]. 없으면 빈 제목."""
    m = re.search(r'영상별 제목\s*:\s*([^.]+)', note or '')
    t = [x.strip() for x in m.group(1).split('/')] if m else []
    return (t + [''] * n)[:n]


def rows(ws):
    it = ws.iter_rows(values_only=True)
    head = [str(h or '').strip() for h in next(it)]
    for r in it:
        if any(v not in (None, '') for v in r):
            yield {h: ('' if v is None else str(v).strip()) for h, v in zip(head, r)}


def find_tab(wb, pid):
    for ws in wb.worksheets:
        if ws.title.upper().startswith(pid.upper() + ' '):
            return ws
    sys.exit(f'{pid} 탭을 찾지 못했다')


CHECK = re.compile(r'\s*\(([^()]*확인 필요[^()]*)\)')
warnings = []


def public(text, where):
    """'(… 확인 필요)' 같은 편집 메모는 화면에 내보내지 않고 경고로 알린다."""
    for m in CHECK.findall(text or ''):
        warnings.append(f'{where}: {m}')
    return CHECK.sub('', text or '').strip()


def parse_credits(text):
    out = []
    for line in re.split(r'\n+|;(?![^()]*\))', text or ''):   # 괄호 안의 ; 는 나누지 않는다
        line = line.strip()
        if '확인 필요' in line and ':' not in line:
            warnings.append(f'Credits: {line.strip()}')
            continue
        if ':' in line:
            role, names = line.split(':', 1)
            out.append({'role': role.strip(), 'names': public(names, f'Credits {role.strip()}')})
        elif line.strip():
            out.append({'role': '', 'names': line.strip(), 'note': '역할 미정'})
    return out


def build(xlsx, pid, slug, names):
    wb = openpyxl.load_workbook(xlsx, data_only=True)
    index = {r['Project ID']: r for r in rows(wb['Index'])}
    if pid not in index:
        sys.exit(f'Index 탭에 {pid} 가 없다')
    ix = index[pid]
    folder = f'images/{pid.lower()}/'
    missing = []

    def img_path(fid, ext='webp', suffix=''):
        n = media_name(fid, names)
        if not n:
            missing.append(fid)
            return f'drive:{fid}'
        return f'{folder}{n}{suffix}.{ext}'

    def image(fid, caption='', zoom=False):
        o = {'src': img_path(fid), 'alt': caption, 'alt_en': ''}
        f = ROOT / o['src']
        if f.exists():               # 줄 배치에 쓰는 원본 비율
            from PIL import Image
            o['w'], o['h'] = Image.open(f).size
        if caption:
            o['caption'] = caption
            o['caption_en'] = ''
        if zoom:
            o['zoom'] = True
        return o

    year = re.search(r'(19|20)\d{2}', ix.get('Period', ''))
    cover_ids = drive_ids(ix.get('Cover Image'))
    p = {
        'id': slug, 'pid': pid, 'visible': False,
        'year': int(year.group(0)) if year else None,
        # Archive 11부터 Index L·M열: Start Year / End Year (단일 연도는 같은 값)
        'start_year': int(ix['Start Year']) if ix.get('Start Year') else (int(year.group(0)) if year else None),
        'end_year': int(ix['End Year']) if ix.get('End Year') else (int(year.group(0)) if year else None),
        'period': ix.get('Period', ''), 'period_en': '',
        'title': ix.get('Title', ''), 'title_en': '',
        'subtitle': ix.get('Subtitle', ''), 'subtitle_en': '',
        'areas': [AREA_KEY[a.strip().lower()] for a in re.split(r'[,/]', ix.get('Area', '')) if a.strip().lower() in AREA_KEY],
        'partners': public(ix.get('Partners', ''), 'Partners'), 'partners_en': '',
        'summary': ix.get('Summary', ''), 'summary_en': '',
        'status': ix.get('Status', ''), 'sheet_visibility': ix.get('Visibility', ''),
        'sections': [], 'knowledge': [], 'links': [],
        'credits': parse_credits(ix.get('Credits', '')),
    }
    if cover_ids:
        p['cover'] = {'src': img_path(cover_ids[0]), 'alt': p['title'], 'alt_en': ''}

    sec = None
    for r in rows(find_tab(wb, pid)):
        if r['Section'].lower() == 'overview' and r['Block Type'].lower() == 'video':
            # 대표 영상: 사이트에 올린 mp4를 상세 페이지 맨 위에서 소리 없이 자동·반복 재생.
            # 목록·카드에는 영상에서 뽑은 정지 프레임(cover.src)을 쓴다.
            vid = drive_ids(r['Media Link'])
            stem = f'{folder}cover'
            p['cover'] = {'video': f'{stem}.mp4', 'poster': f'{stem}_poster.webp', 'src': f'{stem}_poster.webp',
                          'muted': True, 'alt': r['Content'] or p['title'], 'alt_en': '', 'note': r['Note']}
            continue
        key = SECTION_KEY.get(r['Section'].lower())
        if not key:
            continue
        if not sec or sec['key'] != key:
            sec = {'key': key, 'heading': '', 'heading_en': '', 'blocks': []}
            p['sections'].append(sec)
        t, lay, content, note = r['Block Type'].lower(), r['Layout'], r['Content'], r['Note']
        ids = drive_ids(r['Media Link'])
        # 확대 보기: Note에 그래픽·도식이라고 적힌 이미지만 (본문 제목의 '확대' 같은 말에 걸리지 않게)
        zoom = any(w in note for w in ('추출', '다이어그램', '그래프', '도식', '클릭 확대'))
        b = None
        if t == 'heading':
            if not sec['heading'] and not sec['blocks']:
                sec['heading'] = content
                continue
            b = {'type': 'heading', 'text': content, 'text_en': ''}
        elif t == 'text':
            b = {'type': 'text', 'text': content, 'text_en': ''}
        elif t == 'image':
            b = {'type': 'image', 'layout': lay or 'Standard', 'image': image(ids[0], content, zoom) if ids else None}
        elif t == 'image group':
            b = {'type': 'group', 'layout': lay or 'Equal 3', 'caption': content, 'caption_en': '',
                 'items': [image(i, '', zoom) for i in ids]}
        elif t in ('text + image', 'text+image'):
            b = {'type': 'textimage', 'layout': lay, 'text': content, 'text_en': '',
                 'image': image(ids[0], '', zoom) if ids else None}
        elif t == 'video':
            # 원본 주소만 적는다. 유튜브에 올린 뒤에는 url만 유튜브 주소로 바꾸면 된다.
            fid = ids[0] if ids else ''
            b = {'type': 'video', 'layout': lay or 'Full Width',
                 'url': media_url(r['Media Link'], fid), 'caption': content, 'caption_en': ''}
        elif t == 'video group':
            urls = media_urls(r['Media Link'])
            titles = video_titles(note, len(urls))
            loop = '자동' in note and '자동재생 없음' not in note
            if loop:   # 모션 포스터: 사이트에 올린 mp4를 소리 없이 반복 재생
                items = [{'src': img_path(i, 'mp4'), 'poster': img_path(i, 'webp', '_poster'), 'alt': content, 'alt_en': ''} for i in ids]
            else:      # 누르면 재생, 원래 소리 그대로
                items = [{'url': u, 'caption': tt, 'caption_en': ''} for u, tt in zip(urls, titles)]
            b = {'type': 'videogroup', 'layout': lay or 'Equal 2', 'caption': content, 'caption_en': '', 'items': items}
        elif t == 'media group':
            # 영상과 이미지를 한 줄에 섞어 놓는 묶음(P016 03–05). Note 첫 줄들의 파일명 확장자로 영상/이미지를 가른다.
            fnames = [ln.strip() for ln in note.splitlines() if re.match(r'P\d{3}_', ln.strip())]
            urls = media_urls(r['Media Link'])
            items = []
            for i, (fid, u) in enumerate(zip(ids, urls)):
                nm = fnames[i] if i < len(fnames) else ''
                if re.search(r'\.(mov|mp4|m4v)$', nm, re.I):
                    items.append({'url': u, 'caption': '', 'caption_en': ''})
                else:
                    items.append(image(fid, '', zoom))
            b = {'type': 'mediagroup', 'layout': lay or 'Equal 3', 'caption': content, 'caption_en': '', 'items': items}
        else:
            print(f'! 모르는 Block Type: {r["Block Type"]}', file=sys.stderr)
            continue
        if note:
            b['note'] = note          # 편집 지시. 화면에는 보이지 않는다.
        if '숨김' in note or '공개 보류' in note:
            b['hidden'] = True        # 공개 승인 전 블록: 자료에는 두고 화면에는 그리지 않는다
            warnings.append(f'숨김 블록: {content}')
        sec['blocks'].append(b)

    ka = [r for r in rows(wb['Knowledge Assets']) if r['Project ID'] == pid]
    p['knowledge'] = [r['Asset ID'] for r in ka]
    for r in rows(wb['Related Links']):
        if r['Project ID'] == pid:
            p['links'].append({'label': r['Title'], 'label_en': '', 'source': r['Source'], 'source_en': '',
                               'type': r['Type'], 'url': r['URL']})
    assets = [{'id': r['Asset ID'], 'visible': False, 'type': r['Type'], 'year': r['Year'],
               'title': r['Title'], 'title_en': '', 'url': r['URL'], 'project': slug,
               'sheet_visibility': r['Visibility'], 'note': r['Note']} for r in ka]
    return p, assets, sorted(set(missing))


def carry_en(new, old):
    """이미 번역해 둔 영문을 같은 자리(구역 순서 · 블록 순서 · 같은 종류)끼리 옮긴다."""
    if not old:
        return
    for k in ('title_en', 'subtitle_en', 'period_en', 'partners_en', 'summary_en', 'format', 'format_en'):
        if old.get(k):
            new[k] = old[k]
    if old.get('cover') and new.get('cover'):
        new['cover']['alt'] = old['cover'].get('alt', new['cover']['alt'])
        new['cover']['alt_en'] = old['cover'].get('alt_en', '')
    for c_new, c_old in zip(new.get('credits', []), old.get('credits', [])):
        for k in ('role_en', 'names_en'):
            if c_old.get(k):
                c_new[k] = c_old[k]
    for ln, lo in zip(new.get('links', []), old.get('links', [])):
        for k in ('label', 'label_en', 'source', 'source_en'):
            if lo.get(k):
                ln[k] = lo[k]
    old_secs = {s['key']: s for s in old.get('sections', [])}
    for s in new['sections']:
        so = old_secs.get(s['key'])
        if not so:
            continue
        s['heading_en'] = so.get('heading_en', '')
        for bn, bo in zip(s['blocks'], so.get('blocks', [])):
            if bn['type'] != bo.get('type'):
                continue
            for k in ('text_en', 'caption_en', 'title', 'title_en'):
                if bo.get(k):
                    bn[k] = bo[k]
            if bn.get('image') and bo.get('image'):
                for k in ('alt', 'alt_en', 'caption', 'caption_en'):
                    if k in bo['image']:
                        bn['image'][k] = bo['image'][k]
            for i_new, i_old in zip(bn.get('items', []), bo.get('items', [])):
                for k in ('alt', 'alt_en', 'caption', 'caption_en'):
                    if k in i_old and i_old[k]:
                        i_new[k] = i_old[k]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('xlsx'); ap.add_argument('pid'); ap.add_argument('slug')
    ap.add_argument('--names', help='드라이브 파일 ID → 파일 이름 JSON')
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    names = json.load(open(a.names, encoding='utf-8')) if a.names else {}
    p, assets, missing = build(a.xlsx, a.pid, a.slug, names)

    pj = ROOT / 'data/projects.json'
    data = json.load(open(pj, encoding='utf-8'))
    old = next((x for x in data['projects'] if x['id'] == a.slug), None)
    carry_en(p, old)
    p['year'] = p.get('end_year') or p['year']
    if old:
        p['visible'] = old.get('visible', False)
        for k in ('period', 'period_en'):   # 사이트에서 다듬은 기간 표기는 지킨다
            if old.get(k): p[k] = old[k]
        # 사이트에서 빼기로 한 미디어(드라이브 ID)는 엑셀에 남아 있어도 다시 넣지 않는다
        if (old.get('cover', {}).get('video') or old.get('cover', {}).get('embed')) and not p.get('cover', {}).get('video'):
            p['cover'] = old['cover']   # 사이트에서 정한 대표 영상은 지킨다(시트에 대표 영상 줄이 없을 때)
        if old.get('exclude'):
            p['exclude'] = old['exclude']
            for s in p['sections']:
                s['blocks'] = [b for b in s['blocks'] if not any(x in json.dumps(b) for x in p['exclude'])]
        for k in ('related',):
            if old.get(k):
                p[k] = old[k]

    for w in warnings:
        print(f'! 확인 필요 — {w}', file=sys.stderr)
    if missing:
        print(f'! 파일 이름을 모르는 드라이브 ID {len(missing)}개: ' + ', '.join(missing), file=sys.stderr)
    if not a.write:
        print(json.dumps(p, ensure_ascii=False, indent=1))
        return
    data['projects'] = [p if x['id'] == a.slug else x for x in data['projects']]
    if not old:
        data['projects'].append(p)
    json.dump(data, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    kj = ROOT / 'data/knowledge.json'
    kn = json.load(open(kj, encoding='utf-8'))
    have = {x['id']: x for x in kn['assets']}
    for s in assets:
        o = have.get(s['id'])
        if o:   # 공개 여부와 번역, 다듬은 주소는 사이트 쪽 값을 지킨다
            for k in ('visible', 'title_en', 'url', 'type_ko', 'pages'):
                if k in o:
                    s[k] = o[k]
        have[s['id']] = s
    kn['assets'] = sorted(have.values(), key=lambda x: x['id'])
    json.dump(kn, open(kj, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{a.pid} → data/projects.json ({a.slug}), 지식자산 {len(assets)}개')


if __name__ == '__main__':
    main()
