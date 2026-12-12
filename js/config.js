// =============================================================
//  게임 설정 파일
//  - 맵, 캐릭터, 물건, 대사, 점수, 난이도를 여기서 바꿀 수 있어요.
//  - 코드(game.js)를 건드리지 않고 이 파일만 고쳐도 게임 내용이 바뀝니다.
// =============================================================
window.GAME_CONFIG = {
  width: 960,   // 게임 내부 해상도 (화면 크기에 맞춰 자동으로 늘어나거나 줄어듦)
  height: 600,

  // ---------------------------------------------------------
  // 공통 대사: 맵마다 따로 정하지 않은 대사는 여기서 고릅니다.
  // ---------------------------------------------------------
  lines: {
    head:       ['악!', '아악!', '내 머리!!'],            // 머리에 맞았을 때
    body:       ['아야!', '윽!', '아이고!'],               // 몸에 맞았을 때
    heavy:      ['어어어...?', '으아악!', '휘청...'],       // 무거운 물건에 맞아 휘청할 때
    finger:     ['뭐... 뭐라고?!', '너 지금 그거 뭐야?!', '이런 무례한!'], // 손가락 욕을 봤을 때
    wet:        ['차가워!', '으악, 물?!', '뭐야 이거?!'],          // 물총에 맞았을 때
    begging:    ['제발 그만...', '내가 잘못했어...', '살려줘...'],         // 많이 맞았을 때 (자유 모드)
    idle:       ['일 안 하나?', '오늘 야근이야.', '보고서 아직이야?'],     // 한동안 안 맞았을 때 (자유 모드)
    warning:    ['흠...?', '...?'],                       // 뒤돌아보기 직전 (점수 모드)
    suspicious: ['누구야?!', '방금 뭐였지?', '어떤 놈이야?!'],   // 맞고 나서 뒤돌아볼 때
    relieved:   ['...기분 탓인가.', '흠, 이상하네.'],        // 아무도 못 찾았을 때
    caught:     ['너 따라와!!!'],                          // 들켰을 때 (다가와서 멱살 잡기 직전)
    // 짜증 나는 잔소리: 자유 모드에서 가만히 있을 때 / 점수 모드에서 뒤돌아 일하는 동안
    nag:        ['이거 내일 아침까지 해 와.', '나 때는 말이야~', '요즘 애들은 근성이 없어.', '주말에 잠깐 나올 수 있지?',
                 '이게 최선이야? 다시 해 와.', '칼퇴? 일은 다 했고?', '회식 빠지면 알지?'],
    // 멘탈 단계 (자유 모드): 2단계 = 멘탈 60% 이하, 3단계 = 30% 이하
    hit2:       ['아파... 왜 이래...', '그, 그만해!', '윽... 진심이야?'],      // 2단계에서 맞았을 때
    hit3:       ['살려 주세요...', '엄마...', '잘못했어요... 흑흑'],          // 3단계에서 맞았을 때
    idle2:      ['나한테 왜 이러는 거야...', '내가 뭘 잘못했다고...', '오늘 일진이 왜 이래...'],
    idle3:      ['흑... 사표 쓸까...', '나도 힘들다고...', '다 내가 잘못했어...'],
    faint:      ['으... 으어어...', '나... 퇴근... 할래...', '...(털썩)']    // 멘탈 0%: 기절하면서
  },

  // ---------------------------------------------------------
  // 주변 사물 (맵의 env): 배경 그림 속 물건을 클릭하면 대신 공격해 줌. 쓰고 나면 cd초 동안 다시 못 씀
  //  rect:  배경 그림에서 그 물건이 있는 곳 [x, y, 너비, 높이] (960×600 기준). 클릭 범위이자 잘라 쓸 부분
  //  kind:  wind 찬바람 / blast 시끄러운 소리 / beam 눈부신 빛 / fly 날아가서 머리에 / drop 바로 아래로 떨어짐
  //  from:  바람, 소리, 빛이 나오는 점    fx(fly): water 물 / chalk 분필 가루 / howl 하울링
  //  patch: 물건이 날아간 동안 빈 벽을 칠할 색 [[x, y, 너비, 높이, 색], ...]
  //  pain:  자유 모드 멘탈 깎는 양, points: 점수 모드 점수, alert: 점수 모드에서 눈치챌 확률
  //  modes: 이 모드에서만 나옴 (없으면 둘 다). lines: 당했을 때 대사
  //  배경 그림(bg.png)이 없으면 주변 사물은 나오지 않음 (그림에서 잘라 쓰기 때문)
  // ---------------------------------------------------------
  // ---------------------------------------------------------
  // 맵 4개
  //  bossPos: 상사가 서 있는 위치 (x, 발 위치 y, 크기 배율)
  //  items:   이 맵에서 던질 수 있는 물건 (아래 items의 id)
  //  boss:    코드로 그릴 때 쓰는 캐릭터 색상/머리 모양 (이미지를 넣으면 무시됨)
  // ---------------------------------------------------------
  maps: [
    {
      id: 'office', name: '사무실', bossName: '김부장',
      desc: '창밖을 보며 딴짓하는 상사. 파티션 뒤에 숨어서 노려보세요.',
      bossPos: { x: 520, y: 350, scale: 0.95 },  // 배경 이미지의 바닥선(약 55%)에 맞춤
      pace: 90,                               // 자유 모드: 좌우로 왔다 갔다 하는 범위(px). 0이면 가만히
      music: { score: 'sneaky', free: 'happy' },      // 이 맵의 기본 곡
      coverLine: 0.09,                          // 파티션 윗선 높이 비율
      items: ['paper', 'pen', 'postit', 'stapler', 'mouse', 'calculator', 'coffee', 'cupnoodle', 'binder', 'shoe', 'plant', 'keyboard'],
      env: [                                    // 주변 사물 (배경 그림 속 물건을 클릭)
        { id: 'ac', name: '에어컨', verb: '찬바람 최대로', kind: 'wind', rect: [424, 47, 120, 34], from: [484, 80],
          pain: 10, points: 220, cd: 12, alert: 0.2,
          lines: ['으으, 누가 에어컨을 이렇게 세게 틀었어!', '이, 이가 덜덜 떨리네...', '여기가 사무실이야 냉동실이야!'] },
        { id: 'bottle', name: '정수기 물통', verb: '물통 날리기', kind: 'fly', fx: 'water', snd: 'splash', force: 3,
          rect: [759, 204, 43, 48], patch: [[759, 203, 44, 48, '#f2e0ce']],
          pain: 14, points: 300, cd: 14, alert: 0.3,
          lines: ['으악! 물통이 왜 날아와!', '푸핫! 생수통을 머리로 받았어...', '내 머리가 정수기냐!'] },
        { id: 'clock', name: '벽시계', verb: '알람 울리기', kind: 'blast', snd: 'alarm', rect: [737, 108, 86, 86], from: [779, 151],
          pain: 9, points: 200, cd: 10, alert: 0.25,
          lines: ['아이고 귀야! 웬 알람이야!', '벌써 퇴근 시간인가?! ...아니잖아!', '시계 누가 맞춰 놨어!!'] }
      ],
      boss: { suit: '#3b4a5a', tie: '#c0392b', skin: '#f1c6a0', hair: 'bald', hairColor: '#3a2e28', glasses: true },
      lines: {
        faint: ['사직서... 내 서랍에...', '으... 회의... 취소...', '...(털썩)']
      }
    },
    {
      id: 'classroom', name: '교실', bossName: '담임선생님',
      desc: '칠판에 판서 중인 선생님. 책 더미 뒤에 숨어서 노려보세요.',
      bossPos: { x: 480, y: 440, scale: 1.05 },  // 배경 이미지의 바닥선(약 67%)에 맞춤
      pace: 120,                               // 자유 모드: 좌우로 왔다 갔다 하는 범위(px). 0이면 가만히
      music: { score: 'baroque', free: 'chip' },      // 이 맵의 기본 곡
      coverLine: 0.515,                         // 엄폐물 이미지에서 숨는 기준선(책상 윗면)의 높이 비율
      items: ['chalk', 'plane', 'triangle', 'ruler', 'eraser', 'balloon', 'milk', 'rollbook', 'ball', 'lunchbox', 'slipper', 'textbook', 'globe'],
      env: [
        { id: 'speaker', name: '교실 스피커', verb: '방송 최대 볼륨', kind: 'blast', snd: 'feedback', rect: [864, 62, 46, 58], from: [887, 92],
          pain: 9, points: 200, cd: 10, alert: 0.25,
          lines: ['으악! 방송 소리 왜 이렇게 커!', '마이크 테스트는 방송실에서 해!!', '귀, 귀가 멍해...'] },
        { id: 'eraser', name: '칠판지우개', verb: '날리기', kind: 'fly', fx: 'chalk', snd: 'soft', force: 2,
          rect: [658, 293, 56, 27], patch: [[658, 290, 56, 21, '#123d2e'], [658, 311, 56, 2, '#111111'], [658, 313, 56, 2, '#ffbc66'], [658, 315, 56, 2, '#f1a24c'], [658, 317, 56, 3, '#efad62']],
          pain: 11, points: 260, cd: 10, alert: 0.3,
          lines: ['콜록콜록! 분필 가루!', '내 머리가 하얘졌잖아!', '칠판지우개는 칠판에 쓰라고!'] },
        { id: 'frame', name: '급훈 액자', verb: '아래에 오면 떨어뜨리기', kind: 'drop', force: 3, modes: ['free'],   // 상대가 바로 아래에 있을 때만 맞음 (점수 모드에선 안 지나가서 뺌)
          rect: [563, 62, 131, 70], patch: [[565, 63, 128, 69, '#f4d7b9']],
          pain: 16, points: 320, cd: 14, alert: 0.4,
          lines: ['아이고! 급훈이 떨어졌어!', '오늘도... 조금 더 아프네...', '액자 못 누가 박았어!'] }
      ],
      caughtAction: 'paper',                    // 들키면 멱살 대신 종이를 쾅 (grab = 멱살)
      paper: { title: '반성문', sub: '학년      반      이름:', stamp: '10장' },   // 내려놓는 종이 모양
      caughtResult: '반성문 쓰는 중...',
      boss: { suit: '#6d5a44', tie: '#2c6e49', skin: '#f3cba5', hair: 'neat', hairColor: '#1f1a17', glasses: true },
      lines: {
        idle:       ['떠든 사람 이름 적는다.', '숙제 안 해 왔지?', '조용히 해!'],
        nag:        ['이것도 몰라? 중학생도 알아.', '너희 때문에 내가 늙는다.', '오늘 숙제 두 배다.', '떠든 사람 다 남아!',
                     '내가 너희 나이 땐 말이야~', '다음 주에 쪽지 시험 본다.'],
        idle3:      ['흑... 교직 그만둘까...', '다 내 잘못이다...', '선생님도 사람이야...'],
        faint:      ['오늘은... 자습...', '교무실... 갈게...', '...(털썩)'],
        suspicious: ['누가 던졌어?!', '어떤 녀석이야?!'],
        caughtPaper: ['반성문 써 와!!!', '반성문 10장!!!']   // 반성문을 내려놓을 때
      }
    },
    {
      id: 'seatmate', name: '교실 옆자리', bossName: '짝꿍',
      desc: '옆자리 짝꿍. 들키면 선생님한테 이르니까 조심하세요!',
      scene: 'classroom',                       // 코드 그림 배경은 교실 것을 같이 씀
      bossPos: { x: 620, y: 520, scale: 1.3 },  // 옆자리라서 더 가깝고 크게
      music: { score: 'spy', free: 'chip' },      // 이 맵의 기본 곡
      hitMaxY: 380,
      faintStyle: 'desk',                       // 기절하면 옆으로 눕지 않고 책상에 엎드림 (누우면 책상에 가려서 안 보임)
      coverLine: 0.515,                             // 이 선 아래는 짝꿍 책상이라 맞아도 빗나감
      items: ['pencil', 'rubber', 'plane', 'ruler', 'milk', 'balloon', 'pencase', 'ball', 'lunchbox', 'slipper', 'textbook', 'bag'],
      env: [
        { id: 'frame', name: '급훈 액자', verb: '떨어뜨리기', kind: 'drop', force: 3,     // 짝꿍 머리 바로 위
          rect: [563, 62, 131, 70], patch: [[565, 63, 128, 69, '#f4d7b9']],
          pain: 16, points: 320, cd: 14, alert: 0.4,
          lines: ['으악! 급훈이 내 머리에!', '오늘도 조금 더 성장... 혹이 성장했어!', '아 진짜 뭐야!'] },
        { id: 'eraser', name: '칠판지우개', verb: '날리기', kind: 'fly', fx: 'chalk', snd: 'soft', force: 2,
          rect: [263, 293, 57, 27], patch: [[263, 290, 57, 21, '#123d2e'], [263, 311, 57, 2, '#111111'], [263, 313, 57, 2, '#ffbc66'], [263, 315, 57, 2, '#f1a24c'], [263, 317, 57, 3, '#efad62']],
          pain: 11, points: 260, cd: 10, alert: 0.3,
          lines: ['콜록! 야, 분필 가루!', '머리 하얘졌잖아!', '누가 지우개 던졌어?!'] },
        { id: 'clock', name: '벽시계', verb: '알람 울리기', kind: 'blast', snd: 'alarm', rect: [752, 59, 98, 100], from: [801, 108],
          pain: 9, points: 200, cd: 10, alert: 0.25,
          lines: ['아 깜짝이야! 시계가 왜 울려!', '종 친 줄 알았잖아!', '귀 아파!'] }
      ],
      boss: { suit: '#22305a', tie: '#b03030', skin: '#f6d2b0', hair: 'student', hairColor: '#2a211c', glasses: false, young: true },
      tattle: { teacher: 'classroom' },         // 들키면 이 맵의 선생님이 와서 잡아감
      lines: {
        head:        ['아! 뭐야?!', '악! 아파!'],
        body:        ['아야!', '왜 때려!'],
        heavy:       ['으악!', '어지러워...'],
        finger:      ['너 지금 나한테 욕했냐?!', '와... 선생님한테 이른다?'],
        begging:     ['그만해 제발...', '미안해, 내가 잘못했어...'],
        idle:        ['너 숙제 했어?', '매점 갈래?', '나 좀 자게 둬.'],
        nag:         ['야 나 숙제 좀 보여 줘.', '너 오늘 머리 왜 그래? ㅋㅋ', '매점 가서 빵 좀 사 와.', '아 너 진짜 못한다 ㅋㅋ',
                      '너 어제 그거 봤냐? 아 못 봤구나 ㅋ', '선생님한테 너 떠들었다고 말한다?'],
        hit3:        ['흑흑... 엄마한테 이를 거야...', '살려 줘...', '미안해... 진짜 미안해...'],
        idle3:       ['나 전학 갈래...', '흑... 너무해...'],
        faint:       ['보건실... 갈래...', '엄마... 나 조퇴...', '...(털썩)'],
        warning:     ['응...?'],
        suspicious:  ['방금 너지?!', '누가 던졌어?!'],
        relieved:    ['...뭐지?'],
        tattleFinger:['선생님!! 얘가 욕했어요!!'],   // 손가락 욕 하다 들켰을 때
        tattleThrow: ['선생님!! 얘가 던졌어요!!'],   // 던지다 들켰을 때
        tattleWater: ['선생님!! 얘가 물 뿌렸어요!!'], // 물총 쏘다 들켰을 때
        wet:         ['아 차가워!', '야! 물 뿌리지 마!']
      }
    },
    {
      id: 'lecture', name: '대학 강의실', bossName: '교수님',
      desc: '슬라이드 넘기며 강의 중인 교수님. 노트북 뒤에 숨어서 노려보세요.',
      bossPos: { x: 600, y: 430, scale: 1.0 },  // 배경 이미지의 바닥선(약 385)에 맞춤, 슬라이드 글씨를 덜 가리게 오른쪽
      pace: 110,                               // 자유 모드: 좌우로 왔다 갔다 하는 범위(px). 0이면 가만히
      music: { score: 'baroque', free: 'swing' },      // 이 맵의 기본 곡
      coverLine: 0.51,                          // 강의실 책상 윗면 높이 비율
      items: ['paper', 'pen', 'plane', 'report', 'calculator', 'mouse', 'energy', 'americano', 'cupnoodle', 'majorbook', 'umbrella', 'laptop'],
      env: [
        { id: 'projector', name: '빔프로젝터', verb: '눈에 쏘기', kind: 'beam', rect: [437, 28, 95, 44], from: [495, 49],
          pain: 10, points: 220, cd: 12, alert: 0.2,
          lines: ['으윽, 눈부셔! 빔 누가 건드렸나!', '앞이 안 보여! 출석 못 부르겠네!', '내 눈! 내 눈!'] },
        { id: 'mic', name: '교탁 마이크', verb: '날리기', kind: 'fly', fx: 'howl', snd: 'metal', force: 2,
          rect: [765, 203, 54, 58], patch: [[765, 202, 55, 58, '#ffe2c6']],
          pain: 12, points: 260, cd: 12, alert: 0.3,
          lines: ['아이고! 마이크가 날아다니네!', '삐이이익! 하울링...!', '마이크 테스트 아니라고!'] },
        { id: 'speaker', name: '강의실 스피커', verb: '음악 최대 볼륨', kind: 'blast', snd: 'music', rect: [738, 72, 40, 60], from: [758, 102],
          pain: 9, points: 200, cd: 10, alert: 0.25,
          lines: ['무슨 음악을 이렇게 크게 틀어!', '강의실이 클럽이냐!', '귀, 귀가...!'] }
      ],
      caughtAction: 'paper',
      paper: { title: '성적표', sub: '학번:                이름:', grade: 'F' },
      caughtResult: 'F 학점 받았다...',
      boss: { suit: '#5b5f66', tie: '#1f3a68', skin: '#efc39c', hair: 'perm', hairColor: '#a3a3a3', glasses: true },
      lines: {
        idle:        ['이 부분 시험에 나옵니다.', '출석 부르겠습니다.', '과제는 이번 주 금요일까지.'],
        nag:         ['이건 기본이라 설명 안 합니다.', '과제 분량 두 배로 늘립니다.', '전자출결 오류는 결석 처리합니다.',
                      '이 내용 기말에 다 나옵니다.', '질문은... 받지 않겠습니다.', '종강 전날 시험 봅니다.'],
        idle3:       ['흑... 안식년 신청해야지...', '학점... 다 A 줄게...'],
        faint:       ['오늘... 휴강...', '전원... A+...', '...(털썩)'],
        warning:     ['음...?'],
        suspicious:  ['방금 누구지?', '뒤에 학생, 뭐 하나?'],
        relieved:    ['...흠, 계속하겠습니다.'],
        finger:      ['자네 지금 뭐 하는 건가?!', '학점이 필요 없나 보군?!'],
        caught:      ['자네, 이리 와 보게!!!'],
        caughtPaper: ['자네는 F일세!!!', '재수강 확정!!!']
      }
    }
  ],

  // ---------------------------------------------------------
  // 던지는 물건
  //  force:  1=가벼움, 2=보통, 3=무거움(맞으면 크게 휘청)
  //  points: 점수 모드에서 맞혔을 때 기본 점수 (머리는 1.5배)
  //  cm:     실제 물건의 가장 긴 쪽 길이(cm). 화면 크기는 이 값으로 자동 계산 (아래 itemSize)
  //  fly:    날아가는 모양  spin 빙글빙글 / dart 쭉 곧게(펜, 분필) / flip 넘실넘실(책, 키보드)
  //                         lob 높이 포물선(화분, 공, 음료) / glide 하늘하늘(종이비행기)
  //                         propeller 프로펠러처럼 빠르게(자, 우산) / flutter 팔랑팔랑(포스트잇)
  //  fx:     맞았을 때 효과  splash 액체 튐+얼룩 / noodle 면발 / ice 얼음 / burst 펑 터짐(물풍선)
  //                         stick 몸에 붙음(포스트잇) / sheets 종이 흩날림 / keys 자판 튐 / spark 불꽃
  //                         shatter 화분 깨짐 / print 신발 자국 / bounce 나한테 튕겨 옴(배구공)
  //                         dust 분필 가루 / pencils 필기구 쏟아짐 / food 반찬 튐 / staples 심 튐
  //                         crumple 종이 부스러기 / ink 잉크 점 / stars 별이 더 많이 / none 없음
  //  snd:    부딪히는 소리 paper, plastic, metal, book, splash, slap, crash, ball, twang, click, soft, can
  // ---------------------------------------------------------
  items: {
    // --- 사무실 ---
    paper:     { name: '종이뭉치',   force: 1, points: 80,  cm: 9, fly: 'spin', fx: 'crumple', snd: 'paper' },
    pen:       { name: '볼펜',       force: 1, points: 80,  cm: 14, fly: 'dart', fx: 'ink', snd: 'plastic' },
    postit:    { name: '포스트잇',   force: 1, points: 80,  cm: 8, fly: 'flutter', fx: 'stick', snd: 'paper' },
    stapler:   { name: '스테이플러', force: 2, points: 120, cm: 16, fly: 'spin', fx: 'staples', snd: 'metal' },
    mouse:     { name: '마우스',     force: 2, points: 120, cm: 11, fly: 'spin', fx: 'spark', snd: 'plastic' },
    calculator:{ name: '계산기',     force: 2, points: 120, cm: 15, fly: 'spin', fx: 'keys', snd: 'plastic' },
    coffee:    { name: '커피컵',     force: 2, points: 130, cm: 12, splash: '#6b4226', fly: 'lob', fx: 'splash', snd: 'splash' },
    cupnoodle: { name: '컵라면',     force: 2, points: 130, cm: 11, splash: '#e8a33d', fly: 'lob', fx: 'noodle', snd: 'splash' },
    binder:    { name: '파일철',     force: 2, points: 130, cm: 31, fly: 'flip', fx: 'sheets', snd: 'book' },
    shoe:      { name: '구두',       force: 3, points: 150, cm: 27, fly: 'spin', fx: 'print', snd: 'slap' },
    plant:     { name: '화분',       force: 3, points: 170, cm: 32, splash: '#7a5230', fly: 'lob', fx: 'shatter', snd: 'crash' },
    keyboard:  { name: '키보드',     force: 3, points: 170, cm: 44, fly: 'flip', fx: 'keys', snd: 'plastic' },
    // --- 교실 / 옆자리 ---
    chalk:     { name: '분필',       force: 1, points: 80,  cm: 8, fly: 'dart', fx: 'dust', snd: 'click' },
    plane:     { name: '종이비행기', force: 1, points: 90,  cm: 24, fly: 'glide', fx: 'none', snd: 'paper' },
    triangle:  { name: '삼각자',     force: 1, points: 90,  cm: 24, fly: 'spin', fx: 'none', snd: 'plastic' },
    ruler:     { name: '30cm 자',    force: 1, points: 90,  cm: 31, fly: 'propeller', fx: 'none', snd: 'twang' },
    pencil:    { name: '연필',       force: 1, points: 80,  cm: 18, fly: 'dart', fx: 'none', snd: 'click' },
    rubber:    { name: '지우개',     force: 1, points: 80,  cm: 6, fly: 'spin', fx: 'dust', snd: 'soft' },
    eraser:    { name: '칠판지우개', force: 2, points: 120, cm: 15, splash: '#e8e8e8', fly: 'spin', fx: 'dust', snd: 'soft' },
    balloon:   { name: '물풍선',     force: 2, points: 130, cm: 15, splash: '#74c0fc', fly: 'lob', fx: 'burst', snd: 'splash' },
    milk:      { name: '우유팩',     force: 2, points: 120, cm: 10, splash: '#f8f9fa', fly: 'lob', fx: 'splash', snd: 'splash' },
    rollbook:  { name: '출석부',     force: 2, points: 120, cm: 30, fly: 'flip', fx: 'sheets', snd: 'book' },
    pencase:   { name: '필통',       force: 2, points: 130, cm: 21, fly: 'spin', fx: 'pencils', snd: 'soft' },
    ball:      { name: '배구공',     force: 2, points: 130, cm: 21, fly: 'lob', fx: 'bounce', snd: 'ball' },
    lunchbox:  { name: '도시락',     force: 3, points: 150, cm: 20, fly: 'lob', fx: 'food', snd: 'plastic' },
    slipper:   { name: '실내화',     force: 3, points: 150, cm: 26, fly: 'spin', fx: 'print', snd: 'slap' },
    textbook:  { name: '교과서',     force: 3, points: 160, cm: 26, fly: 'flip', fx: 'sheets', snd: 'book' },
    globe:     { name: '지구본',     force: 3, points: 170, cm: 36, fly: 'lob', fx: 'stars', snd: 'metal' },
    bag:       { name: '책가방',     force: 3, points: 160, cm: 42, fly: 'lob', fx: 'pencils', snd: 'soft' },
    // --- 대학 강의실 ---
    report:    { name: '레포트',     force: 1, points: 80,  cm: 30, fly: 'flip', fx: 'sheets', snd: 'paper' },
    energy:    { name: '에너지 드링크', force: 2, points: 120, cm: 14, splash: '#c0eb75', fly: 'spin', fx: 'splash', snd: 'can' },
    americano: { name: '아메리카노', force: 2, points: 130, cm: 17, splash: '#3b1f0e', fly: 'lob', fx: 'ice', snd: 'splash' },
    majorbook: { name: '전공책',     force: 3, points: 170, cm: 28, fly: 'flip', fx: 'sheets', snd: 'book' },
    umbrella:  { name: '우산',       force: 3, points: 160, cm: 50, fly: 'propeller', fx: 'none', snd: 'plastic' },
    laptop:    { name: '노트북',     force: 3, points: 180, cm: 33, fly: 'flip', fx: 'spark', snd: 'plastic' }
  },


  // 물건 크기 계산 (모든 물건 공통)
  //  - 상대에게 도착했을 때: cm × pxPerCm × 상대 배율 (너무 작으면 minPx)
  //  - 손에 들고 있을 때(가까이 있음): cm × handPxPerCm, handMin~handMax 사이
  //  - 이미지의 투명한 여백은 빼고 '실제로 그려진 부분'의 긴 쪽이 이 크기가 되게 맞춤
  itemSize: { pxPerCm: 3, minPx: 26, handPxPerCm: 5, handMin: 56, handMax: 170 },
  maxFloorItems: 30,         // 바닥에 떨어져 쌓이는 물건 최대 개수 (넘으면 오래된 것부터 사라짐)

  // 자유 모드: 멘탈(%) 깎이는 양과 기절
  //  멘탈 = 100 - 아픔. 아래 숫자만큼 멘탈이 깎이고, 가만히 두면 초당 recoverPerSec씩 회복.
  //  멘탈이 0%가 되면 기절 → 결과 화면 → 새 게임
  free: {
    pain: { heavy: 5, head: 4, body: 2.5, finger: 3, water: 0.5 },   // 무거운 물건 / 머리 / 몸 / 손가락 욕(2초마다) / 물총(0.2초마다)
    recoverPerSec: 1,        // 초당 멘탈 회복 (예전 4)
    recoverDelay: 2,         // 마지막으로 맞고 나서 이 시간(초)이 지나야 회복 시작 (계속 때리는 동안엔 회복 안 함)
    faintTime: 2.6           // 쓰러지는 연출을 보여 주는 시간(초). 그 뒤 결과 화면
  },

  // 콤보: 연달아 맞히면 콤보가 오르고, 콤보만큼 더 아프게(자유) / 점수 더 많이(점수 모드)
  //  window 초 안에 다음 명중이 없거나 빗나가면 끊김. 배율 = 1 + step × (콤보 - 1), 최대 max
  combo: { window: 1.6, scoreWindow: 4, step: 0.1, max: 2 },

  // 도전 과제: 달성하면 화면 위에 알림 + 처음 화면 '도전 과제'에 기록 (조건은 game.js 의 checkAch)
  achievements: [
    { id: 'firstKo',   name: '첫 K.O.',       desc: '아무 상대나 기절시키기' },
    { id: 'speedKo',   name: '스피드런',      desc: '20초 안에 기절시키기' },
    { id: 'allKo',     name: '순회 공연',     desc: '4개 맵의 상대를 모두 기절시키기' },
    { id: 'combo10',   name: '콤보 장인',     desc: '10콤보 달성' },
    { id: 'combo25',   name: '콤보의 신',     desc: '25콤보 달성' },
    { id: 'head20',    name: '저격수',        desc: '한 판에 머리 20번 맞히기' },
    { id: 'waterKo',   name: '물고문',        desc: '물총만 써서 기절시키기' },
    { id: 'fingerKo',  name: '정신 공격',     desc: '손가락 욕만 써서 기절시키기' },
    { id: 'allTools',  name: '만물상',        desc: '한 판에 모든 도구 한 번씩 써 보기' },
    { id: 'postit5',   name: '포스트잇 장인', desc: '상대 몸에 포스트잇 5장 붙이기' },
    { id: 'ballBack',  name: '자업자득',      desc: '튕겨 나온 배구공에 맞아 보기' },
    { id: 'pile30',    name: '난장판',        desc: '바닥에 물건 30개 쌓기' },
    { id: 'clean10',   name: '깔끔쟁이',      desc: '바닥 치우기 10번 (누적)' },
    { id: 'score3k',   name: '프로 땡땡이',   desc: '점수 모드 3,000점' },
    { id: 'score10k',  name: '전설의 직원',   desc: '점수 모드 10,000점' },
    { id: 'survive60', name: '투명 인간',     desc: '점수 모드에서 60초 버티기' },
    { id: 'envKo',     name: '사고였어요',    desc: '주변 사물로 마지막 한 방 날려 기절시키기' },
    { id: 'envAll',    name: '인테리어 활용', desc: '한 판에 그 맵의 주변 사물 모두 써 보기' }
  ],

  // 점수 모드 규칙
  score: {
    fingerPerSec: 30,        // 손가락 욕: 들키지 않고 버틴 1초당 점수
    waterPerHit: 6,          // 물총: 0.2초마다 맞을 때 점수 (오래 쏘면 상대가 눈치챔)
    headBonus: 1.5,          // 머리 명중 배율
    levelEvery: 15,          // 몇 초마다 난이도가 오르는지
    workTime:    [5, 9],     // 처음에 상사가 뒤돌아 일하는 시간 (초, 최소~최대) → 클수록 덜 돌아봄
    workTimeMin: [2.5, 4],   // 레벨이 올라도 이보다 짧아지지 않음
    hitAlertChance: [0.3, 0.55, 0.8],  // 맞혔을 때 눈치챌 확률 [가벼움, 보통, 무거움]
    missAlertChance: 0.2,    // 빗나가서 소리 났을 때 상사가 눈치챌 확률
    punchPoints: 200,        // 주먹: 맞혔을 때 기본 점수 (가까이 가서 때리는 거라 점수가 큼)
    punchAlertChance: 0.85   // 주먹: 맞혔을 때 눈치챌 확률 (거의 들킴)
  },

  // 배경 음악: 상사는 '반 마디'가 바뀌는 순간에만 돌아보기 시작함 → 음악을 들으면 타이밍을 알 수 있음
  music: {
    sneakyBpm: 112,          // 점수 모드 곡 빠르기 (1분에 몇 박자)
    bpmPerLevel: 5,          // 레벨이 오를 때마다 빨라지는 정도
    happyBpm: 132,           // 자유 모드 곡 빠르기
    fillBeats: 2,            // 돌아보기 몇 박자 전부터 "두구두구" 신호를 낼지
    // 곡 목록 (music.js 의 SONGS 이름). 게임 중 '곡 바꾸기' 버튼(N키)으로 이 순서대로 돌아감
    scoreSongs: ['sneaky', 'spy', 'baroque'],   // 점수 모드: 살금살금 / 첩보 작전 / 바로크 잠입
    freeSongs:  ['happy', 'chip', 'swing']      // 자유 모드: 쿵짝 행진 / 8비트 장난 / 스윙 재즈
  }
};
