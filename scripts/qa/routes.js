/** What a person would mean to do on each stretch of road. Used by hand.js; see src/game/world/roads/ for the roads. */
const bells = (...list) => list.map(([x, y]) => ({ x, y }));
const saw = (wheel) => ({ wheel });
const ledge = (x, y, needs) => ({ x, y, ledge: true, needs });
const floor = (x, y, more) => ({ x, y, drum: true, ...more });

/** Somewhere to land and wait to be thrown. */
const string = (x, y, needs) => ({ x, y, string: true, needs });
/** A page, once it has its card side up. */
const page = (i, x, y) => ({ x, y, ledge: true, lands: 170, go: (g) => !g.hazards.ofKind("page")[i].thorny });
/** Off the back of a pair of shears, going when they turn amber. */
const back = (i, x, y) => ({ x, y, back: i, go: (g) => beat(g, i) > 1.2 && beat(g, i) < 2.15 });
/** And between them, going while they open. */
const jaws = (i, x, y) => ({ x, y, go: (g) => beat(g, i) > 2.75 || beat(g, i) < 0.8 });
const beat = (g, i) => (g.arena.t + (g.hazards.ofKind("shears")[i].def.phase ?? 0)) % 3.02;
const lure = (i, x, y) => ({ lure: i, x, y });

window.ROUTES = {
  up: [
    [...bells([500, 650], [640, 540], [500, 430], [360, 320], [480, 210], [620, 110]), ledge(480, 20, "up0")],
    [
      string(420, -90),
      ...bells([420, -290]),
      string(670, -400),
      ...bells([670, -610]),
      string(710, -740),
      ...bells([290, -800], [430, -895]),
      ledge(440, -1000, "up1"),
    ],
    [
      ...bells([640, -1090], [755, -1180], [780, -1290], [740, -1395], [590, -1470], [430, -1530], [285, -1575]),
      string(230, -1680, "up2"),
      ledge(450, -2100),
    ],
    [...bells([620, -2190]), saw(0), ...bells([620, -2400]), saw(1), ...bells([620, -2610]), ledge(470, -2710, "up3")],
    [...bells([640, -2810], [780, -2900], [800, -3005], [700, -3100], [590, -3200], [450, -3290]), ledge(320, -3390, "up4")],
    [
      ...bells([480, -3510]),
      page(0, 720, -3590),
      ...bells([620, -3715]),
      page(1, 280, -3800),
      ...bells([380, -3925]),
      page(2, 720, -4010),
      ...bells([620, -4135]),
      page(3, 280, -4220),
      ...bells([380, -4345]),
      ledge(300, -4490, "up5"),
    ],
    [
      ...bells([440, -4580], [590, -4670], [700, -4765], [580, -4865]).map((q) => ({ ...q, beads: true })),
      string(440, -4910, "up6"),
      { x: 500, y: -5500 },
    ],
  ],
  right: [
    [...bells([1060, 780], [1220, 760], [1385, 780], [1550, 760], [1710, 780]), ledge(1850, 800, "right0")],
    [
      ...bells([2020, 710]),
      string(2200, 750),
      ...bells([2590, 740]),
      string(2770, 725),
      string(3290, 710),
      ...bells([3690, 740], [3870, 760]),
      ledge(4060, 800, "right1"),
    ],
    [...bells([4260, 710], [4450, 690], [4600, 590]), { wheel: 0, needs: "right2" }, ledge(5120, 800)],
    [
      ...bells([5360, 740]),
      back(0, 5590, 770),
      ...bells([5840, 700]),
      jaws(1, 6030, 780),
      ...bells([6230, 740]),
      ledge(6390, 800, "right3"),
    ],
    [...bells([6620, 760], [6830, 780], [7040, 770]), string(7280, 750, "right4"), { x: 7750, y: 740 }],
  ],
  down: [
    [
      { x: 780, y: 1300, drop: true },
      floor(200, 1352, { jumpAt: 600 }),
      { x: 260, y: 1600 },
      { x: 260, y: 1720, drop: true },
      floor(800, 1772, { jumpAt: 400 }),
      { x: 740, y: 2020 },
      { x: 740, y: 2140, drop: true },
      saw(0),
      { x: 200, y: 2300, drop: true, jumpAt: 760, needs: "down0" },
      ledge(190, 2480),
    ],
    [{ x: 420, y: 2800, drop: true, jumpAt: 300 }, lure(0, 420, 2880), lure(1, 500, 3290), lure(2, 300, 3760), ledge(260, 3950)],
    [{ x: 500, y: 4120, drop: true, jumpAt: 400 }, floor(420, 4380), floor(380, 4640), floor(620, 4900), ledge(500, 5060)],
    [
      { x: 660, y: 5200, drop: true },
      ...bells([610, 5370], [390, 5470], [610, 5570], [390, 5670], [610, 5770], [390, 5870], [610, 5970], [390, 6070]),
      { x: 500, y: 6620, drop: true },
    ],
  ],
};
