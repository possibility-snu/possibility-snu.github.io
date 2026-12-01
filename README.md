# 제3의 가능성 · Third Possibility

서울대학교 미술대학 디자인학부 연구실 웹사이트. 주소: possibility.snu.ac.kr (연결 전에는 possibility-snu.github.io)

## 구조

국문은 맨 위 폴더, 영문은 `en/` 폴더. 머리말의 KO / EN 링크로 같은 페이지의 다른 언어로 건너간다.

| 파일 | 내용 |
| --- | --- |
| `index.html` · `en/index.html` | 첫 화면. 소개 문장과 작업 목록(Area · Year로 거르기, Series 보기) |
| `project.html?id=…` | 작업 한 개: 제목·부제·기간·Area·협력, 대표 이미지, 요약, Starting Point / Exploration / Outcomes, Knowledge Assets, Related Links, Credits, Related Projects |
| `about.html` | 소개 |
| `data/projects.json` | 작업 자료. 국문과 영문을 한 묶음에 함께 적는다 |
| `data/knowledge.json` | 지식자산(보고서 등). 작업의 `knowledge` 칸에 id로 연결 |
| `data/series.json` | 시리즈(큐레이션). 공개된 작업이 있을 때만 보인다 |
| `data/news.json` | 소식 자료. 2026-11-30부터 메뉴에서 뺐고 자료만 남겨 둠 |
| `images/p001/` … | 웹용 이미지(원본은 드라이브 Media 폴더) |
| `assets/style.css` | 디자인. 맨 위의 색과 서체 값만 바꾸면 전체에 반영된다 |
| `assets/site.js` | 자료를 읽어 화면을 그리는 코드 |

**공개 범위**: `visible`이 `true`인 작업·지식자산만 보인다. 주소에 `?draft=1`(작업 페이지는 `&draft=1`)을 붙이면 비공개 항목도 미리 볼 수 있다.

빌드 과정이 없다. 파일을 고치고 올리면 바로 반영된다.

### 페이지 틀 고치기 (`tools/build.py`)

여덟 개 HTML(국문 4, 영문 4)의 머리말·꼬리말·소개 글·첫 화면 문장은 `tools/build.py`가 만든다. 이 부분을 고칠 때는 HTML을 직접 고치지 말고 `tools/build.py`를 고친 뒤 저장소 폴더에서 `python3 tools/build.py .`을 실행한다. 작업과 소식 자료(`data/*.json`)는 스크립트 없이 바로 고치면 된다.

## 작업 하나의 모양

기준 문서: 드라이브 Website Implementation Guide 01, Portfolio & Archive 시트. 예시는 `bottle-campus-2023`(P001).

- 기본 칸: `id`(주소용), `pid`(시트 번호), `visible`, `year`, `period`, `title`, `subtitle`, `areas`(`social` · `circular` · `education`), `partners`, `cover`, `summary`, `credits`, `knowledge`, `links`, `related`. 모든 글 칸은 `_en`을 붙여 영문을 함께 적는다. 비어 있으면 국문이 보인다.
- `sections`: `starting` · `exploration` · `outcomes` 순서. 각각 `heading`과 `blocks`.
- 블록(`type`): `text` · `heading` · `image` · `group` · `textimage` · `video` · `stats`.
  - `image` 레이아웃: `Full Width`(100%) · `Large`(80%) · `Standard`(60%) · `Small`(35%)
  - `group` 레이아웃: `Full Width Stack` · `Equal 2` · `Equal 3` · `Equal 4` · `Asymmetric`(왼쪽 큰 이미지 + 오른쪽 나머지). 이미지 순서 = 보이는 순서.
  - `textimage`: 글과 그림 나란히. `layout`이 `Small`이면 그림을 35%로.
  - 이미지에 `"zoom": true`를 넣으면 눌러서 크게 볼 수 있다(보고서 그래픽).
- `sections`가 없는 작업은 요약(`summary`)만 보인다.


> `assets/site.js`나 `assets/style.css`를 고친 뒤에는 `python3 tools/build.py .`을 다시 실행한다. 페이지가 새 버전 표시(`?v=…`)를 달고 있어야 방문자 브라우저가 예전 파일을 쓰지 않는다.

## 새 작업 넣는 순서 (엑셀 + 드라이브)

1. 엑셀 Portfolio & Archive에 Index 행과 프로젝트 탭(`P00X 이름`)을 채우고, 드라이브 Media에 `P00X_…` 폴더를 만든다.
2. 원본을 내려받아 웹용으로 만든다: `python3 tools/web_media.py 원본폴더 P00X --motion (자동재생할 영상 파일 이름)`
3. 엑셀을 자료로 옮긴다: `python3 tools/import_sheet.py 엑셀.xlsx P00X 주소용-id --names 드라이브이름표.json --write`
   - 드라이브 이름표는 `{"파일ID": "P004_05_Brand_01.jpg", …}` 형식. 미디어 링크를 사이트 파일 이름으로 바꾸는 데 쓴다.
   - `(… 확인 필요)` 같은 메모와 이름을 모르는 파일은 경고로 알려 준다. Note 열은 `note` 칸에 남고 화면에는 보이지 않는다.
   - 이미 번역해 둔 영문은 같은 자리끼리 이어 받는다. 새 블록의 영문은 직접 채운다.
4. `?draft=1`로 확인하고, 공개할 때 `visible`을 `true`로.

블록 종류: Heading · Text · Image · Image Group · Text + Image · Video(누르면 재생, 드라이브 플레이어) · Video Group(소리 없이 자동·반복 재생, 사이트에 올린 mp4).

## 공개 전 확인

- 지금은 모든 페이지에 `noindex`가 들어 있어 검색엔진에 노출되지 않는다. 공개할 때 `tools/build.py`에서 `<meta name="robots">` 줄을 지우고 다시 실행한다.
- 학교 도메인이 연결되면 저장소 Settings › Pages에서 Custom domain에 `possibility.snu.ac.kr`을 넣고 Enforce HTTPS를 켠다.
