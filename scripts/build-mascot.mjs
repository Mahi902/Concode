/**
 * Draws Conny the red fox, one SVG per emotion, into public/mascot/.
 *
 *   npm run mascot
 *
 * Every emotion shares the same body/head and only swaps eyes, brows, mouth and
 * extras, so the whole set stays consistent. To change Conny's look, edit the
 * COLORS or the shapes below and re-run. To replace an emotion with hand-made art,
 * just overwrite public/mascot/conny-<emotion>.svg (or drop a .png next to it and
 * delete the .svg).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = new URL("../public/mascot/", import.meta.url);

const C = {
  fur: "#E8552B",
  cream: "#FFF4E6",
  ink: "#2A1710",
  ear: "#3B2019",
  pink: "#FF8FA3",
  red: "#FF4D6D",
  blue: "#6EC1FF",
  gold: "#FFC93C",
  tongue: "#FF6B81",
  white: "#FFFFFF",
};

const OUTLINE = `stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const LINE = (w = 4.5) => `fill="none" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

/* ---------- fixed shapes ---------- */
const TAIL = "M128 168 C186 182 206 124 172 80 C168 108 152 128 122 140 Z";
const BODY = "M58 200 C58 152 74 136 100 136 C126 136 142 152 142 200 Z";
const CHEST = "M84 200 C84 168 92 146 100 140 C108 146 116 168 116 200 Z";
const HEAD = "M36 88 C36 58 66 46 100 46 C134 46 164 58 164 88 C164 114 140 142 100 152 C60 142 36 114 36 88 Z";
const CHEEK_L = "M30 96 C60 96 84 118 100 156 L30 156 Z";
const CHEEK_R = "M170 96 C140 96 116 118 100 156 L170 156 Z";

const EYE_L = 72;
const EYE_R = 128;
const EYE_Y = 88;

/* ---------- body parts ---------- */
const tail = () => `
  <clipPath id="tailClip"><path d="${TAIL}"/></clipPath>
  <path d="${TAIL}" fill="${C.fur}"/>
  <circle cx="184" cy="86" r="26" fill="${C.cream}" clip-path="url(#tailClip)"/>
  <path d="${TAIL}" fill="none" ${OUTLINE}/>`;

const body = () => `
  <clipPath id="bodyClip"><path d="${BODY}"/></clipPath>
  <path d="${BODY}" fill="${C.fur}"/>
  <path d="${CHEST}" fill="${C.cream}" clip-path="url(#bodyClip)"/>
  <path d="${BODY}" fill="none" ${OUTLINE}/>`;

const ears = (rotL = 0, rotR = 0) => `
  <g transform="rotate(${rotL} 62 66)">
    <path d="M44 74 L38 14 L88 52 Z" fill="${C.fur}" ${OUTLINE}/>
    <path d="M53 58 L49 31 L73 50 Z" fill="${C.ear}"/>
  </g>
  <g transform="rotate(${rotR} 138 66)">
    <path d="M156 74 L162 14 L112 52 Z" fill="${C.fur}" ${OUTLINE}/>
    <path d="M147 58 L151 31 L127 50 Z" fill="${C.ear}"/>
  </g>`;

const head = () => `
  <clipPath id="headClip"><path d="${HEAD}"/></clipPath>
  <path d="${HEAD}" fill="${C.fur}"/>
  <path d="${CHEEK_L}" fill="${C.cream}" clip-path="url(#headClip)"/>
  <path d="${CHEEK_R}" fill="${C.cream}" clip-path="url(#headClip)"/>
  <path d="${HEAD}" fill="none" ${OUTLINE}/>`;

const nose = () => `
  <ellipse cx="100" cy="121" rx="8" ry="5.5" fill="${C.ink}"/>
  <ellipse cx="97.5" cy="119" rx="2.6" ry="1.5" fill="${C.white}" opacity=".7"/>`;

/* ---------- eyes ---------- */
const eye = {
  open: (x, y = EYE_Y, r = 1) => `
    <ellipse cx="${x}" cy="${y}" rx="${8 * r}" ry="${10 * r}" fill="${C.ink}"/>
    <circle cx="${x + 2.5}" cy="${y - 3.5}" r="3" fill="${C.white}"/>
    <circle cx="${x - 2.5}" cy="${y + 4}" r="1.5" fill="${C.white}" opacity=".8"/>`,
  shine: (x, y = EYE_Y) => `
    <ellipse cx="${x}" cy="${y}" rx="9.5" ry="11.5" fill="${C.ink}"/>
    <circle cx="${x + 3}" cy="${y - 4.5}" r="4.2" fill="${C.white}"/>
    <circle cx="${x - 3.5}" cy="${y + 4.5}" r="2.2" fill="${C.white}"/>`,
  happy: (x, y = EYE_Y) => `<path d="M${x - 9} ${y + 4} Q${x} ${y - 12} ${x + 9} ${y + 4}" ${LINE(4.8)}/>`,
  closed: (x, y = EYE_Y) => `<path d="M${x - 9} ${y - 1} Q${x} ${y + 9} ${x + 9} ${y - 1}" ${LINE(4.5)}/>`,
  wide: (x, y = EYE_Y, dx = 0, dy = 0, pupil = 4.5) => `
    <ellipse cx="${x}" cy="${y}" rx="11" ry="13" fill="${C.white}" stroke="${C.ink}" stroke-width="3"/>
    <circle cx="${x + dx}" cy="${y + dy}" r="${pupil}" fill="${C.ink}"/>
    <circle cx="${x + dx + 1.5}" cy="${y + dy - 1.5}" r="1.4" fill="${C.white}"/>`,
  heart: (x, y = EYE_Y) => `
    <path transform="translate(${x} ${y - 1}) scale(1.15)" d="M0 8 C-14 -2 -10 -14 0 -7 C10 -14 14 -2 0 8 Z"
      fill="${C.red}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`,
  squint: (x, y = EYE_Y, side = "L") => {
    const s = side === "L" ? 1 : -1;
    return `<path d="M${x - 8 * s} ${y - 7} L${x + 7 * s} ${y} L${x - 8 * s} ${y + 7}" ${LINE(4.5)}/>`;
  },
  watery: (x, y = EYE_Y) => `
    <ellipse cx="${x}" cy="${y}" rx="9.5" ry="11" fill="${C.ink}"/>
    <circle cx="${x + 2.5}" cy="${y - 3.5}" r="4.5" fill="${C.white}"/>
    <circle cx="${x - 3}" cy="${y + 4}" r="2.5" fill="${C.white}" opacity=".9"/>`,
};

/* ---------- brows ---------- */
const brow = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" ${LINE(4.5)}/>`;
const BROWS = {
  none: "",
  raised: brow(60, 66, 84, 64) + brow(116, 64, 140, 66),
  excited: brow(60, 68, 84, 64) + brow(116, 64, 140, 68),
  determined: brow(58, 68, 84, 76) + brow(142, 68, 116, 76),
  worried: brow(58, 78, 84, 68) + brow(142, 78, 116, 68),
  curious: brow(60, 74, 82, 74) + brow(118, 62, 140, 58),
  thinking: brow(60, 74, 82, 72) + brow(118, 64, 140, 68),
};

/* ---------- mouths (nose bottom is y ~ 126) ---------- */
const stem = `<path d="M100 126 L100 131" ${LINE(3.5)}/>`;
const MOUTH = {
  cat: stem + `<path d="M85 130 Q92 140 100 131 Q108 140 115 130" ${LINE(4)}/>`,
  grin: `
    <path d="M86 130 Q100 134 114 130 Q112 147 100 147 Q88 147 86 130 Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M93 143 Q100 135 107 143 Q100 148 93 143 Z" fill="${C.tongue}"/>`,
  smile: stem + `<path d="M86 132 Q100 146 114 132" ${LINE(4.5)}/>`,
  smirk: stem + `<path d="M88 135 Q102 144 116 128" ${LINE(4.5)}/>`,
  small: stem + `<path d="M92 134 Q100 141 108 134" ${LINE(4)}/>`,
  tongue: `
    <path d="M86 130 Q100 140 114 130" ${LINE(4.5)}/>
    <path d="M93 136 Q93 150 100 150 Q107 150 107 136 Z" fill="${C.tongue}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M100 137 L100 146" ${LINE(2)}/>` ,
  o: stem + `<ellipse cx="100" cy="139" rx="6" ry="8" fill="${C.ink}"/><ellipse cx="100" cy="142" rx="3.2" ry="3.5" fill="${C.tongue}"/>`,
  tiny: stem + `<ellipse cx="100" cy="137" rx="3.5" ry="4" fill="${C.ink}"/>`,
  frown: stem + `<path d="M88 142 Q100 130 112 142" ${LINE(4.5)}/>`,
  wavy: stem + `<path d="M84 138 Q89 132 94 138 T104 138 T116 138" ${LINE(4)}/>`,
  grimace: stem + `
    <rect x="85" y="132" width="30" height="12" rx="3" fill="${C.white}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M92.5 132 V144 M100 132 V144 M107.5 132 V144" ${LINE(2)}/>`,
  thinking: stem + `<path d="M92 137 Q101 134 110 139" ${LINE(4)}/>`,
  determined: stem + `
    <path d="M88 133 Q100 146 112 133 Z" fill="${C.white}" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>`,
};

/* ---------- extras ---------- */
const blush = (a = 0.55) => `
  <ellipse cx="55" cy="108" rx="10" ry="5.5" fill="${C.pink}" opacity="${a}"/>
  <ellipse cx="145" cy="108" rx="10" ry="5.5" fill="${C.pink}" opacity="${a}"/>`;

const sparkle = (x, y, s = 1, fill = C.gold) => `
  <path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 Q1.5 -1.5 10 0 Q1.5 1.5 0 10 Q-1.5 1.5 -10 0 Q-1.5 -1.5 0 -10 Z"
    fill="${fill}" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/>`;

const heart = (x, y, s = 1) => `
  <path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C-14 -2 -10 -14 0 -7 C10 -14 14 -2 0 8 Z"
    fill="${C.red}" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/>`;

const sweat = (x, y, s = 1) => `
  <path transform="translate(${x} ${y}) scale(${s})" d="M0 0 Q-8 12 0 18 Q8 12 0 0 Z"
    fill="${C.blue}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="${x - 2 * s}" cy="${y + 11 * s}" rx="1.6" ry="2.6" fill="${C.white}" opacity=".8"/>`;

const tear = (x, y) => `
  <path d="M${x} ${y} Q${x - 7} ${y + 11} ${x} ${y + 16} Q${x + 7} ${y + 11} ${x} ${y} Z"
    fill="${C.blue}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`;

const zzz = () => {
  const z = (tx, ty, sc) => `
    <g transform="translate(${tx} ${ty}) scale(${sc})" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 0 H14 L0 16 H14" stroke="${C.ink}" stroke-width="8"/>
      <path d="M0 0 H14 L0 16 H14" stroke="${C.blue}" stroke-width="4"/>
    </g>`;
  return z(158, 50, 1) + z(176, 26, 0.75) + z(188, 8, 0.5);
};

const sign = (ch, x, y) => `
  <text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black, Arial, Helvetica, sans-serif"
    font-weight="900" font-size="38" fill="${C.gold}" stroke="${C.ink}" stroke-width="2.5" paint-order="stroke">${ch}</text>`;

const confetti = () => {
  const bits = [
    [26, 36, C.pink, 20], [172, 30, C.blue, -30], [18, 78, C.gold, 40], [184, 68, C.pink, 10],
    [52, 12, C.blue, 60], [150, 10, C.gold, -10], [10, 120, C.blue, -20], [190, 112, C.gold, 35],
  ];
  return bits
    .map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="9" height="5" rx="1.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`)
    .join("");
};

const partyHat = () => `
  <path d="M76 54 Q100 44 124 54 L100 6 Z" fill="${C.gold}" ${OUTLINE}/>
  <path d="M86 40 L114 40" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>
  <path d="M90 28 L110 28" stroke="${C.blue}" stroke-width="5" stroke-linecap="round"/>
  <circle cx="100" cy="6" r="6" fill="${C.pink}" ${OUTLINE}/>`;

const medal = () => `
  <path d="M100 150 L100 168" stroke="${C.ink}" stroke-width="3"/>
  <path transform="translate(100 176) scale(1.5)" d="M0 -10 L3 -3 L10 -3 L4.5 2 L6.5 9.5 L0 5 L-6.5 9.5 L-4.5 2 L-10 -3 L-3 -3 Z"
    fill="${C.gold}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`;

const arm = (x1, y1, x2, y2) => `
  <path d="M${x1} ${y1} L${x2} ${y2}" stroke="${C.ink}" stroke-width="19" stroke-linecap="round"/>
  <path d="M${x1} ${y1} L${x2} ${y2}" stroke="${C.fur}" stroke-width="12.5" stroke-linecap="round"/>`;
const paw = (x, y, r = 10) => `
  <circle cx="${x}" cy="${y}" r="${r}" fill="${C.fur}" ${OUTLINE}/>
  <path d="M${x - 4} ${y - r + 3} v4 M${x + 4} ${y - r + 3} v4" ${LINE(2)}/>`;

/* ---------- the emotions ---------- */
const E = {
  idle: { eyes: [eye.open(EYE_L), eye.open(EYE_R)], mouth: MOUTH.cat },

  happy: {
    eyes: [eye.happy(EYE_L), eye.happy(EYE_R)],
    mouth: MOUTH.grin,
    blush: blush(),
    front: sparkle(160, 40, 0.9),
  },

  excited: {
    eyes: [eye.shine(EYE_L), eye.shine(EYE_R)],
    brows: BROWS.excited,
    mouth: MOUTH.grin,
    blush: blush(),
    front: sparkle(160, 36, 1.1) + sparkle(40, 40, 0.9) + sparkle(176, 76, 0.6) + sparkle(24, 84, 0.6),
  },

  proud: {
    tilt: 4,
    eyes: [eye.happy(EYE_L), eye.happy(EYE_R)],
    mouth: MOUTH.smirk,
    blush: blush(0.4),
    front: medal() + sparkle(162, 40, 0.9) + sparkle(38, 52, 0.7),
  },

  celebrate: {
    eyes: [eye.happy(EYE_L), eye.happy(EYE_R)],
    mouth: MOUTH.grin,
    blush: blush(),
    behind: arm(66, 160, 30, 112) + arm(134, 160, 170, 112) + paw(28, 108, 11) + paw(172, 108, 11),
    hat: partyHat(),
    front: confetti(),
  },

  thinking: {
    tilt: 5,
    eyes: [eye.wide(EYE_L, EYE_Y, 4, -5), eye.wide(EYE_R, EYE_Y, 4, -5)],
    brows: BROWS.thinking,
    mouth: MOUTH.thinking,
    front:
      arm(138, 190, 124, 154) + paw(122, 148, 11) +
      `<circle cx="158" cy="40" r="3.5" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>
       <circle cx="168" cy="28" r="5" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>
       <circle cx="182" cy="12" r="7" fill="${C.white}" stroke="${C.ink}" stroke-width="2"/>`,
  },

  curious: {
    tilt: -8,
    eyes: [eye.open(EYE_L), eye.open(EYE_R)],
    brows: BROWS.curious,
    mouth: MOUTH.small,
    front: sign("?", 166, 38),
  },

  surprised: {
    eyes: [eye.wide(EYE_L, EYE_Y, 0, 0, 3.6), eye.wide(EYE_R, EYE_Y, 0, 0, 3.6)],
    brows: BROWS.raised,
    mouth: MOUTH.o,
    front: sign("!", 168, 40),
  },

  determined: {
    eyes: [eye.open(EYE_L, EYE_Y, 0.9), eye.open(EYE_R, EYE_Y, 0.9)],
    brows: BROWS.determined,
    mouth: MOUTH.determined,
    behind: arm(66, 165, 44, 146) + arm(134, 165, 156, 146) + paw(42, 142, 12) + paw(158, 142, 12),
    front: `<path d="M24 100 L14 94 M22 114 L10 114 M176 100 L186 94 M178 114 L190 114" ${LINE(3)}/>`,
  },

  wink: {
    eyes: [eye.open(EYE_L), eye.happy(EYE_R)],
    mouth: MOUTH.tongue,
    blush: blush(0.45),
    front: sparkle(160, 70, 0.8),
  },

  love: {
    eyes: [eye.heart(EYE_L), eye.heart(EYE_R)],
    mouth: MOUTH.grin,
    blush: blush(0.7),
    front: heart(160, 40, 1.1) + heart(40, 34, 0.8) + heart(176, 76, 0.6) + heart(22, 76, 0.6),
  },

  oops: {
    tilt: -3,
    eyes: [eye.squint(EYE_L, EYE_Y, "L"), eye.squint(EYE_R, EYE_Y, "R")],
    brows: BROWS.worried,
    mouth: MOUTH.grimace,
    blush: blush(0.6),
    front: sweat(156, 58),
  },

  sad: {
    tilt: -3,
    earL: -26,
    earR: 26,
    eyes: [eye.watery(EYE_L), eye.watery(EYE_R)],
    brows: BROWS.worried,
    mouth: MOUTH.frown,
    front: tear(64, 102) + tear(136, 102),
  },

  worried: {
    earL: -12,
    earR: 12,
    eyes: [eye.wide(EYE_L, EYE_Y, -2, 2, 3.8), eye.wide(EYE_R, EYE_Y, -2, 2, 3.8)],
    brows: BROWS.worried,
    mouth: MOUTH.wavy,
    front: sweat(158, 56, 1.15),
  },

  sleepy: {
    tilt: 8,
    eyes: [eye.closed(EYE_L), eye.closed(EYE_R)],
    mouth: MOUTH.tiny,
    front: zzz(),
  },
};

/* ---------- compose ---------- */
function render(e) {
  const tilt = e.tilt ?? 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  ${tail()}
  ${body()}
  ${e.behind ?? ""}
  <g transform="rotate(${tilt} 100 150)">
    ${ears(e.earL ?? 0, e.earR ?? 0)}
    ${head()}
    ${nose()}
    ${e.blush ?? ""}
    ${e.eyes.join("")}
    ${e.brows ?? ""}
    ${e.mouth}
    ${e.hat ?? ""}
  </g>
  ${e.front ?? ""}
</svg>
`;
}

mkdirSync(OUT, { recursive: true });
for (const [name, def] of Object.entries(E)) {
  writeFileSync(new URL(`conny-${name}.svg`, OUT), render(def));
}

// Make sure every emotion declared in the app has art.
const src = readFileSync(new URL("../src/mascot/emotions.ts", import.meta.url), "utf8");
const declared = [...src.matchAll(/^\s+"([a-z]+)",$/gm)].map((m) => m[1]);
const missing = declared.filter((n) => !E[n]);
console.log(`Drew ${Object.keys(E).length} emotions.`);
if (missing.length) {
  console.error(`No drawing yet for: ${missing.join(", ")}`);
  process.exit(1);
}
