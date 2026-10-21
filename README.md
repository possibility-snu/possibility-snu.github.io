# 제3의 가능성 · Third Possibility

서울대학교 미술대학 디자인학부 연구실 웹사이트. 주소: possibility.snu.ac.kr (연결 전에는 possibility-snu.github.io)

## 구조

| 파일 | 내용 |
| --- | --- |
| `index.html` | 첫 장면. 당연함 문장이 ‘너머 보기’를 누르면 제3의 가능성으로 바뀐다 |
| `possibilities.html` | 가능성 목록. 테마와 키워드로 거른다 |
| `project.html?id=…` | 작업 한 개의 페이지 |
| `methods.html` | 방법 목록 |
| `about.html` | 연구실 소개 |
| `data/projects.json` | 작업 자료 (스프레드시트 `selected` 탭에서 옮김) |
| `data/methods.json` | 방법 자료 (스프레드시트 `methods` 탭에서 옮김) |
| `assets/style.css` | 디자인. 맨 위의 색과 서체 값만 바꾸면 전체에 반영된다 |
| `assets/site.js` | 자료를 읽어 화면을 그리는 코드 |

빌드 과정이 없다. 파일을 고치고 올리면 바로 반영된다.

## 자료 고치기

- 작업을 추가하거나 고칠 때는 `data/projects.json`에 한 묶음을 추가한다. 영문 칸(`_en`)은 비워 두면 국문만 보인다.
- `doubt`(당연함)와 `possibility`(제3의 가능성)가 비어 있으면 ‘정리 중’으로 표시된다.
- 이미지는 `images` 칸에 `{"src": "images/파일.jpg", "alt": "설명", "caption": "캡션"}` 형태로 넣는다.

## 공개 전 확인

- 지금은 모든 페이지에 `noindex`가 들어 있어 검색엔진에 노출되지 않는다. 공개할 때 각 HTML의 `<meta name="robots">` 줄을 지운다.
- 학교 도메인이 연결되면 저장소 Settings › Pages에서 Custom domain에 `possibility.snu.ac.kr`을 넣고 Enforce HTTPS를 켠다.
