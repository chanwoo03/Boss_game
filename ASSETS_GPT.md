# 이미지 교체 가이드 (GPT 이미지 생성용)

> ⚠️ 이 문서는 첫 버전(맵 3개, 이미지 50개) 기준입니다. 지금은 맵 4개(대학 강의실 추가), 이미지 93개입니다.
> **최신 파일 목록과 규격은 [CLAUDE.md](CLAUDE.md)의 "5. 이미지"**, 프롬프트는 `GPT_PROMPTS.md`, `GPT_PROMPTS2.md`를 보세요.

게임은 이미지가 하나도 없어도 코드로 그린 그림으로 동작합니다.
아래 표의 **파일 이름 그대로** `assets/` 폴더에 PNG를 넣으면, 그 부분만 자동으로 이미지로 바뀝니다.
타이틀 화면 아래쪽의 `적용된 이미지 n / 50`로 몇 개가 들어갔는지 확인할 수 있습니다.

```
assets/
├─ office/       사무실 (김부장)
├─ classroom/    교실 (담임선생님)
├─ seatmate/     교실 옆자리 (짝꿍)
├─ items/        던지는 물건 16개
└─ hands/        플레이어 손 4개
```

---

## 1. 꼭 지켜야 할 규칙

| 종류 | GPT 생성 크기 | 배경 | 배치 규칙 |
|---|---|---|---|
| 상사 캐릭터 | 1024×1536 (세로) | **투명** | 전신, 가운데 정렬, **발이 그림 맨 아래**, 머리 꼭대기는 위쪽에 약간 여백 |
| 맵 배경 | 1536×1024 (가로) | 불투명 | **상사와 엄폐물은 그리지 않기**. 화면 위에서 55% 지점쯤이 바닥 시작선 |
| 엄폐물 | 1536×1024 → 아래쪽만 잘라 **1536×400** | **투명** | 엄폐물의 윗선이 그림 위쪽 약 8% 지점, 아래는 꽉 차게 |
| 물건 | 1024×1024 | **투명** | 물건 하나를 가운데에 크게 |
| 손 | 1024×1024 | **투명** | 손목이 그림 아래쪽, 손이 위를 향하게 |

- 배경(1536×1024, 3:2)은 게임 화면(16:10)에 맞춰 가로로 약 7% 늘어납니다. 신경 쓰이면 1536×960으로 잘라 주세요.
- 모든 파일은 **PNG**여야 합니다. 파일 이름은 영어 소문자를 그대로 쓰세요.
- **같은 캐릭터 일관성이 가장 어렵습니다.** 먼저 "기본 정면" 이미지를 만들고, 같은 대화에서 그 이미지를 기준으로 나머지 표정을 요청하세요.

---

## 2. 공통 스타일 문구 (모든 프롬프트 앞에 붙이기)

> 2D cartoon game sprite, flat colors with soft cel shading, thick clean dark outlines, exaggerated comedic expressions, Korean office comedy style, consistent character design

---

## 3. 캐릭터 (맵마다 8장 × 3명 = 24장)

### 포즈 8종 (파일 이름은 3명 모두 동일)

| 파일 | 언제 나오나 | 설명 |
|---|---|---|
| `boss_back.png` | 점수 모드, 뒤돌아 일하는 중 | **뒷모습**. 한쪽 팔을 들어 판서/통화하는 자세 |
| `boss_turn.png` | 돌아보기 직전 (경고) | 몸은 뒤, **고개만 반쯤 돌려** 어깨 너머로 의심스럽게 봄 |
| `boss_normal.png` | 기본 정면 | 거만하고 짜증 난 표정, 팔은 아래로 |
| `boss_hurt.png` | 맞았을 때 ("아야!", "악!") | 눈을 질끈 감고 입 벌림, 식은땀, 팔 벌림 |
| `boss_dizzy.png` | 무거운 물건에 맞아 휘청 | 빙글빙글 눈, 몸이 기울어짐 (머리 위 별은 게임이 따로 그림) |
| `boss_shocked.png` | 손가락 욕을 봤을 때 | 눈 휘둥그레, 입 O자, 눈물, 두 손을 들어 올림 |
| `boss_angry.png` | 들켰을 때 / 의심할 때 / 다가올 때 | 얼굴 빨갛게, 이 악물고, 이마에 핏줄 |
| `boss_grab.png` | 멱살 잡을 때 (게임오버 직전) | **정면 상반신 클로즈업**, 화난 얼굴로 두 팔을 화면 쪽(보는 사람)으로 뻗어 멱살을 잡는 자세. 주먹이 그림 아래쪽 가운데로 모임 |

> `boss_grab.png`는 **사무실 상사만** 필요합니다. 선생님은 멱살 대신 반성문을 내려놓고(반성문은 게임이 그림), 짝꿍은 직접 잡지 않고 선생님에게 이르기 때문입니다. `classroom/boss_grab.png`와 `seatmate/boss_grab.png`는 없어도 됩니다.

### 캐릭터별 설명 (프롬프트에 넣기)

**office/ (사무실, 김부장)**
> a balding Korean middle manager in his 50s, side hair tufts only, round glasses, navy gray suit, red tie, slightly chubby

**classroom/ (교실, 담임선생님)**
> a strict Korean male school teacher in his 40s, neat black side-parted hair, glasses, brown suit jacket, green tie

**seatmate/ (교실 옆자리, 짝꿍)**
> a cheeky Korean high school boy, short spiky black hair, navy school blazer uniform with red tie, mischievous face

짝꿍은 책상에 앉아 있어서 허리 아래가 책상에 가려집니다. 그래도 그림은 **전신**으로 그려 주세요. 게임이 알아서 아래쪽을 가립니다. `boss_back.png`는 칠판 쪽을 보며 필기하는 뒷모습으로 그려 주세요.

### 프롬프트 예시 (김부장 기본 정면)
> [공통 스타일] + a balding Korean middle manager in his 50s ... full body, standing, facing the viewer, annoyed arrogant expression, arms down. Transparent background. Character centered, feet touching the bottom edge of the image. Portrait 1024x1536.

### 이어서 같은 대화에서
> Same character, same outfit, same art style. Now: [위 표의 설명, 예: back view, raising one arm as if writing on a board]. Transparent background, feet at the bottom edge.

---

## 4. 맵 배경 (3장)

| 파일 | 프롬프트 |
|---|---|
| `office/bg.png` | Korean open-plan office interior seen from a worker's desk, large window with city view and half-open blinds in the center back, far desks with monitors on left and right, fluorescent ceiling lights, empty gray carpet floor in the center. No people. 1536x1024 |
| `classroom/bg.png` | Korean high school classroom front view, large green chalkboard in the center with math formulas, teacher's lectern on the right, bulletin board on the left, wall clock, wooden floor. No people, no student desks in the foreground. 1536x1024 |
| `seatmate/bg.png` | 교실 배경과 같아도 됩니다 (`classroom/bg.png`를 복사해서 이름만 바꿔 넣기) |

> 바닥 가운데는 비워 두세요. 상사가 그 위치에 서게 됩니다.

---

## 5. 엄폐물 (3장): 플레이어가 숨는 물건

| 파일 | 프롬프트 |
|---|---|
| `office/cover.png` | Front view of a gray-blue fabric office cubicle partition wall with aluminum top rail, two sticky notes on it, filling the bottom of the image, transparent background above |
| `classroom/cover.png` | Front view of a wooden student desk surface spanning full width, a stack of colorful textbooks on the left, purple pencil case on the right, transparent background above |
| `seatmate/cover.png` | `classroom/cover.png`와 같아도 됩니다 (복사) |

생성한 뒤 **아래쪽 1536×400만 잘라서** 저장하세요.

---

## 6. 던지는 물건 (`items/`, 16장)

공통 문구: `[공통 스타일], single object, centered, transparent background, 1024x1024`

| 파일 | 물건 |
|---|---|
| `paper.png` | crumpled paper ball |
| `stapler.png` | red office stapler |
| `coffee.png` | paper coffee cup with lid and brown sleeve |
| `chalk.png` | white chalk stick |
| `eraser.png` | chalkboard eraser with felt bottom |
| `slipper.png` | Korean school indoor slipper (white and blue) |
| `pencil.png` | yellow wooden pencil with pink eraser |
| `rubber.png` | white rectangular school eraser with blue paper sleeve |
| `pencase.png` | purple zippered pencil case |
| `pen.png` | blue ballpoint pen |
| `mouse.png` | white computer mouse with cable |
| `keyboard.png` | black computer keyboard |
| `plane.png` | white paper airplane |
| `balloon.png` | blue water balloon |
| `textbook.png` | orange Korean math textbook |
| `milk.png` | small Korean school milk carton (white and blue) |

---

## 7. 플레이어 손 (`hands/`, 4장)

공통 문구: `[공통 스타일], first-person view of a right hand coming up from the bottom of the image, blue shirt sleeve, transparent background, 1024x1024`

| 파일 | 손 모양 |
|---|---|
| `fist.png` | clenched fist, knuckles facing forward |
| `hold.png` | open hand, palm up, ready to hold a small object (빈손으로) |
| `finger.png` | 가운뎃손가락 제스처 |
| `watergun.png` | hand holding an orange toy water gun with a clear blue water tank, nozzle pointing up-left |

> ⚠️ `finger.png`는 GPT가 생성을 거절할 수 있습니다. 거절되면 이 파일만 넣지 않으면 됩니다. 그러면 지금처럼 코드로 그린 손이 그대로 나옵니다.

---

## 8. 넣은 뒤 확인하는 법

1. `assets/<폴더>/<파일이름>.png`로 저장합니다.
2. 게임을 새로고침합니다.
3. 타이틀 화면의 `적용된 이미지 n / 50` 숫자가 늘었는지 확인합니다.
4. 위치나 크기가 어색하면 이미지 여백을 조절하세요. 상사는 **발이 맨 아래**에 닿아야 바닥에 제대로 서 있게 보입니다.
