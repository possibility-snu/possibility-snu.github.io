# 제3의 가능성 · Third Possibility

서울대학교 미술대학 디자인학부 연구실 웹사이트. 주소: possibility.snu.ac.kr (연결 전에는 possibility-snu.github.io)

## 구조

국문은 맨 위 폴더, 영문은 `en/` 폴더. 머리말의 KO / EN 링크로 같은 페이지의 다른 언어로 건너간다.

| 파일 | 내용 |
| --- | --- |
| `index.html` · `en/index.html` | 첫 화면. 소개 문장과 작업 목록(테마로 거르기) |
| `project.html?id=…` | 작업 한 개: 제목, 연도·테마·형식·협력기관, 설명, 이미지, 관련 자료 |
| `news.html` | 소식(강연, 전시, 워크숍) |
| `about.html` | 소개 |
| `data/projects.json` | 작업 자료. 국문과 영문을 한 묶음에 함께 적는다 |
| `data/news.json` | 소식 자료 |
| `assets/style.css` | 디자인. 맨 위의 색과 서체 값만 바꾸면 전체에 반영된다 |
| `assets/site.js` | 자료를 읽어 화면을 그리는 코드 |

빌드 과정이 없다. 파일을 고치고 올리면 바로 반영된다.

### 페이지 틀 고치기 (`tools/build.py`)

여덟 개 HTML(국문 4, 영문 4)의 머리말·꼬리말·소개 글·첫 화면 문장은 `tools/build.py`가 만든다. 이 부분을 고칠 때는 HTML을 직접 고치지 말고 `tools/build.py`를 고친 뒤 저장소 폴더에서 `python3 tools/build.py .`을 실행한다. 작업과 소식 자료(`data/*.json`)는 스크립트 없이 바로 고치면 된다.

## 작업 하나의 모양

```json
{
 "id": "doughnut-greenpeace-2025",
 "year": 2025,
 "title": "도넛마을만들기 with Greenpeace",
 "title_en": "Making a Doughnut Village with Greenpeace",
 "themes": ["social"],
 "format": "대학원 수업",
 "format_en": "Graduate course",
 "partners": "그린피스",
 "partners_en": "Greenpeace",
 "text": "설명 한두 문단. 문단 사이는 빈 줄(\n\n)로 나눈다.",
 "text_en": "",
 "images": [{"src": "images/doughnut-1.jpg", "alt": "설명", "caption": "캡션", "caption_en": ""}],
 "links": [{"label": "결과 보고서 (PDF)", "label_en": "Report (PDF)", "url": "https://drive.google.com/…"}],
 "steps": []
}
```

- 테마는 `social`, `circular`, `education` 중에서 고른다.
- `_en` 칸이 비어 있으면 영문 사이트에 국문이 보인다(설명은 '준비 중'으로 표시).
- `steps`는 방법론이 된 작업에만 쓴다. 비워 두면 보이지 않는다.
- 지금 `text`는 시트의 '당연함'과 '제3의 가능성' 문장을 이어 붙인 초안이다. 다듬어서 바꿔 쓴다.

## 공개 전 확인

- 지금은 모든 페이지에 `noindex`가 들어 있어 검색엔진에 노출되지 않는다. 공개할 때 각 HTML의 `<meta name="robots">` 줄을 지운다.
- 학교 도메인이 연결되면 저장소 Settings › Pages에서 Custom domain에 `possibility.snu.ac.kr`을 넣고 Enforce HTTPS를 켠다.
