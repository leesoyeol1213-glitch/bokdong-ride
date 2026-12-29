// 1장 충주: 스테이지 5개. 결승선은 length - 100. 대사는 story.js에 있다.
// theme: orchard | paddy | village | forest | descent | goal,  time: 하늘 시간대 0(아침) ~ 1(노을)
// dark: 다크가 아주 가끔 서 있는 자리(장애물에서 먼 곳)
// mission.type: nohit | time | perfects | near | smashes | bestCombo
export const CHAPTER = { id: 'chungju', name: '1장 충주', goal: '탄금대' };

export const STAGES = [
  {
    id: 'c1', name: '사과 과수원길', length: 900, par: 52, perfectPar: 3, time: [0, 0.2],
    mission: { type: 'nohit', text: '한 번도 부딪히지 않기' },
    sections: [{ s: 0, id: 'orchard', name: '사과 과수원길' }],
    knots: [[-80, 0], [0, 0], [150, 0], [205, 5], [260, 0], [330, 0], [385, 6], [450, 0], [510, 3], [560, -2], [640, -2], [690, 3], [750, -3], [1020, -3]],
    bends: [[0, 0], [200, 0.003], [420, -0.003], [650, 0.0025], [800, 0], [1020, 0]],
    ramps: [], gaps: [[590, 596]], checkpoints: [0, 430],
    obstacles: [['rock', 110], ['rock', 165], ['hay', 290], ['rock', 350], ['rock', 425], ['hay', 485], ['puddle', 560], ['rock', 640], ['hay', 672], ['rock', 765]],
    dark: 525, npcs: [{ s: 60, id: 'ky' }, { s: 400, id: 'hm' }, { s: 715, id: 'rk' }],
    hints: [{ s: 78, id: 'jump' }, { s: 262, id: 'double' }],
  },
  {
    id: 'c2', name: '황금 논길', length: 1000, par: 58, perfectPar: 4, time: [0.2, 0.4],
    mission: { type: 'perfects', n: 5, text: '퍼펙트 착지 5번' },
    sections: [{ s: 0, id: 'paddy', name: '황금 논길' }],
    knots: [[-80, 0], [0, 0], [110, 0], [170, 5], [235, -1], [330, -1], [390, 4], [450, -2], [560, -2], [620, 5], [690, -3], [780, -3], [830, 1], [890, -4], [1120, -4]],
    bends: [[0, 0], [150, -0.003], [400, 0.003], [650, -0.0025], [850, 0], [1120, 0]],
    ramps: [{ s: 286, len: 9, h: 2 }, { s: 516, len: 9, h: 2.2 }, { s: 734, len: 9, h: 2.2 }],
    gaps: [[90, 96], [296, 309], [473, 480], [526, 541], [744, 760]], checkpoints: [0, 455],
    obstacles: [['rock', 130], ['hay', 250], ['tractor', 345], ['puddle', 375], ['rock', 440], ['tractor', 575], ['hay', 610], ['puddle', 700], ['rock', 715], ['tractor', 790], ['hay', 868]],
    dark: 645, npcs: [{ s: 55, id: 'gu' }, { s: 460, id: 'at' }],
    hints: [{ s: 176, id: 'perfect' }],
  },
  {
    id: 'c3', name: '한옥마을 추격전', length: 1050, par: 62, perfectPar: 3, time: [0.4, 0.55],
    mission: { type: 'near', n: 5, text: '아슬아슬하게 피하기 5번' },
    sections: [{ s: 0, id: 'village', name: '한옥마을' }],
    knots: [[-80, 0], [0, 0], [140, 0], [195, 4], [250, 0], [360, 0], [420, 5], [490, -1], [600, -1], [655, 4], [720, -2], [820, -2], [870, 2], [930, -2], [1170, -2]],
    bends: [[0, 0], [150, 0.0035], [380, -0.004], [600, 0.004], [800, -0.002], [930, 0], [1170, 0]],
    ramps: [{ s: 555, len: 9, h: 2 }], gaps: [[565, 577]], checkpoints: [0, 330],
    obstacles: [['banner', 90], ['jars', 130], ['banner', 215], ['jars', 270], ['banner', 312], ['jars', 385], ['banner', 440], ['jars', 510], ['banner', 536], ['jars', 610], ['banner', 645], ['jars', 740], ['banner', 775], ['jars', 805], ['hay', 850], ['banner', 905]],
    dark: 870, npcs: [{ s: 45, id: 'chef' }, { s: 345, id: 'ly' }, { s: 690, id: 'ky' }],
    hints: [{ s: 62, id: 'crouch' }],
    dog: { s: 350, end: 800, lead: 20 },
  },
  {
    id: 'c4', name: '계명산 고갯길', length: 1050, par: 68, perfectPar: 3, time: [0.55, 0.72],
    mission: { type: 'time', n: 60, text: '60초 안에 넘기' },
    sections: [{ s: 0, id: 'forest', name: '계명산 고갯길' }],
    knots: [[-80, 0], [0, 0], [90, 6], [150, 10], [210, 7], [290, 18], [350, 21], [410, 16], [500, 30], [560, 33], [620, 27], [700, 38], [770, 44], [830, 38], [900, 47], [960, 50], [1170, 50]],
    bends: [[0, 0], [120, 0.005], [300, -0.006], [500, 0.006], [700, -0.005], [880, 0.003], [960, 0], [1170, 0]],
    ramps: [{ s: 588, len: 9, h: 1.8 }], gaps: [[180, 186], [380, 387], [598, 612], [800, 808]], checkpoints: [0, 450],
    obstacles: [['branch', 60], ['rock', 115], ['branch', 150], ['rock', 235], ['branch', 275], ['rock', 325], ['branch', 355], ['rock', 440], ['branch', 475], ['rock', 510], ['rock', 545], ['branch', 640], ['hay', 675], ['rock', 725], ['branch', 765], ['rock', 850], ['branch', 890], ['rock', 925]],
    dark: 870, npcs: [{ s: 40, id: 'monk' }, { s: 460, id: 'tk' }, { s: 700, id: 'mc' }],
    hints: [],
  },
  {
    id: 'c5', name: '충주호 대내리막', length: 1450, par: 66, perfectPar: 7, time: [0.75, 1],
    mission: { type: 'perfects', n: 13, text: '퍼펙트 착지 13번' },
    sections: [{ s: 0, id: 'descent', name: '충주호 대내리막' }, { s: 1130, id: 'goal', name: '탄금대' }],
    knots: [[-80, 95], [0, 95], [60, 95], [130, 78], [170, 81], [240, 62], [285, 65], [360, 47], [400, 50], [480, 34], [520, 37], [600, 22], [640, 25], [720, 11], [760, 14], [840, 3], [880, 6], [960, -4], [1010, -3], [1070, -8], [1570, -8]],
    bends: [[0, 0], [150, 0.004], [350, -0.0045], [560, 0.0045], [780, -0.004], [980, 0.003], [1130, 0], [1570, 0]],
    ramps: [{ s: 47, len: 10, h: 2.2 }, { s: 393, len: 9, h: 2.2 }, { s: 633, len: 9, h: 2.4 }, { s: 994, len: 10, h: 2.6 }],
    gaps: [[57, 66], [402, 420], [642, 662], [1004, 1028]], checkpoints: [0, 490, 890],
    obstacles: [['rock', 155], ['branch', 200], ['rock', 270], ['hay', 330], ['branch', 460], ['rock', 505], ['rock', 575], ['branch', 700], ['hay', 745], ['rock', 820], ['branch', 868], ['rock', 965], ['rock', 1065], ['hay', 1110], ['jars', 1160], ['banner', 1210], ['tractor', 1265]],
    dark: 930, npcs: [{ s: 30, id: 'monk' }, { s: 1290, id: 'ky' }],
    hints: [{ s: 85, id: 'dive' }],
  },
];
