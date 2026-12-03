"""Generate the KO (root) and EN (en/) pages of possibility.snu.ac.kr.
Usage: python3 -I build.py <repo dir>
"""
import sys, os

# 브라우저가 예전 site.js/style.css를 계속 쓰지 않도록, 두 파일 내용으로 만든 버전 표시를 주소 뒤에 붙인다.
import hashlib as _h, pathlib as _p
_A = _p.Path(__file__).resolve().parent.parent / 'assets'
ASSET_V = _h.md5((_A / 'site.js').read_bytes() + (_A / 'style.css').read_bytes()).hexdigest()[:8]

REPO = sys.argv[1]

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;600&amp;family=Space+Grotesk:wght@400;600&amp;display=swap">')
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
        "%3Crect width='32' height='32' rx='6' fill='%23161616'/%3E"
        "%3Ctext x='5' y='24' font-family='Arial' font-weight='700' font-size='20' fill='%23F2F2EF'%3E3%3C/text%3E"
        "%3Ctext x='17' y='14' font-family='Arial' font-weight='700' font-size='9' fill='%23F2F2EF'%3Erd%3C/text%3E%3C/svg%3E")

L = {
  'ko': dict(root='', other='en/', name='제3의 가능성', works='작업', about='소개',
             switch='EN', switch_label='English', skip='본문으로 건너뛰기', menu='주 메뉴',
             desc='디자인을 통해 아직 없는 가능성을 탐험하고 만들어가는 서울대학교 미술대학 디자인학부의 디자인 연구실.',
             foot_l='제3의 가능성 · 서울대학교 미술대학 디자인학부',
             intro='가능성의 지형을 바꾸려는 디자인을 실천하고 연구한다.',
             statement='제3의 가능성은 주어진 선택지 사이에서 하나를 고르거나 중간을 찾는 일이 아니다. 어렵거나 불가능하다고 여겨지는 것<sup>한계</sup>, 익숙해서 다르게 생각하지 않았던 것<sup>당연함</sup>, 아직 알거나 경험하지 못한 것<sup>미지</sup>. 그 안과 너머를 탐험하며, 이전에는 고려되지 않았던 가능성을 발견하고 만들어가는 일이다.',
             featured='대표 프로젝트', all_works='모든 작업 보기',
             filter='작업 거르기'),
  'en': dict(root='../', other='../', name='Third Possibility', works='Projects', about='About',
             switch='KO', switch_label='한국어', skip='Skip to content', menu='Main menu',
             desc='A design lab at the Department of Design, Seoul National University, exploring and creating possibilities that do not yet exist.',
             foot_l='Third Possibility · Department of Design, College of Fine Arts, Seoul National University',
             intro='We practise and study design that seeks to reshape the landscape of possibilities.',
             statement='A third possibility is neither a choice between given options nor a middle ground between them. What seems difficult or impossible<sup>limits</sup>, what is so familiar that we never think of it otherwise<sup>givens</sup>, what we have not yet known or experienced<sup>the unknown</sup>: we explore within and beyond these, discovering and creating possibilities that had not been considered before.',
             featured='Selected projects', all_works='All projects',
             filter='Filter projects'),
}

def page(lang, file, page_id, title, main):
    c = L[lang]
    nav = []
    # 메뉴: 작업 · 소개. Knowledge는 공개할 자료가 생기면 여기에 더한다. 소식은 2026-11-30에 뺐다(data/news.json은 남겨 둠).
    # 홈(index)은 문장 + 대표 프로젝트, 작업 목록은 works.html (2026-12-03)
    for key, href in (('works', 'works.html'), ('about', 'about.html')):
        cur = ' aria-current="page"' if (page_id == key or (key == 'works' and page_id == 'project')) else ''
        nav.append(f'<a href="{href}"{cur}>{c[key]}</a>')
    other_file = '' if file == 'index.html' else file
    nav.append(f'<a class="lang" href="{c["other"]}{other_file}" hreflang="{"en" if lang=="ko" else "ko"}" '
               f'lang="{"en" if lang=="ko" else "ko"}" aria-label="{c["switch_label"]}" data-lang-switch>{c["switch"]}</a>')
    full_title = c['name'] if not title else f'{title} · {c["name"]}'
    return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full_title}</title>
<meta name="description" content="{c['desc']}">
<!-- 공개 전 검토 기간에는 검색엔진에 노출하지 않는다. 공개할 때 아래 줄을 지운다. -->
<meta name="robots" content="noindex, nofollow">
<link rel="alternate" hreflang="{"en" if lang=="ko" else "ko"}" href="{c['other']}{other_file}">
<link rel="icon" href="{ICON}">
{FONTS}
<link rel="stylesheet" href="{c['root']}assets/style.css?v={ASSET_V}">
<script src="{c['root']}assets/site.js?v={ASSET_V}" defer></script>
</head>
<body data-page="{page_id}" data-root="{c['root']}">
<a class="skip" href="#main">{c['skip']}</a>
<header class="site-header">
  <div class="wrap">
    <a class="wordmark" href="./">{c['name']}</a>
    <nav class="site-nav" aria-label="{c['menu']}">
      {chr(10).join('      ' + n for n in nav).strip()}
    </nav>
  </div>
</header>
<main id="main">
{main}
</main>
<footer class="site-footer">
  <div class="wrap">
    <span>{c['foot_l']}</span>
    <span>possibility.snu.ac.kr</span>
  </div>
</footer>
</body>
</html>
'''

def home(lang):
    c = L[lang]
    return f'''<section class="statement-home wrap"><p>{c['statement']}</p></section>
<section class="wrap featured" aria-labelledby="featured-h">
  <h2 id="featured-h" class="skip">{c['featured']}</h2>
  <ul class="feature-grid" id="featured"></ul>
  <p class="more"><a href="works.html">{c['all_works']} →</a></p>
</section>'''

def works(lang):
    c = L[lang]
    return f'''<section class="intro wrap"><p>{c['intro']}</p></section>
<section class="wrap" aria-labelledby="works-h">
  <h2 id="works-h" class="skip">{c['works']}</h2>
  <div class="filter" id="filter" role="group" aria-label="{c['filter']}"></div>
  <ul class="list" id="works"></ul>
</section>'''

def project(lang):
    return '<article class="project wrap" id="project"></article>'


ABOUT_KO = '''<article class="page about wrap">
  <h1>우리는 디자인을 통해 아직 없는 가능성을 탐험하고 만들어간다.</h1>

  <section>
    <p>제3의 가능성은 서울대학교 미술대학 디자인학부의 디자인 연구실이다. 사회와 순환을 함께 다뤄 온 DISCO(Design in Social &amp; Circular Objectives), 소셜디자인클럽 선샤인의 활동, 그리고 다양한 실험적 디자인교육에서 출발한다. 이러한 실천에서 발견한 공통의 질문을 가능성디자인이라는 연구 관점으로 발전시켜 가고 있다.</p>
  </section>

  <section>
    <h2>디자인 철학 <span class="sub" lang="en">Philosophy</span></h2>
    <p class="lead">디자인은 미지의 세계를 만들어가는 탐험이다.</p>
    <p>제3의 가능성은 주어진 선택지 사이에서 하나를 고르거나 중간을 찾는 일이 아니다. 어렵거나 불가능하다고 여겨지는 것<sup>한계</sup>, 익숙해서 다르게 생각하지 않았던 것<sup>당연함</sup>, 아직 알거나 경험하지 못한 것<sup>미지</sup>. 그 안과 너머를 탐험하며, 이전에는 고려되지 않았던 가능성을 발견하고 만들어가는 일이다.</p>
  </section>

  <section>
    <h2>연구 주제 <span class="sub" lang="en">Research</span></h2>
    <p class="lead">가능성디자인은 가능성의 지형을 바꾸려는 디자인이다.</p>
    <p>가능성의 지형이란 주체와 그가 놓인 환경 사이에서 형성되는 가능성의 경계, 영역, 구조와 관계의 총체이다. 우리는 디자인 과정에서 이 지형이 어떻게 생겨나고 달라지는지 연구한다.</p>
    <dl class="items">
      <dt>가능성 <span lang="en">Possibility</span></dt>
      <dd>디자인 과정에서 가능성은 어떻게 생겨나고 달라지는가.</dd>
      <dt>탐험 <span lang="en">Exploration</span></dt>
      <dd>아직 알지 못하는 영역에서 디자인은 어떻게 새로운 가능성을 발견하고 만들어가는가.</dd>
      <dt>탐험력 <span lang="en">Explorativity</span></dt>
      <dd>답을 모르는 상황에서 불확실함을 견디며 스스로 방향을 찾고 성과에 이르는 힘은 어떻게 길러지는가. 디자이너에서 시작해 누구나의 삶으로.</dd>
    </dl>
  </section>

  <section>
    <h2>연구 방식 <span class="sub" lang="en">How We Work</span></h2>
    <dl class="items">
      <dt>만들면서 생각한다.</dt>
      <dd>생각을 구체적인 형태와 경험, 관계와 시스템으로 만들어보고, 그 과정에서 이전에는 알지 못했던 것을 발견한다. 만들어진 것은 탐험의 성과인 동시에 새로운 탐험의 대상이 된다.</dd>
      <dt>주제는 넓게, 시도는 깊게.</dt>
      <dd>연구 주제는 열어두되, 개별 연구는 충분한 시간을 두고 탐구한다. 서로 다른 대상과 맥락에서 이루어진 실험을 비교하고 해석하며, 가능성이 생겨나고 달라지는 조건을 살펴본다.</dd>
      <dt>발견을 지식으로 남긴다.</dt>
      <dd>무엇이 가능해졌는지뿐 아니라 그것이 어떻게 가능해졌는지 연구한다. 성공과 실패, 예상하지 못했던 발견을 기록하며, 서로 다른 연구의 성과를 연결하여 가능성에 관한 지식을 함께 쌓고 나눈다.</dd>
      <dt>이 방식도 정답은 아니다.</dt>
      <dd>되풀이해 온 방식이 또 하나의 당연함이 되지 않도록, 새로운 연구 앞에서는 가장 알맞은 접근이 무엇인지 처음부터 다시 묻는다.</dd>
    </dl>
  </section>

  <section>
    <h2>실천 영역 <span class="sub" lang="en">Areas of Practice</span></h2>
    <p class="lead">배제 없이, 지구 안에서 가능성을 넓힌다.</p>
    <p>다음은 우리가 주로 탐험하고 있는 실천 영역이다.</p>
    <dl class="items">
      <dt><span lang="en">Social Design</span> — 소셜디자인</dt>
      <dd>함께 살아가는 세계의 가능성을 넓히는 사회적 실천과 참여.</dd>
      <dt><span lang="en">Circular Design</span> — 순환디자인</dt>
      <dd>지구의 한계 안에서 새로운 소재와 순환적인 삶을 탐구하는 실험.</dd>
      <dt><span lang="en">Design Education</span> — 디자인교육</dt>
      <dd>미지의 세계를 탐험하는 경험을 통해 스스로 가능성을 만들어갈 수 있는 힘을 기르는 일.</dd>
    </dl>
  </section>

  <p class="statement">하나의 가능성을 탐험하는 일이 또 다른 가능성의 출발점이 된다.</p>

  <section>
    <h2>지도교수 <span class="sub" lang="en">Director</span></h2>
    <p class="lead">이장섭</p>
    <p class="note">서울대학교 미술대학 디자인학부 부교수</p>
    <p>아직 답이 정해지지 않은 디자인 영역에 주목하며, 실천을 통해 디자인의 경계를 탐험해 왔다. 서울과 바르셀로나에서 디자인과 공공장소를 공부했고, 브랜드 에이전시를 운영하며 농업과 지역을 위한 브랜드를 만들었다. 현재는 학생들과 함께 새로운 가능성을 만들어가는 실천과 교육, 연구를 이어가고 있다.</p>
  </section>
</article>'''

ABOUT_EN = '''<article class="page about wrap">
  <h1>Through design, we explore and create possibilities that do not yet exist.</h1>

  <section>
    <p>Third Possibility is a design lab in the Department of Design, College of Fine Arts, Seoul National University. It grows out of DISCO (Design in Social &amp; Circular Objectives), which brought the social and the circular together; the work of the social design club Sunshine; and a range of experimental design classes. From the questions these practices share, we are developing a research perspective we call possibility design.</p>
  </section>

  <section>
    <h2>Philosophy</h2>
    <p class="lead">Design is an exploration that shapes the unknown.</p>
    <p>A third possibility is neither a choice between given options nor a middle ground between them. What seems difficult or impossible<sup>limits</sup>, what is so familiar that we never think of it otherwise<sup>givens</sup>, what we have not yet known or experienced<sup>the unknown</sup>: we explore within and beyond these, discovering and creating possibilities that had not been considered before.</p>
  </section>

  <section>
    <h2>Research</h2>
    <p class="lead">Possibility design is design that seeks to reshape the landscape of possibilities.</p>
    <p>By the landscape of possibilities we mean the boundaries, territories, structures and relations of possibility that take shape between a person and the environment they are in. We study how this landscape emerges and changes in the design process.</p>
    <dl class="items">
      <dt>Possibility</dt>
      <dd>How do possibilities emerge and change in the design process?</dd>
      <dt>Exploration</dt>
      <dd>In territories we do not yet know, how does design discover and create new possibilities?</dd>
      <dt>Explorativity</dt>
      <dd>When the answer is unknown, how is the capacity cultivated to endure uncertainty, find one&rsquo;s own way and reach an outcome? Starting with designers, and reaching into everyone&rsquo;s lives.</dd>
    </dl>
  </section>

  <section>
    <h2>How We Work</h2>
    <dl class="items">
      <dt>Think through making.</dt>
      <dd>We turn ideas into concrete forms and experiences, relationships and systems, and in doing so discover what we could not have known before. What we make is both an outcome of exploration and the subject of the next one.</dd>
      <dt>Broad in topic, deep in practice.</dt>
      <dd>We keep our topics open, but give each study the time it needs. By comparing and interpreting experiments across different subjects and contexts, we look at the conditions under which possibilities emerge and change.</dd>
      <dt>Turn discoveries into knowledge.</dt>
      <dd>We study not only what became possible but how it became possible. We record successes, failures and unexpected findings, and by connecting the results of different studies we build and share knowledge about possibility.</dd>
      <dt>This approach is not the answer either.</dt>
      <dd>So that our habits do not become another taken-for-granted, we ask anew, at the start of each study, which approach fits it best.</dd>
    </dl>
  </section>

  <section>
    <h2>Areas of Practice</h2>
    <p class="lead">Expanding possibilities, excluding no one, within the limits of the planet.</p>
    <p>These are the areas in which we mainly explore.</p>
    <dl class="items">
      <dt>Social Design</dt>
      <dd>Social practice and participation that expand the possibilities of a world we share.</dd>
      <dt>Circular Design</dt>
      <dd>Experiments with new materials and circular ways of living within the limits of the planet.</dd>
      <dt>Design Education</dt>
      <dd>Building, through the experience of exploring the unknown, the capacity to create possibilities for oneself.</dd>
    </dl>
  </section>

  <p class="statement">Exploring one possibility becomes the starting point for another.</p>

  <section>
    <h2>Director</h2>
    <p class="lead">Jangsub Lee</p>
    <p class="note">Associate Professor, Department of Design, College of Fine Arts, Seoul National University</p>
    <p>Drawn to areas of design where the answers are not yet settled, he has explored the boundaries of design through practice. He studied design and public space in Seoul and Barcelona, and ran a brand agency, creating brands for agriculture and local communities. He now continues his practice, teaching and research together with his students, making new possibilities.</p>
  </section>
</article>'''


PAGES = [
  ('index.html', 'home', None, home),
  ('works.html', 'works', 'works', works),
  ('project.html', 'project', None, project),
  ('about.html', 'about', 'about', None),
]

for lang in ('ko', 'en'):
    out = REPO if lang == 'ko' else os.path.join(REPO, 'en')
    os.makedirs(out, exist_ok=True)
    for file, pid, tkey, fn in PAGES:
        main = (ABOUT_KO if lang == 'ko' else ABOUT_EN) if pid == 'about' else fn(lang)
        title = L[lang][tkey] if tkey else None
        with open(os.path.join(out, file), 'w', encoding='utf-8') as f:
            f.write(page(lang, file, pid, title, main))
print('ok')
