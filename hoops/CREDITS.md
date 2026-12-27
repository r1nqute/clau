# 하프코트에 쓴 재료

선수 네 명과 팀은 모두 지어낸 것이다. 실제 선수, 팀, 상표를 본뜨지 않았다.

## 몸과 얼굴

| 재료 | 만든 이 | 조건 |
| --- | --- | --- |
| 기본 몸 모형, 체형 조절 자료, 뼈대, 눈, 눈썹, 속눈썹, 이 | MakeHuman, MPFB (makehumancommunity.org) | CC0 1.0 |
| 표정 자료 `faceunits01` | MakeHuman 커뮤니티 자료 묶음 | MPFB 자료와 같은 곳에서 받음 |
| 피부 바탕 `skin_male_african_middleage` | Mindfront | CC0 |
| 피부 바탕 `middleage_slavic_male` | jartur69 | CC0 |
| 농구화 모양 `Tennis Shoes` | **punkduck** | **CC BY 3.0** (creativecommons.org/licenses/by/3.0). 색, 무늬, 바닥, 끈을 고쳐 썼다 |

얼굴 생김새와 피부 결은 이미지 생성 모델(ICBINP XL, Juggernaut XL. AI Horde에서 실행)로 만든
가상 인물 사진에서 뽑았다. 실제 사람의 사진은 쓰지 않았다. 얼굴 특징점은 MediaPipe Face Landmarker로 찾았다.

유니폼은 직접 재단해서 천 시뮬레이션으로 주름을 만들었고, 무늬와 글자도 직접 그렸다.

## 움직임

카네기멜런대학교 모션 캡처 데이터베이스(mocap.cs.cmu.edu)의 농구, 달리기, 점프, 넘어지기 기록을 썼다.
BVH 변환은 Bruce Hahne(cgspeed.com).

> The data used in this project was obtained from mocap.cs.cmu.edu.
> The database was created with funding from NSF EIA-0196217.

동작을 어떻게 고르고 이었는지는 [docs/motion.md](docs/motion.md)에 적었다.

## 재질, 물건, 하늘

모두 Poly Haven(polyhaven.com), CC0.

- 재질: asphalt_04, asphalt_floor, bi_stretch, concrete_block_wall_03, corrugated_iron, cotton_jersey,
  cracked_concrete_02, fabric_leather_02, leafy_grass, leather_red_02, oak_veneer_01,
  painted_metal_shutter, park_dirt, rubber_tiles, white_maple_veneer, white_plaster_02
- 물건: boulder_01, metal_trash_can, painted_wooden_bench, street_lamp_01, tree_small_02
- 하늘: sisulu

코트 바닥, 골대, 그물, 백보드, 체육관 건물, 공원 울타리, 금 간 자국과 벗겨진 칠은 직접 만들었다.

## 소리

Freesound(freesound.org)에 CC0로 올라온 녹음을 잘라 썼다.

| 번호 | 올린 이 | 번호 | 올린 이 |
| --- | --- | --- | --- |
| 262507 | OBXJohn | 417994 | DylanTheFish |
| 453757 | kyles | 771247 | olehenriksen |
| 580220 | FartMuffin | 445673 | CrownieYT |
| 518048 | Hann90 | 514989 | ToastHatter |
| 788259 | amsaenz03 | 683101 | florianreichelt |
| 244348 | reedhos | 128233 | trettfilms |
| 324247 | PerMagnusLindborg | 844843 | TSP-Talk |
| 411056 | Hjkloom11 | 380687 | simgo |
| 719952 | blurry_bear | 234315 | nick121087 |
| 810885 | Vrymaa | 714265 | bruno.auzet |
| 572459 | nhill2003 | 381411 | fattirewhitey |

메뉴 음악, 버저, 필살기 소리, 화면 소리는 직접 합성했다.

## 글꼴

모두 SIL Open Font License 1.1. 화면에 쓰는 글자만 남겨 줄였다.

- 화면: Black Han Sans, Pretendard, Anton
- 유니폼, 전광판, 걸개: Graduate, Saira Extra Condensed, Squada One, Barlow Condensed

## 프로그램

- three.js (MIT)
- 제작할 때만 쓴 것: Blender, NumPy, SciPy, OpenCV, Numba, MediaPipe, Playwright
