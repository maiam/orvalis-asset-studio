// Original geometric constructions for Orvalis Asset Studio, 2026-11-29.
// No external icon paths or font outlines are inputs to this module. Apache-2.0.
const svgpath = require("svgpath");
const poly = (points, hole = false) => {
  const area = points.reduce((s, p, i) => {
    const q = points[(i + 1) % points.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0);
  if (area < 0 !== hole) points = [...points].reverse();
  // Trigonometric results can differ in the last bits across CPU architectures.
  // Fixed decimal precision keeps the editable SVG source portable.
  return "M" + points.map((p) => p.map((n) => Number(n.toFixed(10))).join(" ")).join("L") + "Z";
};
const rect = (x, y, w, h, hole = false) =>
  poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h]
    ],
    hole
  );
const circle = (x, y, r, hole = false) =>
  `M${x - r} ${y}a${r} ${r} 0 1 ${hole ? 0 : 1} ${r * 2} 0a${r} ${r} 0 1 ${hole ? 0 : 1} ${-r * 2} 0Z`;
const ring = (x, y, r, w = 2) => circle(x, y, r) + circle(x, y, r - w, true);
const box = (x, y, w, h, t = 2) =>
  rect(x, y, w, h) + rect(x + t, y + t, w - t * 2, h - t * 2, true);
const line = (x, y, X, Y, w = 2) => {
  let d = Math.hypot(X - x, Y - y),
    a = ((-(Y - y) / d) * w) / 2,
    b = (((X - x) / d) * w) / 2;
  return poly([
    [x + a, y + b],
    [X + a, Y + b],
    [X - a, Y - b],
    [x - a, y - b]
  ]);
};
const transform = (d, m) => svgpath(d).matrix(m).toString();
const flip = (d) => transform(d, [-1, 0, 0, 1, 24, 0]);
const turn = (d) => transform(d, [0, 1, -1, 0, 24, 0]);
const up = poly([
  [12, 2],
  [4, 10],
  [9, 10],
  [9, 22],
  [15, 22],
  [15, 10],
  [20, 10]
]);
const down = transform(up, [1, 0, 0, -1, 0, 24]);
const pen =
  poly([
    [4, 16],
    [15, 5],
    [20, 10],
    [9, 21],
    [3, 22]
  ]) +
  poly([
    [17, 3],
    [19, 1],
    [24, 6],
    [22, 8]
  ]);
const rotate =
  "M9 2L1 8L9 14V10H13C17 10 20 13 20 16C20 19 17 21 14 21H11V24H14C20 24 24 21 24 16C24 10 19 6 13 6H9Z";
const trash =
  rect(4, 5, 16, 2) +
  rect(9, 2, 6, 2) +
  poly([
    [6, 9],
    [18, 9],
    [17, 22],
    [7, 22]
  ]) +
  rect(10, 11, 1, 8, true) +
  rect(13, 11, 1, 8, true);
const merge =
  box(2, 2, 12, 7, 1.5) +
  box(10, 7, 12, 7, 1.5) +
  rect(10.5, 15, 3, 4) +
  poly([
    [7, 18],
    [17, 18],
    [12, 23]
  ]);
const eye =
  poly([
    [1, 12],
    [5, 6],
    [12, 3],
    [19, 6],
    [23, 12],
    [19, 18],
    [12, 21],
    [5, 18]
  ]) +
  circle(12, 12, 6, true) +
  circle(12, 12, 3);
const onion =
  poly([
    [12, 1],
    [16, 5],
    [20, 11],
    [21, 16],
    [18, 21],
    [12, 24],
    [6, 21],
    [3, 16],
    [4, 11],
    [8, 5]
  ]) +
  circle(12, 15, 6, true) +
  circle(12, 15, 4) +
  circle(12, 15, 2, true);
let gear = [];
for (let i = 0; i < 32; i++) {
  let a = (i * Math.PI) / 16,
    r = i % 4 === 1 || i % 4 === 2 ? 11 : 8.5;
  gear.push([12 + Math.cos(a) * r, 12 + Math.sin(a) * r]);
}
const clone = box(3, 3, 13, 13, 2) + box(9, 9, 13, 13, 2);
const grid =
  box(2, 2, 20, 20, 2) +
  rect(8, 4, 2, 16) +
  rect(14, 4, 2, 16) +
  rect(4, 8, 16, 2) +
  rect(4, 14, 16, 2);
const popup =
  box(2, 8, 14, 14, 2) +
  poly([
    [12, 2],
    [22, 2],
    [22, 12],
    [19, 12],
    [19, 7],
    [11, 15],
    [9, 13],
    [17, 5],
    [12, 5]
  ]);
let keyboard = box(1, 1, 30, 16, 1.5);
for (let y = 4; y < 12; y += 4)
  for (let x = 4; x < 29; x += 5) keyboard += rect(x, y, 3, 2);
keyboard += rect(8, 13, 16, 2);
let dashed = "";
for (let a = 3; a < 21; a += 6)
  dashed +=
    rect(a, 2, 4, 2) + rect(a, 20, 4, 2) + rect(2, a, 2, 4) + rect(20, a, 2, 4);
const move = poly([
  [12, 1],
  [8, 5],
  [10.5, 5],
  [10.5, 10.5],
  [5, 10.5],
  [5, 8],
  [1, 12],
  [5, 16],
  [5, 13.5],
  [10.5, 13.5],
  [10.5, 19],
  [8, 19],
  [12, 23],
  [16, 19],
  [13.5, 19],
  [13.5, 13.5],
  [19, 13.5],
  [19, 16],
  [23, 12],
  [19, 8],
  [19, 10.5],
  [13.5, 10.5],
  [13.5, 5],
  [16, 5]
]);
const swap =
  poly([
    [3, 3],
    [15, 3],
    [15, 1],
    [22, 6],
    [15, 11],
    [15, 8],
    [3, 8]
  ]) +
  poly([
    [21, 21],
    [9, 21],
    [9, 23],
    [2, 18],
    [9, 13],
    [9, 16],
    [21, 16]
  ]);
const folder =
  poly([
    [2, 5],
    [9, 5],
    [12, 8],
    [22, 8],
    [22, 12],
    [6, 12],
    [3, 22],
    [2, 22]
  ]) +
  poly([
    [7, 14],
    [24, 14],
    [20, 23],
    [4, 23]
  ]);
const bucket =
  poly([
    [3, 11],
    [11, 3],
    [20, 12],
    [12, 20]
  ]) +
  poly(
    [
      [6, 11],
      [11, 6],
      [16, 11]
    ],
    true
  ) +
  poly([
    [20, 15],
    [23, 20],
    [22, 23],
    [19, 23],
    [18, 20]
  ]);
const backup =
  ring(12, 13, 9, 2) +
  rect(11, 7, 2, 7) +
  line(12, 13, 17, 16, 2) +
  poly([
    [3, 1],
    [3, 8],
    [10, 8]
  ]);
const D = {
  eye,
  onion,
  download:
    rect(10, 2, 4, 12) +
    poly([
      [6, 11],
      [18, 11],
      [12, 18]
    ]) +
    poly([
      [3, 16],
      [6, 16],
      [6, 21],
      [18, 21],
      [18, 16],
      [21, 16],
      [21, 24],
      [3, 24]
    ]),
  rotateleft: rotate,
  rotateright: flip(rotate),
  fliph:
    poly([
      [2, 5],
      [10, 12],
      [2, 19]
    ]) +
    poly([
      [22, 5],
      [14, 12],
      [22, 19]
    ]) +
    rect(11, 2, 2, 20),
  flipv: turn(
    poly([
      [2, 5],
      [10, 12],
      [2, 19]
    ]) +
      poly([
        [22, 5],
        [14, 12],
        [22, 19]
      ]) +
      rect(11, 2, 2, 20)
  ),
  trashplain: trash,
  trash,
  merge,
  pencil: pen,
  close: line(4, 4, 20, 20, 3) + line(4, 20, 20, 4, 3),
  minus: rect(3, 10.5, 18, 3),
  plus: rect(3, 10.5, 18, 3) + rect(10.5, 3, 3, 18),
  "arrow-up-fat": up,
  "arrow-down-fat": down,
  "arrow-up-thin":
    line(12, 3, 12, 22, 2) + line(12, 3, 5, 10, 2) + line(12, 3, 19, 10, 2),
  "arrow-down-thin":
    line(12, 2, 12, 21, 2) + line(12, 21, 5, 14, 2) + line(12, 21, 19, 14, 2),
  backup,
  keyboard,
  swap,
  warning:
    poly([
      [12, 1],
      [24, 23],
      [0, 23]
    ]) +
    rect(11, 7, 2, 8, true) +
    circle(12, 19, 1, true),
  move,
  clone,
  grid,
  popup,
  folder,
  gear: poly(gear) + circle(12, 12, 3, true),
  resize:
    poly([
      [2, 2],
      [10, 2],
      [10, 5],
      [7, 5],
      [11, 9],
      [9, 11],
      [5, 7],
      [5, 10],
      [2, 10]
    ]) +
    poly([
      [22, 22],
      [14, 22],
      [14, 19],
      [17, 19],
      [13, 15],
      [15, 13],
      [19, 17],
      [19, 14],
      [22, 14]
    ]),
  save:
    poly([
      [3, 2],
      [18, 2],
      [22, 6],
      [22, 23],
      [2, 23],
      [2, 2]
    ]) +
    rect(6, 3, 10, 6, true) +
    rect(6, 14, 12, 9, true) +
    rect(13, 3, 2, 5),
  circle: ring(12, 12, 9, 2),
  rectangle: box(3, 4, 18, 16, 2),
  stroke: line(3, 21, 21, 3, 2.5) + circle(3, 21, 2) + circle(21, 3, 2),
  pen,
  colorpicker:
    poly([
      [16, 1],
      [23, 8],
      [20, 11],
      [18, 9],
      [7, 20],
      [1, 23],
      [4, 17],
      [15, 6],
      [13, 4]
    ]) +
    poly(
      [
        [7, 16],
        [15, 8],
        [17, 10],
        [9, 18]
      ],
      true
    ),
  colorswap: swap,
  dithering: Array.from({ length: 6 }, (_, y) =>
    Array.from({ length: 6 }, (_, x) =>
      (x + y) % 2 ? rect(2 + x * 3.4, 2 + y * 3.4, 3.4, 3.4) : ""
    ).join("")
  ).join(""),
  eraser:
    poly([
      [2, 15],
      [10, 7],
      [16, 13],
      [8, 21]
    ]) +
    poly([
      [12, 5],
      [16, 1],
      [23, 8],
      [18, 13]
    ]) +
    rect(7, 21, 15, 2),
  lasso:
    "M3 10C3 3 21 3 21 10C21 16 10 17 6 13C1 11 2 20 10 23L11 21C5 19 4 16 7 16C15 20 24 15 24 10C24 0 0 0 0 10Z",
  lighten: poly([
    [12, 1],
    [14, 9],
    [23, 12],
    [14, 14],
    [12, 23],
    [9, 14],
    [1, 12],
    [9, 9]
  ]),
  "rectangle-select": dashed,
  "shape-select":
    dashed +
    poly([
      [11, 7],
      [19, 11],
      [15, 19],
      [7, 16]
    ]),
  "mirror-pen":
    transform(pen, [0.65, 0, 0, 0.65, -1, 7]) +
    transform(pen, [-0.65, 0, 0, 0.65, 25, 7]) +
    rect(11, 1, 2, 5) +
    rect(11, 8, 2, 5) +
    rect(11, 15, 2, 8),
  bucket,
  center:
    box(6, 6, 12, 12, 2) +
    rect(11, 0, 2, 5) +
    rect(11, 19, 2, 5) +
    rect(0, 11, 5, 2) +
    rect(19, 11, 5, 2),
  crop:
    poly([
      [5, 1],
      [8, 1],
      [8, 16],
      [23, 16],
      [23, 19],
      [5, 19]
    ]) +
    poly([
      [1, 5],
      [19, 5],
      [19, 23],
      [16, 23],
      [16, 8],
      [1, 8]
    ]),
  flip:
    poly([
      [2, 4],
      [10, 12],
      [2, 20]
    ]) +
    poly([
      [22, 4],
      [14, 12],
      [22, 20]
    ]) +
    rect(11, 2, 2, 5) +
    rect(11, 10, 2, 5) +
    rect(11, 18, 2, 5),
  rotate
};
module.exports = D;
