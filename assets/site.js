/* 제3의 가능성 · possibility.snu.ac.kr
   국문 페이지는 맨 위 폴더에, 영문 페이지는 en/ 폴더에 있다.
   두 쪽 모두 이 파일 하나가 data/ 의 자료를 읽어 화면을 그린다. */

(function () {
  const body = document.body;
  const LANG = document.documentElement.lang === 'en' ? 'en' : 'ko';
  const ROOT = body.dataset.root || '';          // 국문 '' / 영문 '../'
  const EN = LANG === 'en';

  const T = {
    all:      { ko: '전체', en: 'All' },
    works:    { ko: '작업', en: 'Works' },
    links:    { ko: '관련 자료', en: 'Related material' },
    steps:    { ko: '단계', en: 'Steps' },
    back:     { ko: '작업 목록', en: 'All works' },
    noText:   { ko: '', en: 'English description in preparation.' },
    notFound: { ko: '작업을 찾을 수 없다.', en: 'Work not found.' },
    empty:    { ko: '해당하는 작업이 없다.', en: 'No works in this theme yet.' },
  };
  const t = (k) => T[k][LANG];
  const THEMES = ['social', 'circular', 'education'];
  const THEME_LABEL = { social: 'Social', circular: 'Circular', education: 'Education' };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 영문 칸이 비어 있으면 국문을 쓴다
  const pick = (o, key) => (EN && o[key + '_en']) ? o[key + '_en'] : (o[key] || '');
  const paras = (s) => String(s || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`).join('');

  const cache = {};
  function getData(name) {
    if (!cache[name]) {
      cache[name] = fetch(`${ROOT}data/${name}.json`, { cache: 'no-cache' })
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    return cache[name];
  }

  function meta(p) {
    return [
      p.year,
      (p.themes || []).map((k) => THEME_LABEL[k]).join(', '),
      pick(p, 'format'),
      pick(p, 'partners'),
    ].filter(Boolean).map(esc).join(' · ');
  }

  /* 국문 ↔ 영문: 같은 페이지의 다른 언어로 건너간다 (주소 뒤의 ?id= 등은 유지) */
  function langSwitch() {
    const a = document.querySelector('[data-lang-switch]');
    if (!a) return;
    a.href = a.getAttribute('href') + location.search;
  }

  /* ---------- 작업 목록 (첫 화면) ---------- */
  async function initWorks() {
    const list = document.getElementById('works');
    const filter = document.getElementById('filter');
    if (!list) return;
    const { projects } = await getData('projects');

    const params = new URLSearchParams(location.search);
    let current = THEMES.includes(params.get('theme')) ? params.get('theme') : '';

    filter.innerHTML = ['', ...THEMES].map((k) =>
      `<button type="button" data-theme="${k}" aria-pressed="${k === current}">${k ? THEME_LABEL[k] : t('all')}</button>`
    ).join('');

    function render() {
      const rows = projects.filter((p) => !current || (p.themes || []).includes(current));
      list.innerHTML = rows.length ? rows.map((p) => `
        <li><a class="row" href="project.html?id=${encodeURIComponent(p.id)}">
          <span class="row-year">${esc(p.year)}</span>
          <span class="row-title">${esc(pick(p, 'title'))}</span>
          <span class="row-meta">${esc((p.themes || []).map((k) => THEME_LABEL[k]).join(', '))}</span>
        </a></li>`).join('') : `<li class="empty">${t('empty')}</li>`;
      filter.querySelectorAll('button').forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.theme === current)));
    }

    filter.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      current = b.dataset.theme;
      const url = new URL(location.href);
      current ? url.searchParams.set('theme', current) : url.searchParams.delete('theme');
      history.replaceState(null, '', url);
      langSwitch.reset && langSwitch.reset();
      render();
    });
    render();
  }

  /* ---------- 작업 한 개 ---------- */
  async function initProject() {
    const box = document.getElementById('project');
    if (!box) return;
    const id = new URLSearchParams(location.search).get('id');
    const { projects } = await getData('projects');
    const p = projects.find((x) => x.id === id);
    if (!p) { box.innerHTML = `<p class="note">${t('notFound')}</p>`; return; }

    const title = pick(p, 'title');
    document.title = `${title} · ${EN ? 'Third Possibility' : '제3의 가능성'}`;

    const text = EN ? (p.text_en || '') : (p.text || '');
    const steps = (EN && p.steps_en && p.steps_en.length) ? p.steps_en : (p.steps || []);
    const images = (p.images || []).map((im) => `
      <figure>
        <img src="${ROOT}${esc(im.src)}" alt="${esc(EN && im.alt_en ? im.alt_en : im.alt)}" loading="lazy">
        ${(im.caption || im.caption_en) ? `<figcaption>${esc(EN && im.caption_en ? im.caption_en : im.caption)}</figcaption>` : ''}
      </figure>`).join('');
    const links = (p.links || []).map((l) =>
      `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(EN && l.label_en ? l.label_en : l.label)}</a></li>`).join('');

    box.innerHTML = `
      <h1 class="p-title">${esc(title)}</h1>
      <p class="p-meta">${meta(p)}</p>
      <div class="p-text">${text ? paras(text) : (t('noText') ? `<p class="note">${t('noText')}</p>` : '')}</div>
      ${steps.length ? `<section class="p-steps"><h2>${t('steps')}</h2><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>` : ''}
      ${images ? `<div class="p-images">${images}</div>` : ''}
      ${links ? `<section class="p-links"><h2>${t('links')}</h2><ul>${links}</ul></section>` : ''}
      <p class="p-back"><a href="./">← ${t('back')}</a></p>`;
  }

  /* ---------- 소식 ---------- */
  async function initNews() {
    const list = document.getElementById('news');
    if (!list) return;
    const { items } = await getData('news');
    const rows = [...items].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    list.innerHTML = rows.map((n) => {
      const inner = `
        <span class="row-year">${esc(String(n.date).replace(/-/g, '.'))}</span>
        <span class="row-title">${esc(pick(n, 'title'))}</span>
        <span class="row-meta">${esc(pick(n, 'place'))}</span>`;
      return `<li>${n.link
        ? `<a class="row" href="${esc(n.link)}" target="_blank" rel="noopener">${inner}</a>`
        : `<div class="row">${inner}</div>`}</li>`;
    }).join('');
  }

  langSwitch();
  const run = { home: initWorks, project: initProject, news: initNews }[body.dataset.page];
  if (run) run().catch((err) => {
    console.error(err);
    const m = document.querySelector('main');
    if (m) m.insertAdjacentHTML('beforeend', '<p class="wrap note">자료를 불러오지 못했다. / Could not load data.</p>');
  });

  // 필터를 바꾼 뒤에도 언어 전환 링크가 새 주소를 따라가게 한다
  const sw = document.querySelector('[data-lang-switch]');
  if (sw) {
    const base = sw.getAttribute('href').split('?')[0];
    langSwitch.reset = () => { sw.href = base + location.search; };
    langSwitch.reset();
  }
})();
