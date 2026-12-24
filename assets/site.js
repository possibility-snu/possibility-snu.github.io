/* 제3의 가능성 · possibility.snu.ac.kr
   국문 페이지는 맨 위 폴더에, 영문 페이지는 en/ 폴더에 있다.
   두 쪽 모두 이 파일 하나가 data/ 의 자료를 읽어 화면을 그린다.
   visible이 true인 작업·자료만 보인다. 주소에 &draft=1 을 붙이면 비공개 항목도 미리 볼 수 있다. */

(function () {
  const body = document.body;
  const LANG = document.documentElement.lang === 'en' ? 'en' : 'ko';
  const ROOT = body.dataset.root || '';          // 국문 '' / 영문 '../'
  const EN = LANG === 'en';
  const DRAFT = new URLSearchParams(location.search).get('draft') === '1';

  const T = {
    all:       { ko: '전체', en: 'All' },
    allProj:   { ko: '모든 작업', en: 'All Projects' },
    series:    { ko: '시리즈', en: 'Series' },
    area:      { ko: '분야', en: 'Area' },
    year:      { ko: '연도', en: 'Year' },
    starting:  { ko: 'Starting Point', en: 'Starting Point' },
    exploration: { ko: 'Exploration', en: 'Exploration' },
    outcomes:  { ko: 'Outcomes', en: 'Outcomes' },
    further:   { ko: 'Further Exploration', en: 'Further Exploration' },
    knowledge: { ko: 'Knowledge Assets', en: 'Knowledge Assets' },
    links:     { ko: 'Related Links', en: 'Related Links' },
    credits:   { ko: 'Credits', en: 'Credits' },
    partners:  { ko: '협력', en: 'Partners' },
    related:   { ko: 'Related Projects', en: 'Related Projects' },
    back:      { ko: '작업 목록', en: 'All projects' },
    with:      { ko: 'with', en: 'with' },
    pages:     { ko: '쪽', en: 'pages' },
    zoom:      { ko: '확대 보기', en: 'Enlarge' },
    close:     { ko: '닫기', en: 'Close' },
    videoAlt:  { ko: '재생이 안 되면 드라이브에서 열기', en: 'Open in Google Drive if it does not play' },
    noText:    { ko: '', en: 'English text in preparation.' },
    notFound:  { ko: '작업을 찾을 수 없다.', en: 'Project not found.' },
    empty:     { ko: '해당하는 작업이 없다.', en: 'No projects here yet.' },
    draft:     { ko: '비공개 미리보기', en: 'Private preview' },
    soon:      { ko: '준비 중', en: 'in preparation' },
    play:      { ko: '재생', en: 'Play' },
    soundOn:   { ko: '소리 켜기', en: 'Sound on' },
    soundOff:  { ko: '소리 끄기', en: 'Sound off' },
    fullVideo: { ko: '드라이브에서 보기', en: 'Watch on Google Drive' },
    pause:     { ko: '정지', en: 'Pause' },
  };
  const t = (k) => T[k][LANG];
  const AREAS = ['social', 'circular', 'education'];
  const AREA_LABEL = { social: 'Social', circular: 'Circular', education: 'Education' };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 영문 칸이 비어 있으면 국문을 쓴다
  const pick = (o, key) => (o ? ((EN && o[key + '_en']) ? o[key + '_en'] : (o[key] || '')) : '');
  // 문단은 빈 줄로 나눈다. 모든 줄이 '- '로 시작하는 문단은 목록으로 그린다.
  const paras = (s) => String(s || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => {
      const lines = p.split('\n').map((l) => l.trim());
      return lines.every((l) => /^[-–•]\s/.test(l))
        ? `<ul class="t-list">${lines.map((l) => `<li>${esc(l.replace(/^[-–•]\s+/, ''))}</li>`).join('')}</ul>`
        : `<p>${esc(p)}</p>`;
    }).join('');
  const shown = (o) => o && (o.visible || DRAFT);
  const draftQ = DRAFT ? '&draft=1' : '';

  const cache = {};
  function getData(name) {
    if (!cache[name]) {
      cache[name] = fetch(`${ROOT}data/${name}.json`, { cache: 'no-cache' })
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    return cache[name];
  }

  // 연도: 단일 연도는 2025, 여러 해는 2019–2022. start_year/end_year가 없으면 year 하나.
  const yStart = (p) => Number(p.start_year || p.year);
  const yEnd = (p) => Number(p.end_year || p.year);
  const yearsText = (p) => (yStart(p) === yEnd(p) ? String(yEnd(p)) : `${yStart(p)}–${yEnd(p)}`);
  const inYear = (p, y) => y >= yStart(p) && y <= yEnd(p);   // 진행한 모든 해에서 검색된다
  const areasText = (p) => (p.areas || []).map((k) => AREA_LABEL[k]).join(' · ');

  /* ---------- 작업 목록 (첫 화면) ---------- */
  async function initWorks() {
    const list = document.getElementById('works');
    const filter = document.getElementById('filter');
    if (!list) return;
    const [{ projects: all }, { series: allSeries }] = await Promise.all([getData('projects'), getData('series')]);
    // 목록에는 36개 전부 보인다. 공개 전 작업은 흐리게, 링크 없이.
    // 기본 정렬: 종료 연도 내림차순, 같으면 자료 파일 순서
    const projects = all.map((p, i) => [p, i]).sort((a, b) => yEnd(b[0]) - yEnd(a[0]) || a[1] - b[1]).map((x) => x[0]);
    const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
    const series = allSeries.map((s) => ({ ...s, items: s.projects.map((id) => byId[id]).filter(Boolean) }))
      .filter((s) => s.items.length);
    const years = [...new Set(projects.flatMap((p) => {
      const ys = []; for (let y = yStart(p); y <= yEnd(p); y++) ys.push(y); return ys;
    }))].sort((a, b) => b - a);

    const params = new URLSearchParams(location.search);
    const state = {
      view: params.get('view') === 'series' && series.length ? 'series' : 'all',
      area: AREAS.includes(params.get('area')) ? params.get('area') : '',
      year: years.includes(Number(params.get('year'))) ? Number(params.get('year')) : '',
    };

    // 거르기 칸은 실제로 고를 것이 있을 때만 보인다
    const areasInUse = AREAS.filter((k) => projects.some((p) => (p.areas || []).includes(k)));
    const btn = (group, value, label, on) =>
      `<button type="button" data-group="${group}" data-value="${value}" aria-pressed="${on}">${esc(label)}</button>`;

    function drawFilter() {
      const rows = [];
      if (series.length) {
        rows.push(`<div class="f-row" role="group" aria-label="View">${
          btn('view', 'all', t('allProj'), state.view === 'all')}${btn('view', 'series', t('series'), state.view === 'series')}</div>`);
      }
      if (state.view === 'all' && projects.length > 1) {
        if (areasInUse.length > 1) rows.push(`<div class="f-row" role="group" aria-label="${t('area')}">${
          btn('area', '', t('all'), !state.area)}${areasInUse.map((k) => btn('area', k, AREA_LABEL[k], state.area === k)).join('')}</div>`);
        if (years.length > 1) rows.push(`<div class="f-row" role="group" aria-label="${t('year')}">${
          btn('year', '', t('all'), !state.year)}${years.map((y) => btn('year', y, y, state.year === y)).join('')}</div>`);
      }
      filter.innerHTML = rows.join('');
      filter.hidden = !rows.length;
    }

    const row = (p) => {
      const inner = `
        <span class="row-year">${esc(yearsText(p))}</span>
        <span class="row-title">${esc(pick(p, 'title'))}</span>
        <span class="row-meta">${esc(areasText(p))}</span>`;
      if (p.visible) return `<li><a class="row" href="project.html?id=${encodeURIComponent(p.id)}${draftQ}">${inner}</a></li>`;
      // 공개 전: 흐리게. ?draft=1 일 때만 눌러서 미리 볼 수 있다.
      return DRAFT
        ? `<li class="pending"><a class="row" href="project.html?id=${encodeURIComponent(p.id)}${draftQ}">${inner}</a></li>`
        : `<li class="pending"><div class="row" aria-label="${esc(pick(p, 'title'))} (${t('soon')})">${inner}</div></li>`;
    };

    function draw() {
      drawFilter();
      if (state.view === 'series') {
        list.innerHTML = series.map((s) => `
          <li class="series">
            <h3 class="series-title">${esc(pick(s, 'title'))}</h3>
            <p class="series-sum">${esc(pick(s, 'summary'))}</p>
            <ul class="list">${s.items.map(row).join('')}</ul>
          </li>`).join('');
        list.classList.add('series-list');
        return;
      }
      list.classList.remove('series-list');
      const rows = projects.filter((p) =>
        (!state.area || (p.areas || []).includes(state.area)) && (!state.year || inYear(p, state.year)));
      list.innerHTML = rows.length ? rows.map(row).join('') : `<li class="empty">${t('empty')}</li>`;
    }

    filter.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const g = b.dataset.group;
      state[g] = g === 'year' && b.dataset.value ? Number(b.dataset.value) : b.dataset.value;
      const url = new URL(location.href);
      for (const k of ['view', 'area', 'year']) {
        const v = state[k];
        (v && !(k === 'view' && v === 'all')) ? url.searchParams.set(k, v) : url.searchParams.delete(k);
      }
      history.replaceState(null, '', url);
      syncLang();
      draw();
    });
    draw();
  }

  /* ---------- 홈: 공개된 모든 작업 (작업 목록과 같은 순서: 끝난 해 최근순, 같으면 자료 순서) ---------- */
  async function initHome() {
    const box = document.getElementById('featured');
    if (!box) return;
    const d = await getData('projects');
    const items = d.projects.map((p, i) => [p, i]).filter(([p]) => p.visible && p.cover)
      .sort((a, b) => yEnd(b[0]) - yEnd(a[0]) || a[1] - b[1]).map((x) => x[0]);
    box.innerHTML = items.map((p) => `
      <li><a class="feature" href="project.html?id=${encodeURIComponent(p.id)}">
        <span class="feature-img"><img src="${ROOT}${esc(p.cover.src)}" alt="${esc(pick(p.cover, 'alt'))}" loading="lazy"></span>
        <span class="feature-title">${esc(pick(p, 'title'))}</span>
        <span class="feature-meta">${esc(yearsText(p))}</span>
      </a></li>`).join('');
  }

  /* ---------- 작업 한 개 ---------- */
  function figure(im, extraClass = '', style = '') {
    if (!im) return '';
    const alt = esc(pick(im, 'alt'));
    const src = `${ROOT}${esc(im.src)}`;
    const size = im.w && im.h ? ` width="${im.w}" height="${im.h}"` : '';
    const pic = im.zoom
      ? `<button type="button" class="zoom" aria-label="${alt} ${t('zoom')}"><img src="${src}" alt="${alt}"${size} loading="lazy"></button>`
      : `<img src="${src}" alt="${alt}"${size} loading="lazy">`;
    const cap = pick(im, 'caption');
    return `<figure class="${extraClass}"${style ? ` style="${style}"` : ''}>${pic}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
  }

  /* ---------- 영상: 드라이브·유튜브 공통 ----------
     자료에는 원본 주소(url)만 적는다. 드라이브 주소를 유튜브 주소로 바꾸면 그대로 유튜브로 재생된다.
     처음에는 미리보기 그림과 재생 버튼만 그리고(가벼움), 누르면 그 자리에 플레이어를 넣는다. */
  function videoSource(url) {
    const u = String(url || '');
    let m = u.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    if (m) {
      return { kind: 'youtube', id: m[1],
        embed: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&playsinline=1`,
        thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, open: `https://www.youtube.com/watch?v=${m[1]}` };
    }
    m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([\w-]{20,})/);
    if (m) {
      return { kind: 'drive', id: m[1],
        embed: `https://drive.google.com/file/d/${m[1]}/preview`,
        thumb: `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1280`, open: `https://drive.google.com/file/d/${m[1]}/view` };
    }
    return { kind: 'link', embed: u, thumb: '', open: u };
  }
  function clip(v, label) {
    const src = videoSource(v.url || v.embed);
    const poster = v.poster ? `${ROOT}${v.poster}` : src.thumb;
    // 유튜브 미리보기(hqdefault)는 4:3에 위아래 검은 띠가 들어 있어 칸 비율로 쓰면 안 된다 → 16:9 고정(ratio로 바꿀 수 있음)
    const r0 = v.ratio || (src.kind === 'youtube' ? '16:9' : '');
    const ratio = r0 ? ` style="aspect-ratio:${esc(String(r0).replace(':', ' / '))}"` : '';
    return `<div class="clip" data-embed="${esc(src.embed)}" data-kind="${src.kind}"${ratio}${r0 ? ' data-fixed="1"' : ''}>
      ${poster ? `<img src="${esc(poster)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}
      <button type="button" class="clip-play" aria-label="${esc(label || '')} ${t('play')}"><span aria-hidden="true">▶</span></button>
      <a class="clip-open" href="${esc(src.open)}" target="_blank" rel="noopener">${src.kind === 'youtube' ? 'YouTube' : src.kind === 'drive' ? 'Drive' : ''} ↗</a>
    </div>`;
  }
  // 사이트에 올린 영상(controls)은 한 번에 하나만 재생
  document.addEventListener('play', (e) => {
    if (e.target.tagName !== 'VIDEO' || !e.target.controls) return;
    document.querySelectorAll('video[controls]').forEach((v) => { if (v !== e.target) v.pause(); });
  }, true);

  function initClips(root) {
    root.querySelectorAll('.clip').forEach((c) => {
      const img = c.querySelector('img');
      if (img) {
        // 미리보기 그림의 비율로 칸을 맞춘다(세로 영상은 세로로). 그림이 없으면 16:9.
        const fit = () => {
          if (c.dataset.fixed || !img.naturalWidth) return;
          const r = img.naturalWidth / img.naturalHeight;
          c.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
          c.style.setProperty('--r', r.toFixed(4));
          c.classList.toggle('tall', r < 1);
        };
        img.complete ? fit() : img.addEventListener('load', fit);
        img.addEventListener('error', () => img.remove());
      }
      c.querySelector('.clip-play').addEventListener('click', () => {
        // 다른 영상이 재생 중이면 멈춘다(그림으로 되돌림) — 한 번에 하나씩
        root.querySelectorAll('.clip.on').forEach((o) => { if (o !== c) reset(o); });
        c.dataset.html = c.dataset.html || c.innerHTML;
        c.classList.add('on');
        c.innerHTML = `<iframe src="${c.dataset.embed}" title="video" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      });
    });
    function reset(o) { o.classList.remove('on'); o.innerHTML = o.dataset.html; initClips(o.parentElement); }
  }

  function block(b) {
    if (b.hidden) return '';   // 공개 승인 전 블록
    const L = esc(b.layout || '');
    switch (b.type) {
      case 'heading':
        // level 4: 묶음 안의 작은 제목(P015 팀 이름). 영상·작품 사진과 한 단위로 보이게 위 여백을 넓힘
        return b.level === 4 ? `<h4 class="b-heading b-sub">${esc(pick(b, 'text'))}</h4>`
                             : `<h3 class="b-heading">${esc(pick(b, 'text'))}</h3>`;
      case 'text':
        // link: 본문 끝에 다른 프로젝트로 가는 내부 링크(P008 → P004)
        return `<div class="b-text">${paras(pick(b, 'text'))}${b.link
          ? `<p class="b-link"><a href="${ROOT}project.html?id=${encodeURIComponent(b.link.id)}${draftQ}">→ ${esc(pick(b.link, 'label'))}</a></p>` : ''}</div>`;
      case 'image':
        return `<div class="b-image" data-layout="${L || 'Standard'}">${figure(b.image)}</div>`;
      case 'textimage':
        return `<div class="b-textimage" data-layout="${L}"><div class="b-text">${paras(pick(b, 'text'))}</div>${figure(b.image)}</div>`;
      case 'group': {
        const title = pick(b, 'title');
        const cap = pick(b, 'caption');
        const items = b.items || [];
        const eq = /^Equal (\d)$/.exec(b.layout || '');
        // Equal N 이고 이미지 크기를 알면: 한 줄에 N장, 줄마다 높이를 맞추고 원래 비율을 지킨다(잘라내지 않음)
        // fixed: 줄 맞춤 대신 같은 폭 N열 그리드(마지막 줄도 같은 폭, 원본 비율) — P015 05·17
        const rows = !b.fixed && eq && items.length && items.every((im) => im.w && im.h);
        const body = rows
          ? `<div class="jgrid" data-n="${eq[1]}"${b.rows ? ` data-rows="${b.rows.join(',')}"` : ''}>${items.map((im) =>
              figure(im, '', `--r:${(im.w / im.h).toFixed(4)}`)).join('')}</div>`
          : `<div class="grid" data-layout="${L}" data-count="${items.length}">${items.map((im) => figure(im)).join('')}</div>`;
        // size: 'Small' 이면 묶음 전체 폭을 줄인다(2장이면 한 장이 Small(35%) 정도)
        return `<div class="b-group"${b.size ? ` data-size="${esc(b.size)}"` : ''}>${title ? `<h3 class="b-heading">${esc(title)}</h3>` : ''}
          ${body}
          ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
      }
      case 'mediagroup': {
        // 영상(url, 누르면 재생)과 이미지를 한 줄에 같은 폭으로 섞어 놓는 묶음(P016 기초 워크숍).
        const cap = pick(b, 'caption');
        const items = b.items || [];
        return `<div class="b-group b-clips b-media"${b.crop ? ` data-crop="${esc(b.crop)}"` : ''}>
          <div class="grid" data-layout="${L || 'Equal 3'}" data-count="${items.length}">${items.map((it) =>
            // 칸 폭을 각 미디어의 비율만큼 나눠 한 줄 높이를 맞춘다(영상 16:9, 이미지는 원본 w/h). 크롭 묶음은 제외.
            it.url ? `<figure style="--ar:${it.ratio ? String(it.ratio).split(':').reduce((a, b) => a / b) : 16 / 9}">${clip(it, pick(it, 'caption') || cap)}</figure>`
                   : figure(it, '', it.w && it.h ? `--ar:${(it.w / it.h).toFixed(4)}` : '')).join('')}</div>
          ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
      }
      case 'video': {
        // 누르면 재생. 자동재생 없음. 로컬 mp4(src) 또는 드라이브·유튜브 주소(url)
        const cap = pick(b, 'caption');
        if (b.src) {
          return `<div class="b-video" data-layout="${L || 'Full Width'}">
            <div class="frame"><video src="${ROOT}${esc(b.src)}" ${b.poster ? `poster="${ROOT}${esc(b.poster)}"` : ''} controls playsinline preload="none"></video></div>
            ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
        }
        return `<div class="b-video" data-layout="${L || 'Full Width'}">${clip(b, cap)}
          ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
      }
      case 'videogroup': {
        const cap = pick(b, 'caption');
        const items = b.items || [];
        // 주소(url)가 있는 영상: 누르면 재생, 소리 그대로. 한 영상씩 따로 재생된다.
        if (items.some((v) => v.url)) {
          return `<div class="b-group b-clips">
            <div class="grid" data-layout="${L || 'Equal 2'}" data-count="${items.length}">${items.map((v) => {
              const c = pick(v, 'caption');
              return `<figure>${clip(v, c || cap)}${c ? `<figcaption>${esc(c)}</figcaption>` : ''}</figure>`;
            }).join('')}</div>
            ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
        }
        // 사이트에 올린 영상 중 play: 'click' 인 묶음: 누르면 재생, 소리 있음, 자동재생 없음.
        if (b.play === 'click') {
          return `<div class="b-group b-clips">
            <div class="grid" data-layout="${L || 'Equal 3'}" data-count="${items.length}">${items.map((v) => {
              const c = pick(v, 'caption');
              return `<figure><div class="frame"${v.w ? ` style="aspect-ratio:${v.w}/${v.h}"` : ''}><video src="${ROOT}${esc(v.src)}" ${v.poster ? `poster="${ROOT}${esc(v.poster)}"` : ''} controls playsinline preload="none" aria-label="${esc(pick(v, 'alt') || c || cap)}"></video></div>${c ? `<figcaption>${esc(c)}</figcaption>` : ''}</figure>`;
            }).join('')}</div>
            ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
        }
        // 사이트에 올린 짧은 영상(모션 포스터): 소리 없이 자동·반복 재생, 재생/정지 버튼.
        // 움직임 줄이기 설정이면 자동재생하지 않는다(initMotion 참고).
        return `<div class="b-group b-videogroup"${b.size ? ` data-size="${esc(b.size)}"` : ''}>
          <div class="grid" data-layout="${L || 'Equal 2'}" data-count="${items.length}">${items.map((v) => `
            <figure class="motion">
              <video src="${ROOT}${esc(v.src)}" ${v.poster ? `poster="${ROOT}${esc(v.poster)}"` : ''} muted loop playsinline preload="metadata" aria-label="${esc(pick(v, 'alt'))}"></video>
              <button type="button" class="motion-toggle" aria-pressed="false">${t('pause')}</button>
            </figure>`).join('')}</div>
          ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
      }
      case 'stats': {
        const cap = pick(b, 'caption');
        return `<div class="b-stats"><dl>${(b.items || []).map((s) =>
          `<div><dd>${esc(s.value)}</dd><dt>${esc(pick(s, 'label'))}</dt></div>`).join('')}</dl>
          ${cap ? `<p class="b-cap">${esc(cap)}</p>` : ''}</div>`;
      }
      default:
        return '';
    }
  }

  /* Equal N 묶음을 줄로 나눈다. 모바일에서는 한 줄에 최대 2장.
     마지막 줄이 모자라면 빈 칸을 채워서 다른 줄과 같은 크기로 둔다(늘리지 않음). */
  const narrow = window.matchMedia('(max-width: 720px)');
  function layoutRows(root) {
    root.querySelectorAll('.jgrid').forEach((g) => {
      const figs = [...g.querySelectorAll(':scope > figure, :scope > .jrow > figure')];
      const n = Math.min(Number(g.dataset.n) || 2, narrow.matches ? 2 : 9);
      const avg = figs.reduce((a, f) => a + Number(f.style.getPropertyValue('--r')), 0) / figs.length;
      g.replaceChildren();
      // rows: 줄마다 장수를 직접 정하면 빈 칸 없이 줄마다 꽉 채운다(P017 03: 4+3). 모바일은 기본 방식.
      const plan = g.dataset.rows && !narrow.matches ? g.dataset.rows.split(',').map(Number) : null;
      for (let i = 0, r = 0; i < figs.length; r++) {
        const step = plan ? (plan[r] || n) : n;
        const row = document.createElement('div');
        row.className = 'jrow';
        const part = figs.slice(i, i + step); i += step;
        part.forEach((f) => row.append(f));
        if (!plan) for (let k = part.length; k < n; k++) {
          const fill = document.createElement('span');
          fill.className = 'jfill'; fill.style.setProperty('--r', avg.toFixed(4));
          row.append(fill);
        }
        g.append(row);
      }
    });
  }

  function initMotion(root) {
    const vids = [...root.querySelectorAll('.motion video')];
    if (!vids.length) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const setBtn = (v) => {
      const b = v.parentElement.querySelector('.motion-toggle');
      const playing = !v.paused;
      b.textContent = playing ? t('pause') : t('play');
      b.setAttribute('aria-pressed', String(!playing));
    };
    vids.forEach((v) => {
      v.dataset.user = '';                       // 사용자가 직접 멈췄는지
      v.addEventListener('play', () => setBtn(v));
      v.addEventListener('pause', () => setBtn(v));
      v.parentElement.querySelector('.motion-toggle').addEventListener('click', () => {
        if (v.paused) { v.dataset.user = ''; v.play().catch(() => {}); }
        else { v.dataset.user = 'paused'; v.pause(); }
      });
      setBtn(v);
    });
    if (reduce) return;                          // 움직임 줄이기: 눌러야 재생
    // 화면에 보일 때만 재생해서 배터리와 데이터를 아낀다
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { if (!v.dataset.user) v.play().catch(() => {}); }
      else if (!v.paused) v.pause();
    }), { threshold: 0.25 });
    vids.forEach((v) => io.observe(v));
  }

  /* 대표 이미지 또는 대표 영상. 영상은 소리 없이 자동 재생으로 시작한다
     (브라우저가 소리 있는 자동재생을 막기 때문). '소리 켜기'를 누르면 소리가 난다. */
  function coverHtml(c) {
    if (!c) return '';
    if (c.embed) {   // 누르면 재생되는 영상(드라이브·유튜브 플레이어). 자동재생 없음
      return `<div class="p-cover p-cover-embed"><div class="frame"><iframe src="${esc(c.embed)}" title="${esc(pick(c, 'alt'))}" allow="fullscreen; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
        ${c.url ? `<p class="b-cap"><span>${esc(pick(c, 'caption'))}</span> <a href="${esc(c.url)}" target="_blank" rel="noopener">${t('videoAlt')} ↗</a></p>` : ''}</div>`;
    }
    if (!c.video) return `<div class="p-cover"><img src="${ROOT}${esc(c.src)}" alt="${esc(pick(c, 'alt'))}"></div>`;
    return `<div class="p-cover p-cover-video">
      <video src="${ROOT}${esc(c.video)}" ${c.poster ? `poster="${ROOT}${esc(c.poster)}"` : ''} muted loop playsinline preload="auto" aria-label="${esc(pick(c, 'alt'))}"></video>
      <div class="cover-ctrl">
        ${c.muted ? '' : `<button type="button" data-act="sound" aria-pressed="false">${t('soundOn')}</button>`}
        <button type="button" data-act="play">${t('pause')}</button>
        ${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${t('fullVideo')} ↗</a>` : ''}
      </div></div>`;
  }

  function initCover(root) {
    const box = root.querySelector('.p-cover-video');
    if (!box) return;
    const v = box.querySelector('video');
    const bSound = box.querySelector('[data-act="sound"]') || document.createElement('button');
    const bPlay = box.querySelector('[data-act="play"]');
    const sync = () => {
      bPlay.textContent = v.paused ? t('play') : t('pause');
      bSound.textContent = v.muted ? t('soundOn') : t('soundOff');
      bSound.setAttribute('aria-pressed', String(!v.muted));
    };
    ['play', 'pause', 'volumechange'].forEach((e) => v.addEventListener(e, sync));
    bPlay.addEventListener('click', () => (v.paused ? v.play().catch(() => {}) : v.pause()));
    bSound.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted && v.paused) v.play().catch(() => {}); });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {});
    sync();
  }

  async function initProject() {
    const box = document.getElementById('project');
    if (!box) return;
    const id = new URLSearchParams(location.search).get('id');
    const [{ projects }, { assets }] = await Promise.all([getData('projects'), getData('knowledge')]);
    const p = projects.find((x) => x.id === id);
    if (!shown(p)) { box.innerHTML = `<p class="note">${t('notFound')}</p><p class="p-back"><a href="works.html">← ${t('back')}</a></p>`; return; }

    const title = pick(p, 'title');
    document.title = `${title} · ${EN ? 'Third Possibility' : '제3의 가능성'}`;
    // 연도는 YYYY 또는 YYYY–YYYY. 기간 원문(Period)이 더 자세하면 괄호로 덧붙인다.
    const per = pick(p, 'period');
    const yt = yearsText(p);
    const when = per && per.replace(/\s/g, '') !== yt ? `${yt} (${per})` : yt;
    const metaLine = [when, areasText(p)].filter(Boolean).map(esc).join('&ensp;/&ensp;');
    const partners = pick(p, 'partners');

    const sections = (p.sections || []).map((s, i) => `
      <section class="story" id="${esc(s.key)}">
        <p class="label">${String(i + 1).padStart(2, '0')} / ${t(s.key) || esc(s.key)}</p>
        <h2>${esc(pick(s, 'heading'))}</h2>
        ${(s.blocks || []).map(block).join('')}
      </section>`).join('');

    // 아직 블록 원고가 없는 작업은 요약만 보인다
    const summary = pick(p, 'summary');
    const summaryHtml = summary
      ? `<div class="p-summary">${paras(summary)}</div>`
      : (EN && t('noText') ? `<p class="note p-summary">${t('noText')}</p>` : '');

    const ka = (p.knowledge || []).map((k) => assets.find((a) => a.id === k)).filter(shown);
    const kaHtml = ka.length ? `<section class="tail" id="knowledge"><p class="label">${t('knowledge')}</p>
      <ul class="rows">${ka.map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">
        <small>${esc([a.type, a.year, a.pages ? `${a.pages} ${t('pages')}` : ''].filter(Boolean).join(' · '))}${a.visible ? '' : ' · draft'}</small>
        <span>${esc(pick(a, 'title'))}</span><i aria-hidden="true">↗</i></a></li>`).join('')}</ul></section>` : '';

    const links = p.links || [];
    const linkHtml = links.length ? `<section class="tail"><p class="label">${t('links')}</p>
      <ul class="rows">${links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">
        ${pick(l, 'source') ? `<small>${esc(pick(l, 'source'))}</small>` : ''}
        <span>${esc(pick(l, 'label'))}</span><i aria-hidden="true">↗</i></a></li>`).join('')}</ul></section>` : '';

    const credits = p.credits || [];
    const creditHtml = (credits.length || partners) ? `<section class="tail"><p class="label">${t('credits')}</p>
      <dl class="credits">${credits.map((c) => `<div><dt>${esc(pick(c, 'role'))}</dt><dd>${esc(pick(c, 'names'))}</dd></div>`).join('')}
      ${partners ? `<div><dt>${t('partners')}</dt><dd>${esc(partners)}</dd></div>` : ''}</dl></section>` : '';

    const rel = (p.related || []).map((r) => projects.find((x) => x.id === r)).filter(shown);
    const relHtml = rel.length ? `<section class="tail"><p class="label">${t('related')}</p>
      <ul class="rows">${rel.map((r) => `<li><a href="project.html?id=${encodeURIComponent(r.id)}${draftQ}">
        <small>${esc(yearsText(r))}</small><span>${esc(pick(r, 'title'))}</span><i aria-hidden="true">→</i></a></li>`).join('')}</ul></section>` : '';

    const nav = (p.sections || []).length ? `<nav class="p-nav" aria-label="Sections">${(p.sections || []).map((s, i) =>
      `<a href="#${esc(s.key)}">${String(i + 1).padStart(2, '0')} ${t(s.key)}</a>`).join('')}${ka.length ? `<a href="#knowledge">${t('knowledge')}</a>` : ''}</nav>` : '';

    box.innerHTML = `
      ${p.visible ? '' : `<p class="draft-note">${t('draft')}</p>`}
      <header class="p-head">
        <h1 class="p-title">${esc(title)}</h1>
        ${pick(p, 'subtitle') ? `<p class="p-sub">${esc(pick(p, 'subtitle'))}</p>` : ''}
        <p class="p-meta">${metaLine}${partners ? `<br>${t('with')} ${esc(partners)}` : ''}</p>
      </header>
      ${coverHtml(p.cover)}
      ${summaryHtml}
      ${(p.intro || []).length ? `<div class="p-intro">${p.intro.map(block).join('')}</div>` : ''}
      ${nav}
      ${sections}
      ${kaHtml}${linkHtml}${creditHtml}${relHtml}
      <p class="p-back"><a href="works.html${DRAFT ? '?draft=1' : ''}">← ${t('back')}</a></p>
      <dialog class="lightbox" aria-label="${t('zoom')}"><button type="button" class="lb-close">${t('close')} ×</button><img alt=""></dialog>`;

    const dlg = box.querySelector('.lightbox');
    const dimg = dlg.querySelector('img');
    box.querySelectorAll('.zoom').forEach((b) => b.addEventListener('click', () => {
      const i = b.querySelector('img'); dimg.src = i.src; dimg.alt = i.alt; dlg.showModal();
    }));
    dlg.querySelector('.lb-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    initMotion(box);
    initCover(box);
    initClips(box);
    layoutRows(box);
    narrow.addEventListener('change', () => layoutRows(box));
  }

  /* 국문 ↔ 영문: 같은 페이지의 다른 언어로 건너간다 (주소 뒤의 ?id= 등은 유지) */
  const sw = document.querySelector('[data-lang-switch]');
  const swBase = sw ? sw.getAttribute('href').split('?')[0] : '';
  function syncLang() { if (sw) sw.href = swBase + location.search; }
  syncLang();

  const run = { home: initHome, works: initWorks, project: initProject }[body.dataset.page];
  if (run) run().catch((err) => {
    console.error(err);
    const m = document.querySelector('main');
    if (m) m.insertAdjacentHTML('beforeend', '<p class="wrap note">자료를 불러오지 못했다. / Could not load data.</p>');
  });
})();
