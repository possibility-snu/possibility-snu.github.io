/* 제3의 가능성 · possibility.snu.ac.kr
   data/ 폴더의 JSON을 읽어 각 페이지를 그린다. 빌드 과정 없이 그대로 동작한다. */
(() => {
  'use strict';

  const THEMES = {
    circular: {
      ko: '순환', en: 'Circular',
      desc: '소재와 자원, 음식이 버려지지 않고 다시 쓰이는 방식을 실험한다.',
      desc_en: 'Experiments in how materials, resources and food can be used again instead of thrown away.'
    },
    social: {
      ko: '사회', en: 'Social',
      desc: '지역과 시민이 변화에 직접 참여할 수 있는 방식을 실험한다.',
      desc_en: 'Experiments in how communities and citizens can take part in change themselves.'
    },
    education: {
      ko: '교육', en: 'Education',
      desc: '몸과 감각, 협업으로 디자인을 배우는 방식을 실험한다.',
      desc_en: 'Experiments in learning design through the body, the senses and collaboration.'
    }
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  // 국문·영문 한 쌍. 영문이 비어 있으면 국문만 보인다.
  const bi = (ko, en, cls = '', tag = 'p') =>
    `<div class="bi ${cls}"><${tag} lang="ko">${esc(ko)}</${tag}>` +
    (en ? `<${tag} lang="en">${esc(en)}</${tag}>` : '') + `</div>`;

  const biSpan = (ko, en, cls = '') =>
    `<span class="bi ${cls}"><span lang="ko">${esc(ko)}</span>` +
    (en ? `<span lang="en">${esc(en)}</span>` : '') + `</span>`;

  const label = (ko, en) => `<span lang="ko">${esc(ko)}</span><span lang="en">${esc(en)}</span>`;
  const projectUrl = (id) => `project.html?id=${encodeURIComponent(id)}`;

  const cache = {};
  async function getData(name) {
    if (!cache[name]) {
      cache[name] = fetch(`data/${name}.json`, { cache: 'no-cache' }).then((r) => {
        if (!r.ok) throw new Error(`data/${name}.json ${r.status}`);
        return r.json();
      });
    }
    return cache[name];
  }

  const sortProjects = (list) =>
    list.map((p, i) => ({ ...p, order: i }))
      .sort((a, b) => b.year - a.year || a.order - b.order);

  const loadError = '<p class="status">자료를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.</p>';

  /* ---------- 첫 장면 ---------- */
  async function initHome() {
    const hero = document.querySelector('.hero');
    const text = hero.querySelector('.hero-text');
    const ko = hero.querySelector('#hero-ko');
    const en = hero.querySelector('#hero-en');
    const lko = hero.querySelector('#hero-label-ko');
    const len = hero.querySelector('#hero-label-en');
    const btn = hero.querySelector('#hero-turn');
    const link = hero.querySelector('#hero-link');

    let projects;
    try { ({ projects } = await getData('projects')); }
    catch (e) { ko.textContent = '자료를 불러오지 못했습니다.'; return; }

    const pool = projects.filter((p) => p.doubt && p.possibility);
    if (!pool.length) return;
    let cur = null;
    const pick = () => {
      let p;
      do { p = pool[Math.floor(Math.random() * pool.length)]; } while (pool.length > 1 && p === cur);
      return p;
    };

    const paint = () => {
      const possible = hero.dataset.state === 'possible';
      const k = possible ? cur.possibility : cur.doubt;
      const e = possible ? cur.possibility_en : cur.doubt_en;
      ko.textContent = k;
      en.textContent = e || '';
      en.hidden = !e;
      text.classList.toggle('is-long', k.length > 60);
      lko.textContent = possible ? '제3의 가능성' : '당연함';
      len.textContent = possible ? 'Third possibility' : 'Taken for granted';
      btn.innerHTML = possible ? label('다른 당연함', 'Another') : label('너머 보기', 'See beyond');
      link.hidden = !possible;
      if (possible) {
        link.href = projectUrl(cur.id);
        link.innerHTML = `<span lang="ko">작업 보기: ${esc(cur.name)}, ${cur.year}</span>` +
          (cur.name_en ? `<span lang="en">${esc(cur.name_en)}</span>` : '');
      }
    };

    const swap = (fn) => {
      if (reduceMotion) { fn(); return; }
      text.classList.add('is-fading');
      setTimeout(() => { fn(); text.classList.remove('is-fading'); }, 220);
    };

    btn.addEventListener('click', () => {
      if (hero.dataset.state === 'doubt') {
        hero.dataset.state = 'possible';
      } else {
        cur = pick();
        hero.dataset.state = 'doubt';
      }
      swap(paint);
    });

    cur = pick();
    paint();

    document.querySelectorAll('[data-theme-count]').forEach((el) => {
      const t = el.dataset.themeCount;
      const n = projects.filter((p) => p.themes.includes(t)).length;
      el.textContent = `${n}개의 작업 보기`;
    });
  }

  /* ---------- 가능성 목록 ---------- */
  async function initList() {
    const listEl = document.getElementById('plist');
    const countEl = document.getElementById('count');
    const themeEl = document.getElementById('theme-filter');
    const kwEl = document.getElementById('kw-filter');
    const kwBox = document.getElementById('kw');

    let projects;
    try { ({ projects } = await getData('projects')); }
    catch (e) { listEl.outerHTML = loadError; return; }
    projects = sortProjects(projects);

    const params = new URLSearchParams(location.search);
    let theme = params.get('theme') || 'all';
    if (theme !== 'all' && !THEMES[theme]) theme = 'all';
    const keywords = [...new Set(projects.flatMap((p) => p.keywords))].sort();
    let kw = params.get('kw') || '';
    if (kw && !keywords.includes(kw)) kw = '';
    if (kw) kwBox.open = true;

    const themeKeys = ['all', ...Object.keys(THEMES)];
    themeEl.innerHTML = themeKeys.map((t) => {
      const l = t === 'all' ? label('전체', 'All') : label(THEMES[t].ko, THEMES[t].en);
      return `<button type="button" class="chip" data-theme="${t}" aria-pressed="false">${l}</button>`;
    }).join('');
    kwEl.innerHTML = keywords.map((k) =>
      `<button type="button" class="chip chip--kw" data-kw="${esc(k)}" aria-pressed="false">${esc(k)}</button>`
    ).join('');

    const row = (p) => `
      <li><a class="prow" href="${projectUrl(p.id)}">
        <span class="p-year">${p.year}</span>
        <span class="p-main">
          ${biSpan(p.name, p.name_en, 'p-name')}
          ${p.question ? biSpan(p.question, p.question_en, 'p-q') : ''}
        </span>
        <span class="p-side">
          ${p.themes.map((t) => `<span>${esc(THEMES[t].ko)} <span lang="en">${esc(THEMES[t].en)}</span></span>`).join('')}
          ${p.possibility ? '' : '<span class="p-status">정리 중</span>'}
        </span>
      </a></li>`;

    const apply = () => {
      const shown = projects.filter((p) =>
        (theme === 'all' || p.themes.includes(theme)) && (!kw || p.keywords.includes(kw)));
      themeEl.querySelectorAll('[data-theme]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.theme === theme)));
      kwEl.querySelectorAll('[data-kw]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.kw === kw)));
      countEl.textContent = shown.length ? `${shown.length}개의 작업` : '조건에 맞는 작업이 없습니다. 테마나 키워드를 바꿔 보세요.';
      listEl.innerHTML = shown.map(row).join('');

      const q = new URLSearchParams();
      if (theme !== 'all') q.set('theme', theme);
      if (kw) q.set('kw', kw);
      history.replaceState(null, '', q.toString() ? `?${q}` : location.pathname);
    };

    themeEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-theme]');
      if (!b) return;
      theme = b.dataset.theme;
      apply();
    });
    kwEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kw]');
      if (!b) return;
      kw = kw === b.dataset.kw ? '' : b.dataset.kw;
      apply();
    });

    apply();
  }

  /* ---------- 프로젝트 ---------- */
  async function initProject() {
    const main = document.getElementById('project');
    const id = new URLSearchParams(location.search).get('id');

    let projects, stages;
    try {
      [{ projects }, { stages }] = await Promise.all([getData('projects'), getData('methods')]);
    } catch (e) { main.innerHTML = loadError; return; }

    const sorted = sortProjects(projects);
    const i = sorted.findIndex((p) => p.id === id);
    if (i < 0) {
      main.innerHTML = `<div class="page-head"><h1>작업을 찾을 수 없습니다</h1>
        <p class="lead"><a href="possibilities.html">가능성 목록</a>에서 다시 찾아 주세요.</p></div>`;
      return;
    }
    const p = sorted[i];
    document.title = `${p.name} | 제3의 가능성`;

    const found = stages.flatMap((s) => s.methods.map((m) => ({ ...m, stage: s })))
      .filter((m) => m.projects.includes(p.id));
    const prev = sorted[i - 1];
    const next = sorted[i + 1];

    const tags = [
      ...p.themes.map((t) => `<li><a class="chip" href="possibilities.html?theme=${t}">${label(THEMES[t].ko, THEMES[t].en)}</a></li>`),
      ...p.keywords.map((k) => `<li><a class="chip chip--kw" href="possibilities.html?kw=${encodeURIComponent(k)}">${esc(k)}</a></li>`)
    ].join('');

    const images = (p.images || []).map((img) =>
      `<figure class="figure"><img src="${esc(img.src)}" alt="${esc(img.alt || '')}" loading="lazy">` +
      (img.caption ? `<figcaption>${esc(img.caption)}</figcaption>` : '') + `</figure>`
    ).join('');

    const pair = p.doubt && p.possibility ? `
      <div class="pair">
        <div class="pair-doubt">
          <h2 class="block-title">${label('당연함', 'Taken for granted')}</h2>
          ${bi(p.doubt, p.doubt_en)}
        </div>
        <div class="pair-possible">
          <h2 class="block-title">${label('제3의 가능성', 'Third possibility')}</h2>
          ${bi(p.possibility, p.possibility_en)}
        </div>
      </div>` :
      `<p class="status">이 작업의 당연함과 제3의 가능성은 정리 중입니다.</p>`;

    const methods = found.length ? `
      <section class="block">
        <h2 class="block-title">${label('이 작업에서 발견한 방법', 'Methods found in this work')}</h2>
        <ul class="mlist">${found.map((m) => `<li>${bi(m.ko, m.en)}</li>`).join('')}</ul>
        <a class="more" href="methods.html">모든 방법 보기</a>
      </section>` : '';

    const pn = (q, cls, ko, en) => q ? `<a class="${cls}" href="${projectUrl(q.id)}">
        <small>${ko} <span lang="en">${en}</span></small><strong>${esc(q.name)}</strong></a>` : '';

    main.innerHTML = `
      <div class="wrap">
        <a class="back" href="possibilities.html">${label('가능성 목록', 'All possibilities')}</a>
        <header class="p-head">
          <p class="meta"><span>${p.year}</span><span>${esc(p.course)}</span><span>${esc(p.category)}</span></p>
          <h1><span lang="ko">${esc(p.name)}</span>${p.name_en ? `<span lang="en">${esc(p.name_en)}</span>` : ''}</h1>
          <ul class="tags">${tags}</ul>
        </header>
        ${images}
        ${p.question ? `<section class="block">
          <h2 class="block-title">${label('질문', 'Question')}</h2>
          ${bi(p.question, p.question_en, 'question')}
        </section>` : ''}
        <section class="block">${pair}</section>
        ${methods}
        <nav class="pn" aria-label="다른 작업">
          ${pn(prev, 'prev', '더 최근 작업', 'Newer')}
          ${pn(next, 'next', '이전 작업', 'Older')}
        </nav>
      </div>`;
  }

  /* ---------- 방법 ---------- */
  async function initMethods() {
    const box = document.getElementById('methods');
    let projects, stages;
    try {
      [{ projects }, { stages }] = await Promise.all([getData('projects'), getData('methods')]);
    } catch (e) { box.innerHTML = loadError; return; }
    const byId = Object.fromEntries(projects.map((p) => [p.id, p]));

    box.innerHTML = stages.map((s) => `
      <section class="row">
        <h2 class="row-title"><span lang="ko">${esc(s.ko)}</span><span lang="en">${esc(s.en)}</span></h2>
        <ul class="mlist">
          ${s.methods.map((m) => {
            const refs = m.projects.map((id) => byId[id]).filter(Boolean);
            const refHtml = refs.length
              ? refs.map((p) => `<a href="${projectUrl(p.id)}">${esc(p.name)}</a>`).join('')
              : `<span class="note">${esc(m.note_ko || '')}</span>`;
            return `<li>${bi(m.ko, m.en)}<p class="mrefs">${refHtml}</p></li>`;
          }).join('')}
        </ul>
      </section>`).join('');
  }

  const pages = { home: initHome, list: initList, project: initProject, methods: initMethods };
  const run = pages[document.body.dataset.page];
  if (run) run();
})();
