/** What a person would mean to do on each stretch of road. Used by hand.js; see path.ts for the roads. */
const bells = (...list) => list.map(([x, y]) => ({ x, y }));
const saw = (wheel) => ({ wheel });
const ledge = (x, y, needs) => ({ x, y, ledge: true, needs });
const floor = (x, y, more) => ({ x, y, drum: true, ...more });
const when = (needs, list) => list.map((q) => ({ ...q, needs }));

window.ROUTES = {
  up: [
    [...bells([500, 650], [640, 540], [500, 430], [360, 320], [480, 210], [620, 110]), ledge(480, 20, "up0")],
    [...bells([640, -70], [770, -170], [780, -280], [740, -390], [590, -455], [430, -510], [260, -560]), ...when("up1", bells([200, -665], [220, -775], [220, -880], [310, -980])), ledge(450, -1080)],
    [...bells([620, -1170]), saw(0), ...bells([620, -1380]), saw(1), ...bells([620, -1590]), ledge(470, -1690, "up2")],
    [...bells([640, -1790], [780, -1880], [800, -1985], [700, -2080], [590, -2180], [450, -2270]), ledge(320, -2370, "up3")],
    [
      ...bells([440, -2460], [590, -2550], [700, -2645], [580, -2745]).map((q) => ({ ...q, beads: true })),
      ...when("up4", bells([440, -2835], [330, -2925], [440, -3010], [570, -3080])),
      { x: 540, y: -3400 },
    ],
  ],
  right: [
    [...bells([1060, 780], [1220, 760], [1385, 780], [1550, 760], [1710, 780]), ledge(1850, 800, "right0")],
    [...bells([2050, 710], [2240, 690], [2390, 590]), { wheel: 0, needs: "right1" }, ...bells([2790, 720]), ledge(2980, 800)],
    [...bells([3200, 760]), { orbs: true, until: 3600 }, ...bells([3700, 770]), ...when("right2", bells([3880, 740], [4060, 760])), { x: 4300, y: 740 }],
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
    [{ x: 500, y: 2700, drop: true, jumpAt: 300 }, floor(420, 2960), floor(380, 3220), floor(620, 3480), ledge(500, 3640)],
    [{ x: 660, y: 3780, drop: true }, ...bells([610, 3950], [390, 4050], [610, 4150], [390, 4250], [610, 4350], [390, 4450], [610, 4550], [390, 4650]), { x: 500, y: 5200, drop: true }],
  ],
};
