# 칸칸: 웹툰 서재

AI로 만든 웹툰을 모아 두고 읽는 사이트입니다. 네이버 웹툰처럼 요일 탭, 작품 화면, 회차 목록, 세로로 내려 읽는 뷰어, 별점, 좋아요, 댓글, 관심 작품, 이어보기가 있습니다. 모양과 이름은 새로 만든 것입니다.

첫 작품은 **「세계는 오역되었다」** 1~4화입니다. 같은 제목의 소설 1~4화를 웹툰으로 옮겼습니다.

## 열어 보기

폴더를 통째로 웹 서버에 올리면 됩니다. 빌드 과정이 없습니다.

```
cd webtoon && python3 -m http.server 8000     # http://localhost:8000
```

claude.ai 에 올린 페이지에서는 별점과 댓글, 읽던 자리가 그곳의 저장소에 남고, 다른 곳에서는 보는 기기에만 남습니다.

## 폴더

| 자리 | 하는 일 |
|---|---|
| `index.html` | 껍데기. 작품을 더할 때 `<script>` 두 줄을 더한다 |
| `css/site.css`, `js/app.js` | 홈, 작품, 뷰어, 내 서재, 찾기 화면 |
| `js/store.js` | 별점·좋아요·댓글·관심·읽던 자리 보관 |
| `css/strip.css`, `js/strip.js` | 원고 엔진. 그림 위에 말풍선, 내레이션, 시스템 창, 효과음을 앉힌다 |
| `works/oyeok/work.js` | 작품 소개, 회차 목록, 인물, 작가의 말 |
| `works/oyeok/ep1.js` … | 회차 원고(콘티와 대사) |
| `works/oyeok/img/`, `img.js` | 컷 그림과 그 크기·설명 (`tools/pack.py` 가 만든다) |
| `works/oyeok/site/` | 표지, 대표 그림, 회차 썸네일, 인물 그림 |
| `works/oyeok/parts.js`, `glyphs.js`, `logo.js` | 이 작품에만 쓰는 부품, 하늘의 문양 43개, 제목 로고 |
| `fonts/` | 원고에 쓴 글자만 남긴 글꼴(모두 SIL OFL 1.1, 라이선스 함께) |
| `tools/` | 그림 받기, 손질, 글꼴 줄이기, 원고 검사 |

## 새 회차 더하기

1. **그림 주문서** `tools/oyeok/ep5.tsv` 를 쓴다. 한 줄에 `열쇠 <탭> 모양 <탭> 영어 설명 <탭> 장수`. 모양은 `p` 세로, `s` 가로, `w` 넓은 가로, `t` 아주 긴 세로, `q` 정사각. 인물은 `{ieon}` 처럼 적으면 `cast.tsv` 의 생김새로 바뀌어, 컷마다 같은 얼굴이 나온다.
2. **그림을 받는다.** `python3 tools/horde.py tools/oyeok/ep5.tsv 받을폴더 40 3` (AI Horde 를 쓴다. 가입 없이 되지만 순서를 기다린다)
3. **한 장씩 본다.** 손가락, 옷, 가짜 글자, 인물이 바뀐 컷을 버리고, 고른 것을 `tools/oyeok/picks.tsv` 에 적는다. 잘라 내기, 가짜 글자 지우기, 하늘 문양 넣기도 여기 적는다.
4. **싣는다.** `python3 tools/pack.py tools/oyeok/picks.tsv 받을폴더 works/oyeok/img works/oyeok/img.js`
5. **원고** `works/oyeok/ep5.js` 를 쓰고 `work.js` 의 `eps` 에 한 줄 더한다.
6. **글꼴을 다시 줄인다.** `python3 tools/fonts.py` (새 글자가 나왔을 때 꼭)
7. **검사한다.** `node tools/check.js 'http://localhost:8000/tools/preview.html?work=oyeok&ep={n}' 5` 가 넘친 글자, 겹친 글자, 흐린 글자를 찾아 준다. 말풍선이 얼굴을 가리는지는 눈으로 본다.

## 새 작품 더하기

`works/새이름/` 을 만들고 `work.js` 를 `oyeok` 것처럼 채운 뒤 `index.html` 에 `<script src="works/새이름/work.js">` 를 더하면 홈, 요일 탭, 찾기, 내 서재에 저절로 나타납니다. 작품이 셋 이상이 되면 홈 선반이 표지 격자로 바뀝니다. 이름은 영어 소문자와 숫자로 짓습니다(주소 `#새이름-1` 에 쓰입니다).

## 원고 쓰는 법

가로 720 을 기준으로 위에서 아래로 칸을 쌓습니다.

```js
TOON.ep('oyeok', 5, ({ cut, gap, title, say, sign, nar, win }) => [
  gap(300, [nar(360, 150, '다음 날 아침.')]),
  cut('e01', 493, [say(200, 90, '벌써|왔어?', { tail: [260, 190] })]),
  title({ no: 5 }),
  cut('e02', 1052, [sign(500, 120, '늦었어.', { who: 'isu' })])
]);
```

- `cut(그림, 높이, 얹을 것들)`, `gap(높이, 얹을 것들)`, `box(높이, 그림들, 얹을 것들)`, `title({ no })`
- `say` 말풍선(`kind: 'shout'|'whisper'|'tv'`, `tail: [x, y]` 꼬리 끝), `sign` 수어 풍선, `nar` 내레이션, `win` 시스템 창, `sfx` 효과음, `bal` 머리 위 숫자, `toast`, `chat`, `board`, `clock` 등
- 글 속의 `|` 는 줄 바꿈, `*이렇게*` 는 강조, `◈` 는 단위 그림

## 그림에 대해

컷 그림은 모두 그림 AI(AI Horde 의 애니메이션 모델)로 뽑았습니다. 한 장씩 보면서 손가락이나 옷이 틀린 것, 가짜 글자가 남은 것을 버리거나 손질했습니다. 하늘의 문양, 말풍선, 시스템 창, 로고는 코드로 그린 것입니다. 나오는 사람, 단체, 사건은 모두 지어낸 것입니다.
