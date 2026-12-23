// 홈 시안 A·B 공용(12-23). 자료는 사이트와 같은 data/*.json을 읽는다.
(async () => {
  const kind = document.body.dataset.draft;
  const [{ projects }, { series }] = await Promise.all(['projects', 'series'].map((n) => fetch(`../data/${n}.json`, { cache: 'no-cache' }).then((r) => r.json())));
  const all = projects;
  const byId = Object.fromEntries(all.map((p) => [p.id, p]));
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const yS = (p) => Number(p.start_year || p.year), yE = (p) => Number(p.end_year || p.year);
  const yrs = (p) => (yS(p) === yE(p) ? `${yE(p)}` : `${yS(p)}–${yE(p)}`);
  const open = (p) => p.visible && p.cover;
  const url = (p) => `../project.html?id=${encodeURIComponent(p.id)}`;
  const AREAS = [['social', 'Social', '소셜디자인'], ['circular', 'Circular', '순환디자인'], ['education', 'Education', '디자인교육']];
  const cnt = (a) => all.filter((p) => (p.areas || []).includes(a)).length;
  const nOpen = all.filter(open).length;
  const areaList = AREAS.map(([k, en, ko], i) => `<li><span class="sub-n">2.1.${i + 1}</span><a href="../works.html?area=${k}">${en}</a><span class="m">${ko} · ${cnt(k)}</span></li>`).join('');

  if (kind === 'a') {
    const seriesList = series.map((s, i) => `<li><span class="sub-n">2.2.${i + 1}</span><a href="../works.html?view=series">${esc(s.title)}</a><span class="m">${s.projects.length}개 작업 · ${Math.min(...s.projects.map((id) => byId[id]).filter(Boolean).map(yS))}–${Math.max(...s.projects.map((id) => byId[id]).filter(Boolean).map(yE))}</span></li>`).join('');
    document.getElementById('toc').innerHTML = `
      <li><span class="n">1</span><span class="h"><a href="../about.html">연구실</a></span><ul>
        ${['소개', '디자인 철학', '연구 주제', '연구 방식', '실천 영역', '지도교수'].map((t, i) => `<li><span class="sub-n">1.${i + 1}</span><a href="../about.html">${t}</a></li>`).join('')}</ul></li>
      <li><span class="n">2</span><span class="h"><a href="../works.html">작업</a></span><ul>
        <li><span class="sub-n">2.1</span>영역</li>${areaList}
        <li><span class="sub-n">2.2</span>연구 줄기</li>${seriesList}
        <li><span class="sub-n">2.3</span><a href="../works.html">전체 작업</a><span class="m">${all.length}개 · 공개 ${nOpen}</span></li></ul></li>
      <li class="off"><span class="n">3</span><span class="h">지식</span><ul><li><span class="sub-n">3.1</span>방법론과 레시피<span class="m">준비 중</span></li></ul></li>`;
  }

  if (kind === 'b') {
    const node = (p) => open(p)
      ? `<span class="node"><a href="${url(p)}" data-peek="../${esc(p.cover.poster || p.cover.src)}">${yrs(p)}</a><small>${esc(p.subtitle && p.title.includes('Design Future Food') ? p.subtitle : p.title)}</small></span>`
      : `<span class="node off"><span class="t">${yrs(p)}</span><small>${esc(p.title)}</small></span>`;
    const lines = series.map((s) => {
      const ps = s.projects.map((id) => byId[id]).filter(Boolean);
      return `<li class="line"><span class="s-title"><a href="../works.html?view=series">${esc(s.title)}</a></span>
        <span class="track">${ps.map(node).join('<span class="dash" aria-hidden="true"></span>')}</span>
        <p class="s-sum">${esc(s.summary || '')}</p></li>`;
    }).join('');
    document.getElementById('toc').innerHTML = `
      <li><span class="n">1</span><span class="h"><a href="../about.html">연구</a></span>
        <dl class="rq"><dt>가능성 Possibility</dt><dd>디자인 과정에서 가능성은 어떻게 생겨나고 달라지는가.</dd>
        <dt>탐험 Exploration</dt><dd>아직 알지 못하는 영역에서 디자인은 어떻게 새로운 가능성을 발견하고 만들어가는가.</dd>
        <dt>탐험력 Explorativity</dt><dd>답을 모르는 상황에서 불확실함을 견디며 스스로 방향을 찾고 성과에 이르는 힘은 어떻게 길러지는가.</dd></dl></li>
      <li><span class="n">2</span><span class="h">연구 줄기</span><ul class="lines">${lines}</ul></li>
      <li><span class="n">3</span><span class="h"><a href="../works.html">작업</a></span><ul>
        ${AREAS.map(([k, en, ko]) => `<li><a href="../works.html?area=${k}">${en}</a><span class="m">${ko} · ${cnt(k)}</span></li>`).join('')}
        <li><a href="../works.html">전체 작업</a><span class="m">${all.length}개 · 공개 ${nOpen}</span></li></ul></li>
      <li class="off"><span class="n">4</span><span class="h">지식</span><ul><li>방법론과 레시피<span class="m">준비 중</span></li></ul></li>`;
    // 연도에 마우스를 올리면 작은 대표 이미지
    const peek = document.createElement('img'); peek.className = 'peek'; peek.alt = ''; document.body.append(peek);
    document.querySelectorAll('[data-peek]').forEach((a) => {
      a.addEventListener('mouseenter', () => { peek.src = a.dataset.peek; peek.style.display = 'block'; });
      a.addEventListener('mousemove', (e) => { peek.style.left = Math.min(e.clientX + 18, innerWidth - 280) + 'px'; peek.style.top = Math.min(e.clientY + 18, innerHeight - 220) + 'px'; });
      a.addEventListener('mouseleave', () => { peek.style.display = 'none'; });
    });
  }
  if (kind === 'b2') {
    const img = (p) => p && p.cover && (p.cover.src || p.cover.poster) ? `../${esc(p.cover.src || p.cover.poster)}` : '';
    const strands = series.map((s, si) => {
      const ps = s.projects.map((id) => byId[id]).filter(Boolean);
      const openPs = ps.filter(open);
      const lead = openPs[openPs.length - 1];           // 대표 이미지: 가장 최근에 공개된 작업
      const range = `${Math.min(...ps.map(yS))}–${Math.max(...ps.map(yE))} · ${ps.length}개 작업`;
      const film = ps.map((p) => open(p)
        ? `<a class="f on${p === lead ? ' cur' : ''}" href="${url(p)}" data-img="${img(p)}" data-s="${si}"><span class="th"><img src="${img(p)}" alt="" loading="lazy"></span><span class="y">${yrs(p)}</span><span class="t">${esc(p.title)}</span></a>`
        : `<span class="f off"><span class="th"></span><span class="y">${yrs(p)}</span><span class="t">${esc(p.title)}</span></span>`).join('<span class="link" aria-hidden="true"></span>');
      return `<li class="strand">
        <a class="lead" href="${lead ? url(lead) : '../works.html?view=series'}" id="lead-${si}">${lead ? `<img src="${img(lead)}" alt="${esc(lead.title)}">` : ''}</a>
        <div><p class="s-title">${esc(s.title)}</p><p class="s-meta">${range}</p><p class="s-sum">${esc(s.summary || '')}</p>
        <div class="film">${film}</div></div></li>`;
    }).join('');
    document.getElementById('toc').innerHTML = `
      <li><span class="n">1</span><span class="h"><a href="../about.html">연구</a></span>
        <dl class="rq"><dt>가능성 Possibility</dt><dd>디자인 과정에서 가능성은 어떻게 생겨나고 달라지는가.</dd>
        <dt>탐험 Exploration</dt><dd>아직 알지 못하는 영역에서 디자인은 어떻게 새로운 가능성을 발견하고 만들어가는가.</dd>
        <dt>탐험력 Explorativity</dt><dd>답을 모르는 상황에서 불확실함을 견디며 스스로 방향을 찾고 성과에 이르는 힘은 어떻게 길러지는가.</dd></dl></li>
      <li class="wide"><span class="n">2</span><span class="h">연구 줄기</span><ol class="strands">${strands}</ol></li>
      <li><span class="n">3</span><span class="h"><a href="../works.html">작업</a></span><ul>
        ${AREAS.map(([k, en, ko]) => `<li><a href="../works.html?area=${k}">${en}</a><span class="m">${ko} · ${cnt(k)}</span></li>`).join('')}
        <li><a href="../works.html">전체 작업</a><span class="m">${all.length}개 · 공개 ${nOpen}</span></li></ul></li>
      <li class="off"><span class="n">4</span><span class="h">지식</span><ul><li>방법론과 레시피<span class="m">준비 중</span></li></ul></li>`;
    // 작은 이미지에 마우스를 올리면 그 줄기의 대표 이미지가 바뀐다
    document.querySelectorAll('.film .f.on').forEach((a) => a.addEventListener('mouseenter', () => {
      const lead = document.getElementById(`lead-${a.dataset.s}`);
      lead.href = a.href; lead.querySelector('img').src = a.dataset.img;
      a.parentNode.querySelectorAll('.f').forEach((f) => f.classList.toggle('cur', f === a));
    }));
  }
})();
