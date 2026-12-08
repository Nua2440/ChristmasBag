// Illustrated SVG avatars built from a set of choices.
// Everything drawn comes from whitelisted option values, so the output is safe to insert as HTML.
window.Avatar = (() => {
  "use strict";

  // ---------- Colour helpers ----------
  const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbToHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
  };
  const shade = (c, t) => (t < 0 ? mix(c, "#000000", -t) : mix(c, "#ffffff", t));
  const isLight = (c) => {
    const [r, g, b] = hexToRgb(c);
    return 0.299 * r + 0.587 * g + 0.114 * b > 170;
  };
  const r1 = (n) => Math.round(n * 10) / 10;

  // ---------- Palettes ----------
  const SKIN = {
    s1: ["Porcelain", "#ffe3cf"],
    s2: ["Light", "#f5c9a0"],
    s3: ["Warm beige", "#e3ab74"],
    olive: ["Olive", "#c99a64"],
    s4: ["Tan", "#b97a45"],
    s5: ["Brown", "#8d5524"],
    s6: ["Dark brown", "#5c3a21"],
    deep: ["Deep", "#3d2416"],
  };
  const HAIR_COLOR = {
    black: ["Black", "#1c1714"],
    darkbrown: ["Dark brown", "#3b2419"],
    brown: ["Brown", "#6b4228"],
    auburn: ["Auburn", "#8e3b23"],
    red: ["Ginger", "#c2562f"],
    blonde: ["Blonde", "#e2bd6a"],
    platinum: ["Platinum", "#efe3c4"],
    gray: ["Gray", "#9e9e9e"],
    white: ["White", "#f2f2f2"],
    pink: ["Pink", "#f08cc0"],
    blue: ["Blue", "#5b8def"],
    purple: ["Purple", "#8b5cf6"],
  };
  const EYES = {
    brown: ["Brown", "#5b3a1e"],
    dark: ["Dark brown", "#2a1b12"],
    hazel: ["Hazel", "#8a6a2f"],
    green: ["Green", "#3f7d4e"],
    blue: ["Blue", "#3f78b5"],
    gray: ["Gray", "#7b8794"],
  };
  const TOP = {
    red: ["Red", "#c0262d"],
    green: ["Green", "#1f7a4a"],
    blue: ["Blue", "#2d6cc0"],
    navy: ["Navy", "#23345e"],
    purple: ["Purple", "#7b4bb3"],
    pink: ["Pink", "#e36a9a"],
    gold: ["Gold", "#e0a526"],
    teal: ["Teal", "#1f8a8a"],
    cream: ["Cream", "#f3ead7"],
    gray: ["Gray", "#6b6f76"],
  };
  const BG = {
    ice: ["Icy blue", "#cfe8f3"],
    mint: ["Mint", "#cdebd9"],
    blush: ["Blush", "#f9d6da"],
    butter: ["Butter", "#f8e7b0"],
    lilac: ["Lilac", "#e2d6f7"],
    snowy: ["Snowy", "#bcd6ea"],
    night: ["Starry night", "#1d2b53"],
  };

  // ---------- Choices offered in the builder ----------
  // section: which tab of the builder it lives on. type: "preview" shows a mini avatar, "swatch" a colour.
  // crop: "head" zooms option previews in on the face so small differences are visible.
  const SECTIONS = [["body", "Body"], ["face", "Face"], ["hair", "Hair"], ["outfit", "Outfit"], ["festive", "Festive"]];
  const GROUPS = [
    { section: "body", key: "age", label: "Age", type: "preview", values: { baby: "Baby", kid: "Kid", teen: "Teen", adult: "Adult", senior: "Senior" } },
    { section: "body", key: "build", label: "Size", type: "preview", values: { slim: "Slim", average: "Average", broad: "Broad", plus: "Plus" } },
    { section: "body", key: "skin", label: "Skin tone", type: "swatch", values: SKIN },
    {
      section: "face", key: "expression", label: "Expression", type: "preview", crop: "head",
      values: { happy: "Happy", joyful: "Joyful", wink: "Wink", calm: "Calm", cheeky: "Cheeky", surprised: "Surprised" },
    },
    { section: "face", key: "eyes", label: "Eye colour", type: "swatch", values: EYES },
    { section: "face", key: "marks", label: "Details", type: "preview", crop: "head", values: { none: "None", rosy: "Rosy", freckles: "Freckles", mole: "Beauty mark" } },
    {
      section: "face", key: "facial", label: "Facial hair", type: "preview", crop: "head",
      values: { none: "None", stubble: "Stubble", mustache: "Mustache", goatee: "Goatee", beard: "Beard", santa: "Santa beard" },
    },
    { section: "face", key: "glasses", label: "Glasses", type: "preview", crop: "head", values: { none: "None", round: "Round", square: "Square", sunglasses: "Shades" } },
    {
      section: "hair", key: "hair", label: "Hair style", type: "preview", crop: "head",
      values: {
        bald: "Bald", balding: "Balding", buzz: "Buzz", short: "Short", sidepart: "Side part", spiky: "Spiky",
        curly: "Curly", afro: "Afro", bob: "Bob", long: "Long", wavy: "Wavy", ponytail: "Ponytail",
        pigtails: "Pigtails", bun: "Bun", braids: "Braids", locs: "Locs", hijab: "Hijab",
      },
    },
    { section: "hair", key: "hairColor", label: "Hair colour", type: "swatch", values: HAIR_COLOR },
    { section: "outfit", key: "style", label: "Top", type: "preview", values: { crew: "Sweater", vneck: "V-neck", turtleneck: "Turtleneck", hoodie: "Hoodie", collar: "Shirt" } },
    {
      section: "outfit", key: "pattern", label: "Pattern", type: "preview",
      values: { plain: "Plain", stripes: "Stripes", snowflakes: "Snowflakes", fairisle: "Fair Isle", tree: "Tree", reindeer: "Reindeer", candy: "Candy cane" },
    },
    { section: "outfit", key: "top", label: "Colour", type: "swatch", values: TOP },
    { section: "outfit", key: "extra", label: "Accessory", type: "preview", values: { none: "None", scarf: "Scarf", bowtie: "Bow tie", necklace: "Pearls", earrings: "Earrings" } },
    {
      section: "festive", key: "hat", label: "Headwear", type: "preview", crop: "head",
      values: { none: "None", santa: "Santa hat", elf: "Elf hat", beanie: "Beanie", antlers: "Antlers", holly: "Holly", bow: "Bow", earmuffs: "Earmuffs" },
    },
    { section: "festive", key: "bg", label: "Background", type: "swatch", values: BG },
  ];

  const DEFAULT = {
    age: "adult", build: "average", skin: "s3", expression: "happy", eyes: "brown", marks: "none",
    facial: "none", glasses: "none", hair: "short", hairColor: "brown", style: "crew", pattern: "plain",
    top: "red", extra: "none", hat: "none", bg: "ice",
  };
  // Values saved by the first avatar builder.
  const LEGACY = { hat: { yes: "santa", no: "none" }, glasses: { yes: "round", no: "none" } };

  function normalize(a) {
    const out = { ...DEFAULT };
    if (a && typeof a === "object") {
      for (const g of GROUPS) {
        let v = a[g.key];
        if (LEGACY[g.key] && LEGACY[g.key][v]) v = LEGACY[g.key][v];
        if (Object.prototype.hasOwnProperty.call(g.values, v)) out[g.key] = v;
      }
    }
    return out;
  }

  // ---------- Random (but sensible) avatars ----------
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const chance = (p) => Math.random() < p;
  function random() {
    const age = pick(["baby", "kid", "kid", "teen", "adult", "adult", "adult", "senior"]);
    const young = age === "baby" || age === "kid";
    const a = {
      age,
      build: pick(["slim", "average", "average", "broad", "plus"]),
      skin: pick(Object.keys(SKIN)),
      expression: pick(["happy", "happy", "joyful", "wink", "calm", "cheeky"]),
      eyes: pick(Object.keys(EYES)),
      marks: pick(["none", "none", "rosy", "freckles"]),
      hair: age === "baby"
        ? pick(["bald", "short", "curly", "pigtails"])
        : pick(["short", "sidepart", "spiky", "curly", "afro", "bob", "long", "wavy", "ponytail", "pigtails", "bun", "braids", "locs", "buzz", ...(young ? [] : ["balding", "hijab"])]),
      hairColor: age === "senior"
        ? pick(["gray", "white", "white", "platinum"])
        : pick(["black", "darkbrown", "brown", "brown", "auburn", "red", "blonde", ...(chance(0.15) ? ["pink", "blue", "purple"] : [])]),
      facial: !young && age !== "teen" && chance(0.3) ? pick(["stubble", "mustache", "goatee", "beard"]) : "none",
      glasses: !young && chance(0.3) ? pick(["round", "square"]) : "none",
      style: pick(["crew", "crew", "vneck", "turtleneck", "hoodie", "collar"]),
      pattern: pick(["plain", "stripes", "snowflakes", "fairisle", "tree", "reindeer", "candy"]),
      top: pick(Object.keys(TOP)),
      extra: chance(0.35) ? pick(["scarf", "bowtie", "necklace", "earrings"]) : "none",
      hat: chance(0.45) ? pick(["santa", "elf", "beanie", "antlers", "holly", "bow", "earmuffs"]) : "none",
      bg: pick(Object.keys(BG)),
    };
    if (a.hair === "hijab" && a.hat !== "none" && a.hat !== "santa") a.hat = "none";
    return a;
  }

  // ---------- Drawing ----------
  const AGE = {
    baby: { cy: 50, rx: 20.5, ry: 21, sy: 75, bs: 0.66, neck: 9, eye: 1.18 },
    kid: { cy: 47, rx: 18.5, ry: 20, sy: 74.5, bs: 0.78, neck: 9, eye: 1.1 },
    teen: { cy: 44, rx: 17.2, ry: 20.2, sy: 73, bs: 0.9, neck: 9.5, eye: 1.0 },
    adult: { cy: 43, rx: 17.5, ry: 20.5, sy: 72, bs: 1, neck: 10, eye: 1.0 },
    senior: { cy: 44, rx: 17.5, ry: 20.5, sy: 73, bs: 1, neck: 10, eye: 0.95 },
  };
  const BUILD = {
    slim: { w: 22, head: 0.95, jaw: 0.9, round: 9 },
    average: { w: 27, head: 1, jaw: 0.96, round: 11 },
    broad: { w: 33, head: 1.04, jaw: 1.02, round: 10 },
    plus: { w: 35, head: 1.09, jaw: 1.12, round: 18 },
  };
  // Fixed "random" positions so an avatar always looks the same.
  const STARS = [[12, 14], [24, 8], [80, 12], [90, 26], [8, 34], [70, 6], [92, 48], [6, 58], [40, 5], [58, 10]];
  const FLAKES = [[10, 18], [22, 40], [86, 16], [78, 36], [92, 62], [6, 70], [30, 10], [64, 8], [14, 52], [88, 82]];

  let idCounter = 0;

  function svg(input, { crop } = {}) {
    const a = normalize(input);
    const id = "av" + ++idCounter;
    const L = AGE[a.age];
    const B = BUILD[a.build];
    const cx = 50, cy = L.cy, ry = L.ry, rx = r1(L.rx * B.head), j = B.jaw;
    const sy = L.sy, s = L.eye, nw = L.neck * (a.build === "plus" ? 1.25 : a.build === "slim" ? 0.9 : 1);
    const w = r1(B.w * L.bs);

    const skin = SKIN[a.skin][1], skinSh = shade(skin, -0.12), skinDk = shade(skin, -0.32);
    const hair = HAIR_COLOR[a.hairColor][1];
    const hairDk = shade(hair, -0.28), hairHi = shade(hair, 0.3);
    const brow = a.hair === "hijab" ? "#3b2419" : isLight(hair) ? shade(hair, -0.38) : shade(hair, -0.1);
    const eyeC = EYES[a.eyes][1];
    const top = TOP[a.top][1], topDk = shade(top, -0.2), topHi = shade(top, 0.18);
    const accent = isLight(top) ? "#c0262d" : "#ffffff";
    const lip = mix(skinDk, "#a3333d", 0.45);
    const eyeY = r1(cy + ry * 0.06), eyeDx = r1(rx * 0.4), my = r1(cy + ry * 0.5);

    const out = [];
    const add = (x) => out.push(x);
    const defs = [];

    // ---- Background ----
    const bgC = BG[a.bg][1];
    defs.push(`<radialGradient id="${id}bg" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${shade(bgC, a.bg === "night" ? 0.18 : 0.45)}"/><stop offset="1" stop-color="${bgC}"/></radialGradient>`);
    add(`<rect width="100" height="100" fill="url(#${id}bg)"/>`);
    if (a.bg === "night") for (const [x, y] of STARS) add(`<circle cx="${x}" cy="${y}" r="${(x + y) % 3 ? 0.7 : 1.1}" fill="#fff8d6"/>`);
    if (a.bg === "snowy") for (const [x, y] of FLAKES) add(`<circle cx="${x}" cy="${y}" r="${(x * y) % 4 ? 1 : 1.6}" fill="#fff" opacity=".9"/>`);

    // ---- Hair behind the head ----
    const hairBack = {
      afro: () => {
        const R = rx * 1.55, hy = cy - ry * 0.28;
        let p = `<circle cx="${cx}" cy="${r1(hy)}" r="${r1(R)}" fill="${hair}"/>`;
        for (let k = 0; k < 12; k++) {
          const t = (k / 12) * Math.PI * 2;
          p += `<circle cx="${r1(cx + Math.cos(t) * R * 0.95)}" cy="${r1(hy + Math.sin(t) * R * 0.95)}" r="${r1(R * 0.24)}" fill="${hair}"/>`;
        }
        for (let k = 0; k < 9; k++) {
          const t = (k / 9) * Math.PI * 2 + 0.3;
          p += `<circle cx="${r1(cx + Math.cos(t) * R * 0.62)}" cy="${r1(hy + Math.sin(t) * R * 0.62)}" r="1.4" fill="${hairDk}" opacity=".35"/>`;
        }
        return p;
      },
      long: () => `<path d="M${r1(cx - rx - 3)},${r1(cy - ry * 0.3)} C${r1(cx - rx - 5)},${r1(cy + ry * 0.6)} ${r1(cx - rx - 6)},${sy} ${r1(cx - rx - 4)},${sy + 10} L${r1(cx + rx + 4)},${sy + 10} C${r1(cx + rx + 6)},${sy} ${r1(cx + rx + 5)},${r1(cy + ry * 0.6)} ${r1(cx + rx + 3)},${r1(cy - ry * 0.3)}Z" fill="${hairDk}"/>`,
      wavy: () => {
        let d = `M${r1(cx - rx - 3)},${r1(cy - ry * 0.3)} C${r1(cx - rx - 8)},${r1(cy + ry * 0.4)} ${r1(cx - rx - 4)},${r1(cy + ry * 0.8)} ${r1(cx - rx - 8)},${sy + 2}`;
        d += ` Q${r1(cx - rx - 6)},${sy + 12} ${r1(cx - rx + 2)},${sy + 10} L${r1(cx + rx - 2)},${sy + 10} Q${r1(cx + rx + 6)},${sy + 12} ${r1(cx + rx + 8)},${sy + 2}`;
        d += ` C${r1(cx + rx + 4)},${r1(cy + ry * 0.8)} ${r1(cx + rx + 8)},${r1(cy + ry * 0.4)} ${r1(cx + rx + 3)},${r1(cy - ry * 0.3)}Z`;
        return `<path d="${d}" fill="${hairDk}"/>`;
      },
      bob: () => `<path d="M${r1(cx - rx - 4)},${r1(cy - ry * 0.4)} C${r1(cx - rx - 5)},${r1(cy + ry * 0.3)} ${r1(cx - rx - 4)},${r1(cy + ry * 0.62)} ${r1(cx - rx + 2)},${r1(cy + ry * 0.66)} L${r1(cx + rx - 2)},${r1(cy + ry * 0.66)} C${r1(cx + rx + 4)},${r1(cy + ry * 0.62)} ${r1(cx + rx + 5)},${r1(cy + ry * 0.3)} ${r1(cx + rx + 4)},${r1(cy - ry * 0.4)}Z" fill="${hairDk}"/>`,
      ponytail: () => `<path d="M${r1(cx + rx * 0.3)},${r1(cy - ry * 0.95)} C${r1(cx + rx * 1.7)},${r1(cy - ry * 0.95)} ${r1(cx + rx * 1.55)},${r1(cy + ry * 0.55)} ${r1(cx + rx * 1.05)},${r1(cy + ry * 1.15)} C${r1(cx + rx * 1.35)},${r1(cy + ry * 0.3)} ${r1(cx + rx * 1.15)},${r1(cy - ry * 0.3)} ${r1(cx + rx * 0.5)},${r1(cy - ry * 0.45)}Z" fill="${hair}"/><path d="M${r1(cx + rx * 1.2)},${r1(cy - ry * 0.4)} Q${r1(cx + rx * 1.45)},${r1(cy + ry * 0.2)} ${r1(cx + rx * 1.15)},${r1(cy + ry * 0.8)}" stroke="${hairDk}" stroke-width="1" fill="none" opacity=".5"/>`,
      pigtails: () => [-1, 1].map((sd) =>
        `<ellipse cx="${r1(cx + sd * (rx + 4.5))}" cy="${r1(cy - ry * 0.05)}" rx="6" ry="8.5" fill="${hair}" transform="rotate(${sd * -18} ${r1(cx + sd * (rx + 4.5))} ${r1(cy - ry * 0.05)})"/>`
      ).join(""),
      bun: () => `<circle cx="${cx}" cy="${r1(cy - ry - 4)}" r="${r1(rx * 0.42)}" fill="${hair}"/><path d="M${r1(cx - rx * 0.25)},${r1(cy - ry - 5)} Q${cx},${r1(cy - ry - 8)} ${r1(cx + rx * 0.25)},${r1(cy - ry - 5)}" stroke="${hairDk}" stroke-width="1" fill="none" opacity=".6"/>`,
      locs: () => {
        let p = "";
        for (let k = -3; k <= 3; k++) {
          const x = cx + k * rx * 0.36;
          p += `<rect x="${r1(x - 2.6)}" y="${r1(cy - ry * 0.4)}" width="5.2" height="${r1(sy + 10 - (cy - ry * 0.4))}" rx="2.6" fill="${hair}" stroke="${hairDk}" stroke-width=".6"/>`;
        }
        return p;
      },
    };
    if (hairBack[a.hair]) add(hairBack[a.hair]());

    // ---- Neck and body ----
    const neckTop = r1(cy + ry - 7);
    add(`<rect x="${r1(cx - nw / 2)}" y="${neckTop}" width="${r1(nw)}" height="${r1(sy + 8 - neckTop)}" fill="${skin}"/>`);
    add(`<rect x="${r1(cx - nw / 2)}" y="${neckTop}" width="${r1(nw)}" height="${r1(ry * 0.2 + 9)}" fill="${skinSh}"/>`);

    const rr = Math.min(B.round * L.bs + 2, w - 2);
    const torso = `M${r1(cx - w)},110 L${r1(cx - w)},${r1(sy + rr)} Q${r1(cx - w)},${sy} ${r1(cx - w + rr)},${sy} L${r1(cx + w - rr)},${sy} Q${r1(cx + w)},${sy} ${r1(cx + w)},${r1(sy + rr)} L${r1(cx + w)},110Z`;
    defs.push(`<clipPath id="${id}torso"><path d="${torso}"/></clipPath>`);
    add(`<path d="${torso}" fill="${top}"/>`);

    // Sweater pattern, clipped to the body
    const pat = [];
    const star = (x, y, R, fill) => {
      let pts = "";
      for (let k = 0; k < 10; k++) {
        const rad = k % 2 ? R * 0.45 : R;
        const t = -Math.PI / 2 + (k * Math.PI) / 5;
        pts += `${r1(x + Math.cos(t) * rad)},${r1(y + Math.sin(t) * rad)} `;
      }
      return `<polygon points="${pts.trim()}" fill="${fill}"/>`;
    };
    const flake = (x, y, R) => {
      let p = "";
      for (let k = 0; k < 3; k++) {
        const t = (k * Math.PI) / 3;
        p += `<line x1="${r1(x - Math.cos(t) * R)}" y1="${r1(y - Math.sin(t) * R)}" x2="${r1(x + Math.cos(t) * R)}" y2="${r1(y + Math.sin(t) * R)}"/>`;
      }
      return `<g stroke="${accent}" stroke-width=".9" stroke-linecap="round">${p}</g>`;
    };
    if (a.pattern === "stripes") {
      pat.push(`<rect x="0" y="${sy + 9}" width="100" height="3" fill="${accent}" opacity=".9"/><rect x="0" y="${sy + 17}" width="100" height="3" fill="${accent}" opacity=".9"/>`);
    } else if (a.pattern === "snowflakes") {
      for (const [dx, dy] of [[-0.6, 9], [0.55, 7], [-0.15, 17], [0.3, 19], [-0.75, 20], [0.8, 16]]) pat.push(flake(cx + dx * w, sy + dy, 2.2));
    } else if (a.pattern === "fairisle") {
      let zig = `M0,${sy + 10}`;
      for (let x = 0; x <= 100; x += 4) zig += ` L${x + 2},${sy + (x % 8 ? 13 : 9)}`;
      pat.push(`<rect x="0" y="${sy + 7}" width="100" height="8" fill="${accent}" opacity=".92"/><path d="${zig}" stroke="${top}" stroke-width="1.4" fill="none"/>`);
      for (let x = 2; x < 100; x += 5) pat.push(`<circle cx="${x}" cy="${sy + 19}" r=".9" fill="${accent}"/>`);
    } else if (a.pattern === "tree") {
      const tc = a.top === "green" || a.top === "teal" ? "#ffffff" : "#1f7a4a", ty = sy + 6;
      pat.push(`<rect x="${cx - 1.2}" y="${ty + 14}" width="2.4" height="3" fill="#7a4a24"/>`);
      pat.push(`<polygon points="${cx},${ty} ${cx - 5},${ty + 7} ${cx - 2.6},${ty + 7} ${cx - 7},${ty + 14} ${cx + 7},${ty + 14} ${cx + 2.6},${ty + 7} ${cx + 5},${ty + 7}" fill="${tc}"/>`);
      pat.push(`<circle cx="${cx - 2}" cy="${ty + 10}" r=".9" fill="#e0a526"/><circle cx="${cx + 2.5}" cy="${ty + 12}" r=".9" fill="#e3262f"/><circle cx="${cx + 1}" cy="${ty + 5.5}" r=".8" fill="#e3262f"/>`);
      pat.push(star(cx, ty - 0.5, 2.4, "#f2c14e"));
    } else if (a.pattern === "reindeer") {
      const ry2 = sy + 15;
      pat.push(`<g stroke="#8b5a2b" stroke-width="1.2" stroke-linecap="round" fill="none"><path d="M${cx - 2.5},${ry2 - 3} L${cx - 5},${ry2 - 8} M${cx - 4},${ry2 - 6} L${cx - 6.5},${ry2 - 6.5} M${cx + 2.5},${ry2 - 3} L${cx + 5},${ry2 - 8} M${cx + 4},${ry2 - 6} L${cx + 6.5},${ry2 - 6.5}"/></g>`);
      pat.push(`<ellipse cx="${cx}" cy="${ry2}" rx="4" ry="4.6" fill="#a8743f"/><ellipse cx="${cx}" cy="${ry2 + 2}" rx="2.6" ry="2" fill="#d9b48a"/><circle cx="${cx}" cy="${ry2 + 1.4}" r="1.2" fill="#e3262f"/><circle cx="${cx - 1.5}" cy="${ry2 - 1.4}" r=".55" fill="#2a1b12"/><circle cx="${cx + 1.5}" cy="${ry2 - 1.4}" r=".55" fill="#2a1b12"/>`);
    } else if (a.pattern === "candy") {
      let p = "";
      for (let x = -30; x < 130; x += 7) p += `<line x1="${x}" y1="${sy - 2}" x2="${x + 30}" y2="${sy + 28}"/>`;
      pat.push(`<g stroke="${accent}" stroke-width="2.4" opacity=".85">${p}</g>`);
    }
    // Arms and soft side shading
    pat.push(`<path d="M${r1(cx - w + 6)},${sy + 11} Q${r1(cx - w + 5.4)},${sy + 20} ${r1(cx - w + 6.4)},101 M${r1(cx + w - 6)},${sy + 11} Q${r1(cx + w - 5.4)},${sy + 20} ${r1(cx + w - 6.4)},101" stroke="${topDk}" stroke-width="1.2" fill="none" opacity=".7"/>`);
    add(`<g clip-path="url(#${id}torso)">${pat.join("")}</g>`);

    // Neckline
    const nl = {
      crew: () => `<path d="M${r1(cx - nw * 0.72)},${sy - 0.5} Q${cx},${sy + 6.5} ${r1(cx + nw * 0.72)},${sy - 0.5}Z" fill="${skin}"/><path d="M${r1(cx - nw * 0.85)},${sy - 0.4} Q${cx},${sy + 7.8} ${r1(cx + nw * 0.85)},${sy - 0.4}" stroke="${topDk}" stroke-width="2.2" fill="none"/>`,
      vneck: () => `<path d="M${r1(cx - nw * 0.75)},${sy - 0.5} L${cx},${sy + 10} L${r1(cx + nw * 0.75)},${sy - 0.5}Z" fill="${skin}"/><path d="M${r1(cx - nw * 0.9)},${sy - 0.5} L${cx},${sy + 11.5} L${r1(cx + nw * 0.9)},${sy - 0.5}" stroke="${topDk}" stroke-width="2" fill="none" stroke-linejoin="round"/>`,
      turtleneck: () => {
        let ribs = "";
        for (let x = cx - nw * 0.55; x <= cx + nw * 0.55; x += 2.2) ribs += `<line x1="${r1(x)}" y1="${sy - 6}" x2="${r1(x)}" y2="${sy + 2}"/>`;
        return `<rect x="${r1(cx - nw * 0.68)}" y="${sy - 7}" width="${r1(nw * 1.36)}" height="10" rx="3.5" fill="${topHi}"/><g stroke="${topDk}" stroke-width=".6" opacity=".55">${ribs}</g>`;
      },
      hoodie: () => `<path d="M${r1(cx - nw * 1.55)},${sy + 0.5} Q${cx},${sy + 15} ${r1(cx + nw * 1.55)},${sy + 0.5}" stroke="${topDk}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M${r1(cx - nw * 0.6)},${sy - 0.5} Q${cx},${sy + 5} ${r1(cx + nw * 0.6)},${sy - 0.5}Z" fill="${skin}"/><g stroke="#fff" stroke-width="1" stroke-linecap="round"><line x1="${cx - 3}" y1="${sy + 5}" x2="${cx - 3.6}" y2="${sy + 15}"/><line x1="${cx + 3}" y1="${sy + 5}" x2="${cx + 3.6}" y2="${sy + 15}"/></g>`,
      collar: () => `<path d="M${r1(cx - nw * 0.55)},${sy - 0.5} L${cx},${sy + 6} L${r1(cx + nw * 0.55)},${sy - 0.5}Z" fill="${skin}"/><path d="M${r1(cx - nw * 0.8)},${sy - 1.5} L${cx - 0.6},${sy + 6.5} L${r1(cx - nw * 1.25)},${sy + 4.5}Z M${r1(cx + nw * 0.8)},${sy - 1.5} L${cx + 0.6},${sy + 6.5} L${r1(cx + nw * 1.25)},${sy + 4.5}Z" fill="#fff" stroke="#d8d8d8" stroke-width=".5"/><circle cx="${cx}" cy="${sy + 11}" r=".9" fill="${topHi}"/><circle cx="${cx}" cy="${sy + 17}" r=".9" fill="${topHi}"/>`,
    };
    add(nl[a.style]());

    // Body-level accessories
    if (a.extra === "scarf" && a.hair !== "hijab") {
      const sc = a.top === "red" || a.top === "pink" ? "#1f7a4a" : "#c0262d";
      add(`<rect x="${r1(cx - nw * 1.1)}" y="${sy - 6.5}" width="${r1(nw * 2.2)}" height="7.5" rx="3.7" fill="${sc}"/>`);
      add(`<g transform="rotate(8 ${cx + 3} ${sy})"><rect x="${cx + 1}" y="${sy - 1}" width="6.5" height="19" rx="1.5" fill="${shade(sc, -0.08)}"/><rect x="${cx + 1}" y="${sy + 5}" width="6.5" height="2" fill="#fff"/><rect x="${cx + 1}" y="${sy + 11}" width="6.5" height="2" fill="#fff"/><path d="M${cx + 1.8},${sy + 18} v2.5 M${cx + 3.4},${sy + 18} v2.5 M${cx + 5},${sy + 18} v2.5 M${cx + 6.6},${sy + 18} v2.5" stroke="${sc}" stroke-width=".9"/></g>`);
      add(`<g stroke="#fff" stroke-width="1.4" opacity=".9"><line x1="${r1(cx - nw * 0.7)}" y1="${sy - 6.2}" x2="${r1(cx - nw * 0.7)}" y2="${sy + 0.7}"/><line x1="${r1(cx + nw * 0.7)}" y1="${sy - 6.2}" x2="${r1(cx + nw * 0.7)}" y2="${sy + 0.7}"/></g>`);
    } else if (a.extra === "bowtie") {
      const bc = a.top === "red" || a.top === "pink" ? "#e0a526" : "#c0262d";
      add(`<path d="M${cx},${sy + 2} L${cx - 6},${sy - 1.5} L${cx - 6},${sy + 5.5}Z M${cx},${sy + 2} L${cx + 6},${sy - 1.5} L${cx + 6},${sy + 5.5}Z" fill="${bc}" stroke-linejoin="round"/><rect x="${cx - 1.6}" y="${sy}" width="3.2" height="4" rx="1" fill="${shade(bc, -0.2)}"/>`);
    } else if (a.extra === "necklace") {
      let p = "";
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const x = (1 - t) * (1 - t) * (cx - nw * 0.8) + 2 * (1 - t) * t * cx + t * t * (cx + nw * 0.8);
        const y = (1 - t) * (1 - t) * (sy + 0.5) + 2 * (1 - t) * t * (sy + 9) + t * t * (sy + 0.5);
        p += `<circle cx="${r1(x)}" cy="${r1(y)}" r="1.05" fill="#fffaf0" stroke="#d9cdb4" stroke-width=".3"/>`;
      }
      add(p);
    }

    // ---- Head ----
    if (a.hair !== "hijab") {
      for (const sd of [-1, 1]) {
        add(`<ellipse cx="${r1(cx + sd * (rx - 0.4))}" cy="${cy + 2}" rx="3.3" ry="4.6" fill="${skin}"/><ellipse cx="${r1(cx + sd * (rx - 0.1))}" cy="${cy + 2}" rx="1.6" ry="2.6" fill="${skinSh}"/>`);
      }
    }
    const head = `M${r1(cx - rx)},${cy} C${r1(cx - rx)},${r1(cy - ry * 0.56)} ${r1(cx - rx * 0.55)},${r1(cy - ry)} ${cx},${r1(cy - ry)} C${r1(cx + rx * 0.55)},${r1(cy - ry)} ${r1(cx + rx)},${r1(cy - ry * 0.56)} ${r1(cx + rx)},${cy} C${r1(cx + rx * j)},${r1(cy + ry * 0.62)} ${r1(cx + rx * 0.52 * j)},${r1(cy + ry)} ${cx},${r1(cy + ry)} C${r1(cx - rx * 0.52 * j)},${r1(cy + ry)} ${r1(cx - rx * j)},${r1(cy + ry * 0.62)} ${r1(cx - rx)},${cy}Z`;
    add(`<path d="${head}" fill="${skin}"/>`);
    if (a.build === "plus") add(`<path d="M${cx - 6},${r1(cy + ry + 0.4)} Q${cx},${r1(cy + ry + 3)} ${cx + 6},${r1(cy + ry + 0.4)}" stroke="${skinSh}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);
    if (a.extra === "earrings" && a.hair !== "hijab") {
      for (const sd of [-1, 1]) add(`<circle cx="${r1(cx + sd * (rx - 0.2))}" cy="${cy + 6.6}" r="1.4" fill="#f2c14e" stroke="#c99a1e" stroke-width=".4"/>`);
    }

    // ---- Face ----
    const cheekA = a.marks === "rosy" ? 0.42 : 0.18;
    for (const sd of [-1, 1]) add(`<ellipse cx="${r1(cx + sd * rx * 0.6)}" cy="${r1(cy + ry * 0.33)}" rx="3.4" ry="2.2" fill="#ff6b6b" opacity="${cheekA}"/>`);
    if (a.marks === "freckles") {
      for (const sd of [-1, 1]) {
        for (const [fx, fy] of [[-1.8, -0.6], [0, 0.8], [1.6, -0.4], [0.4, -1.7], [-0.9, 1.5]]) {
          add(`<circle cx="${r1(cx + sd * rx * 0.5 + fx)}" cy="${r1(cy + ry * 0.24 + fy)}" r=".55" fill="${skinDk}" opacity=".75"/>`);
        }
      }
    } else if (a.marks === "mole") {
      add(`<circle cx="${r1(cx + rx * 0.4)}" cy="${r1(cy + ry * 0.5)}" r=".85" fill="${shade(skin, -0.55)}"/>`);
    }
    if (a.age === "senior") {
      add(`<g stroke="${skinDk}" stroke-width="1" fill="none" stroke-linecap="round" opacity=".45"><path d="M${cx - 5},${r1(cy - ry * 0.42)} Q${cx},${r1(cy - ry * 0.5)} ${cx + 5},${r1(cy - ry * 0.42)}"/><path d="M${r1(cx - 6.4)},${my - 3.4} Q${r1(cx - 7.6)},${my - 0.4} ${r1(cx - 6.2)},${my + 1.8}"/><path d="M${r1(cx + 6.4)},${my - 3.4} Q${r1(cx + 7.6)},${my - 0.4} ${r1(cx + 6.2)},${my + 1.8}"/><path d="M${r1(cx - eyeDx - 4.6)},${eyeY - 0.5} l-1.6,-1 M${r1(cx - eyeDx - 4.6)},${eyeY + 1} l-1.6,.8 M${r1(cx + eyeDx + 4.6)},${eyeY - 0.5} l1.6,-1 M${r1(cx + eyeDx + 4.6)},${eyeY + 1} l1.6,.8"/></g>`);
    }

    // Eyes
    const open = (x, big = false) => {
      const sx = r1((big ? 3.7 : 3.3) * s), syE = r1((big ? 4.3 : 3.7) * s), ir = r1((big ? 1.9 : 2.4) * s);
      return `<ellipse cx="${x}" cy="${eyeY}" rx="${sx}" ry="${syE}" fill="#fff"/><circle cx="${x}" cy="${r1(eyeY + 0.3)}" r="${ir}" fill="${eyeC}"/><circle cx="${x}" cy="${r1(eyeY + 0.3)}" r="${r1(ir * 0.5)}" fill="#1a1210"/><circle cx="${r1(x + 0.9 * s)}" cy="${r1(eyeY - 0.8 * s)}" r="${r1(0.75 * s)}" fill="#fff"/><path d="M${r1(x - sx - 0.3)},${r1(eyeY - 0.6)} Q${x},${r1(eyeY - syE - 1.3)} ${r1(x + sx + 0.3)},${r1(eyeY - 0.6)}" stroke="#2a1b12" stroke-width="1.15" fill="none" stroke-linecap="round"/>`;
    };
    const closedHappy = (x) => `<path d="M${r1(x - 3.2 * s)},${r1(eyeY + 1)} Q${x},${r1(eyeY - 3 * s)} ${r1(x + 3.2 * s)},${r1(eyeY + 1)}" stroke="#2a1b12" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
    const content = (x) => `<path d="M${r1(x - 3.2 * s)},${r1(eyeY - 0.6)} Q${x},${r1(eyeY + 2.4 * s)} ${r1(x + 3.2 * s)},${r1(eyeY - 0.6)}" stroke="#2a1b12" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    const lx = r1(cx - eyeDx), rxE = r1(cx + eyeDx);
    const eyesByExpr = {
      happy: () => open(lx) + open(rxE),
      joyful: () => closedHappy(lx) + closedHappy(rxE),
      wink: () => open(lx) + closedHappy(rxE),
      calm: () => content(lx) + content(rxE),
      cheeky: () => open(lx) + open(rxE),
      surprised: () => open(lx, true) + open(rxE, true),
    };
    add(eyesByExpr[a.expression]());

    // Eyebrows
    const browY = eyeY - 6.3 * s;
    const browLift = { joyful: 1.2, surprised: 2.2 }[a.expression] || 0;
    const browPath = (x, lift) => `<path d="M${r1(x - 3.7)},${r1(browY + 0.9 - lift)} Q${x},${r1(browY - 1.4 - lift)} ${r1(x + 3.7)},${r1(browY + 0.6 - lift)}" stroke="${brow}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
    add(browPath(lx, browLift) + browPath(rxE, a.expression === "cheeky" ? 2 : browLift));

    // Nose
    if (a.hat === "antlers") {
      add(`<circle cx="${cx}" cy="${r1(cy + ry * 0.3)}" r="2.9" fill="#e3262f"/><circle cx="${cx - 0.9}" cy="${r1(cy + ry * 0.3 - 0.9)}" r=".8" fill="#fff" opacity=".7"/>`);
    } else {
      add(`<path d="M${cx - 1.7},${r1(cy + ry * 0.3)} Q${cx},${r1(cy + ry * 0.39)} ${cx + 1.7},${r1(cy + ry * 0.3)}" stroke="${skinDk}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`);
    }

    // Mouth
    const mouths = {
      happy: () => `<path d="M${cx - 5},${my - 1.2} Q${cx},${my + 4.2} ${cx + 5},${my - 1.2}" stroke="${lip}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
      joyful: () => {
        const d = `M${cx - 6},${my - 1.6} Q${cx},${my + 8} ${cx + 6},${my - 1.6}Z`;
        defs.push(`<clipPath id="${id}m"><path d="${d}"/></clipPath>`);
        return `<path d="${d}" fill="#6b1f24"/><g clip-path="url(#${id}m)"><rect x="${cx - 6}" y="${my - 2}" width="12" height="2.8" fill="#fff"/><ellipse cx="${cx}" cy="${my + 4.8}" rx="3.4" ry="2.3" fill="#e86a7a"/></g>`;
      },
      surprised: () => `<ellipse cx="${cx}" cy="${my + 0.8}" rx="2.5" ry="3.1" fill="#6b1f24"/>`,
      cheeky: () => `<path d="M${cx - 4.5},${my + 0.5} Q${cx + 0.5},${my + 3.6} ${cx + 5},${my - 1.8}" stroke="${lip}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
      calm: () => `<path d="M${cx - 3.4},${my} Q${cx},${my + 2.2} ${cx + 3.4},${my}" stroke="${lip}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    };
    mouths.wink = mouths.joyful;
    add(mouths[a.expression]());

    // ---- Facial hair ----
    const beardShape = `M${r1(cx - rx + 0.5)},${cy - 1} C${r1(cx - rx * j)},${r1(cy + ry * 0.72)} ${r1(cx - rx * 0.55)},${r1(cy + ry + 4)} ${cx},${r1(cy + ry + 4)} C${r1(cx + rx * 0.55)},${r1(cy + ry + 4)} ${r1(cx + rx * j)},${r1(cy + ry * 0.72)} ${r1(cx + rx - 0.5)},${cy - 1} L${r1(cx + rx - 3)},${cy + 1} C${r1(cx + rx * 0.72)},${r1(cy + ry * 0.5)} ${r1(cx + rx * 0.35)},${r1(cy + ry * 0.66)} ${cx},${r1(cy + ry * 0.68)} C${r1(cx - rx * 0.35)},${r1(cy + ry * 0.66)} ${r1(cx - rx * 0.72)},${r1(cy + ry * 0.5)} ${r1(cx - rx + 3)},${cy + 1}Z`;
    const mustache = (k = 1) => `<path d="M${r1(cx - 6.5 * k)},${my - 1.2} C${r1(cx - 5 * k)},${r1(my - 4.6 * k)} ${r1(cx - 1.5)},${r1(my - 4.2 * k)} ${cx},${r1(my - 2.8)} C${r1(cx + 1.5)},${r1(my - 4.2 * k)} ${r1(cx + 5 * k)},${r1(my - 4.6 * k)} ${r1(cx + 6.5 * k)},${my - 1.2} C${r1(cx + 4 * k)},${my - 2.4} ${cx + 1.5},${my - 1.8} ${cx},${my - 1.4} C${cx - 1.5},${my - 1.8} ${r1(cx - 4 * k)},${my - 2.4} ${r1(cx - 6.5 * k)},${my - 1.2}Z" fill="${hair}"/>`;
    if (a.facial === "stubble") {
      add(`<path d="${beardShape}" fill="${hairDk}" opacity=".28"/><path d="M${cx - 6},${my - 2.2} Q${cx},${my - 4.6} ${cx + 6},${my - 2.2} Q${cx},${my - 1.6} ${cx - 6},${my - 2.2}Z" fill="${hairDk}" opacity=".28"/>`);
    } else if (a.facial === "mustache") {
      add(mustache());
    } else if (a.facial === "goatee") {
      add(mustache(0.85) + `<path d="M${cx - 3.5},${my + 3.2} Q${cx},${my + 2.2} ${cx + 3.5},${my + 3.2} L${cx + 2.6},${r1(cy + ry + 1.5)} Q${cx},${r1(cy + ry + 3.2)} ${cx - 2.6},${r1(cy + ry + 1.5)}Z" fill="${hair}"/>`);
    } else if (a.facial === "beard") {
      add(`<path d="${beardShape}" fill="${hair}"/>` + mustache());
    } else if (a.facial === "santa") {
      let d = `M${r1(cx - rx - 0.5)},${cy} C${r1(cx - rx - 3)},${r1(cy + ry)} ${r1(cx - rx * 0.85)},${sy + 6} ${r1(cx - rx * 0.6)},${sy + 10}`;
      const n = 5, x0 = cx - rx * 0.6, x1 = cx + rx * 0.6;
      for (let k = 0; k < n; k++) {
        const xa = x0 + ((x1 - x0) * (k + 1)) / n, xm = x0 + ((x1 - x0) * (k + 0.5)) / n;
        d += ` Q${r1(xm)},${sy + 15} ${r1(xa)},${sy + 10}`;
      }
      d += ` C${r1(cx + rx * 0.85)},${sy + 6} ${r1(cx + rx + 3)},${r1(cy + ry)} ${r1(cx + rx + 0.5)},${cy}`;
      d += ` L${r1(cx + rx - 3)},${cy + 1} C${r1(cx + rx * 0.72)},${r1(cy + ry * 0.5)} ${r1(cx + rx * 0.35)},${r1(cy + ry * 0.66)} ${cx},${r1(cy + ry * 0.68)} C${r1(cx - rx * 0.35)},${r1(cy + ry * 0.66)} ${r1(cx - rx * 0.72)},${r1(cy + ry * 0.5)} ${r1(cx - rx + 3)},${cy + 1}Z`;
      add(`<path d="${d}" fill="${hair}"/><g stroke="${hairDk}" stroke-width=".7" fill="none" opacity=".35"><path d="M${cx - 6},${r1(cy + ry + 2)} q1,5 -1,9 M${cx + 6},${r1(cy + ry + 2)} q-1,5 1,9 M${cx},${r1(cy + ry + 4)} v8"/></g>` + mustache(1.25));
    }

    // ---- Hair in front ----
    const capOuter = (o) => `M${r1(cx - rx - o)},${cy + 3} C${r1(cx - rx - o)},${r1(cy - ry * 0.75)} ${r1(cx - rx * 0.6)},${r1(cy - ry - o - 1)} ${cx},${r1(cy - ry - o - 1)} C${r1(cx + rx * 0.6)},${r1(cy - ry - o - 1)} ${r1(cx + rx + o)},${r1(cy - ry * 0.75)} ${r1(cx + rx + o)},${cy + 3}`;
    const inner = {
      sweep: ` L${r1(cx + rx - 1.5)},${cy + 3} C${r1(cx + rx - 1)},${r1(cy - ry * 0.35)} ${r1(cx + rx * 0.45)},${r1(cy - ry * 0.62)} ${r1(cx - rx * 0.1)},${r1(cy - ry * 0.48)} C${r1(cx - rx * 0.55)},${r1(cy - ry * 0.36)} ${r1(cx - rx + 1)},${r1(cy - ry * 0.15)} ${r1(cx - rx + 1.5)},${cy + 3}Z`,
      middle: ` L${r1(cx + rx - 1.5)},${cy + 3} C${r1(cx + rx - 1.5)},${r1(cy - ry * 0.25)} ${r1(cx + rx * 0.35)},${r1(cy - ry * 0.62)} ${cx},${r1(cy - ry * 0.7)} C${r1(cx - rx * 0.35)},${r1(cy - ry * 0.62)} ${r1(cx - rx + 1.5)},${r1(cy - ry * 0.25)} ${r1(cx - rx + 1.5)},${cy + 3}Z`,
      bangs: ` L${r1(cx + rx - 1)},${cy + 3} L${r1(cx + rx - 1)},${r1(cy - ry * 0.28)} Q${cx},${r1(cy - ry * 0.1)} ${r1(cx - rx + 1)},${r1(cy - ry * 0.28)} L${r1(cx - rx + 1)},${cy + 3}Z`,
      high: ` L${r1(cx + rx - 1.2)},${cy} C${r1(cx + rx - 1.5)},${r1(cy - ry * 0.45)} ${r1(cx + rx * 0.45)},${r1(cy - ry * 0.78)} ${cx},${r1(cy - ry * 0.78)} C${r1(cx - rx * 0.45)},${r1(cy - ry * 0.78)} ${r1(cx - rx + 1.5)},${r1(cy - ry * 0.45)} ${r1(cx - rx + 1.2)},${cy}Z`,
    };
    const cap = (kind, o = 1.5, extra = "") => `<path d="${capOuter(o)}${inner[kind]}" fill="${hair}" ${extra}/>`;
    const shine = `<path d="M${r1(cx - rx * 0.5)},${r1(cy - ry * 0.86)} Q${r1(cx - rx * 0.1)},${r1(cy - ry - 0.9)} ${r1(cx + rx * 0.35)},${r1(cy - ry * 0.93)}" stroke="${hairHi}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".55"/>`;
    const mirror = (x) => `<g transform="matrix(-1 0 0 1 ${2 * cx} 0)">${x}</g>`;
    const curtain = `<path d="M${r1(cx - rx - 1.8)},${cy - 2} C${r1(cx - rx - 3.5)},${r1(cy + ry * 0.7)} ${r1(cx - rx - 2)},${sy - 2} ${r1(cx - rx + 2)},${sy + 12} L${r1(cx - rx + 7)},${sy + 11} C${r1(cx - rx + 3)},${sy - 4} ${r1(cx - rx + 1.5)},${r1(cy + ry * 0.5)} ${r1(cx - rx * 0.4)},${r1(cy - ry * 0.62)}Z" fill="${hair}"/>`;

    const hairFront = {
      bald: () => (a.age === "baby" ? `<path d="M${cx - 1},${r1(cy - ry * 0.92)} q3,-4.5 4.2,-.4 q-.6,2.2 -2.8,1.2" stroke="${hair}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` : ""),
      balding: () => [-1, 1].map((sd) => `<path d="M${r1(cx + sd * (rx + 1.2))},${cy + 3} C${r1(cx + sd * (rx + 1.6))},${r1(cy - ry * 0.5)} ${r1(cx + sd * rx * 0.75)},${r1(cy - ry * 0.75)} ${r1(cx + sd * rx * 0.5)},${r1(cy - ry * 0.72)} C${r1(cx + sd * rx * 0.75)},${r1(cy - ry * 0.45)} ${r1(cx + sd * (rx - 1.2))},${r1(cy - ry * 0.2)} ${r1(cx + sd * (rx - 1.4))},${cy + 3}Z" fill="${hair}"/>`).join(""),
      buzz: () => cap("high", 0.4, `opacity=".88"`),
      short: () => cap("sweep", 1.8) + `<path d="M${r1(cx - rx * 0.7)},${r1(cy - ry * 0.7)} Q${cx},${r1(cy - ry - 6.5)} ${r1(cx + rx * 0.85)},${r1(cy - ry * 0.62)} Q${r1(cx + rx * 0.2)},${r1(cy - ry * 0.82)} ${r1(cx - rx * 0.7)},${r1(cy - ry * 0.7)}Z" fill="${hair}"/>` + shine,
      sidepart: () => mirror(cap("sweep", 2.2) + `<path d="M${r1(cx - rx * 0.9)},${r1(cy - ry * 0.6)} Q${r1(cx - rx * 0.2)},${r1(cy - ry - 7)} ${r1(cx + rx * 0.95)},${r1(cy - ry * 0.55)} Q${r1(cx + rx * 0.1)},${r1(cy - ry * 0.85)} ${r1(cx - rx * 0.9)},${r1(cy - ry * 0.6)}Z" fill="${hair}"/>`) + `<path d="M${r1(cx - rx * 0.45)},${r1(cy - ry - 1.6)} Q${r1(cx - rx * 0.42)},${r1(cy - ry * 0.8)} ${r1(cx - rx * 0.3)},${r1(cy - ry * 0.62)}" stroke="${hairDk}" stroke-width="1" fill="none" opacity=".7"/>` + shine,
      spiky: () => {
        let pts = "";
        const n = 7;
        for (let k = 0; k <= n * 2; k++) {
          const x = cx - rx * 0.95 + (rx * 1.9 * k) / (n * 2);
          const base = cy - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / (rx + 1)) ** 2)) + 1.5;
          const tip = 5 + 3 * (1 - Math.abs(x - cx) / rx);
          pts += `${r1(x)},${r1(k % 2 ? base - tip : base)} `;
        }
        return `<polygon points="${pts.trim()}" fill="${hair}" stroke="${hair}" stroke-width="1.5" stroke-linejoin="round"/>` + cap("high", 1.2);
      },
      curly: () => {
        let p = cap("sweep", 1.5);
        for (let k = 0; k <= 8; k++) {
          const t = ((165 + k * 26.25) * Math.PI) / 180;
          p += `<circle cx="${r1(cx + Math.cos(t) * (rx + 0.5))}" cy="${r1(cy + Math.sin(t) * (ry + 0.5))}" r="${r1(rx * 0.27)}" fill="${hair}"/>`;
          p += `<circle cx="${r1(cx + Math.cos(t) * (rx - 1.5))}" cy="${r1(cy + Math.sin(t) * (ry - 1.5))}" r="1" fill="${hairDk}" opacity=".35"/>`;
        }
        return p;
      },
      afro: () => cap("high", 2.5),
      bob: () => cap("bangs", 2) + [-1, 1].map((sd) => {
        const piece = `<path d="M${r1(cx - rx - 2)},${cy - 3} C${r1(cx - rx - 4)},${r1(cy + ry * 0.3)} ${r1(cx - rx - 3)},${r1(cy + ry * 0.58)} ${r1(cx - rx + 3.5)},${r1(cy + ry * 0.64)} C${r1(cx - rx + 1)},${r1(cy + ry * 0.3)} ${r1(cx - rx + 1)},${cy} ${r1(cx - rx + 1.5)},${cy - 3}Z" fill="${hair}"/>`;
        return sd < 0 ? piece : mirror(piece);
      }).join("") + shine,
      long: () => cap("middle", 1.8) + curtain + mirror(curtain) + shine,
      wavy: () => cap("middle", 2) + curtain + mirror(curtain) + [-1, 1].map((sd) =>
        `<path d="M${r1(cx + sd * (rx + 1))},${r1(cy + ry * 0.2)} q${-sd * 2},4 0,8 q${sd * 2},4 0,8" stroke="${hairHi}" stroke-width="1" fill="none" opacity=".5"/>`
      ).join("") + shine,
      ponytail: () => cap("middle", 1) + `<circle cx="${r1(cx + rx * 1.05)}" cy="${r1(cy - ry * 0.62)}" r="1.8" fill="${topHi}"/>` + shine,
      pigtails: () => cap("middle", 1.2) + [-1, 1].map((sd) => `<circle cx="${r1(cx + sd * (rx + 1.5))}" cy="${r1(cy - ry * 0.3)}" r="1.9" fill="${topHi}"/>`).join(""),
      bun: () => cap("middle", 1) + shine,
      braids: () => {
        let p = cap("middle", 1.2);
        const start = cy + ry * 0.25, n = Math.ceil((sy + 8 - start) / 4.6);
        for (const sd of [-1, 1]) {
          for (let k = 0; k < n; k++) {
            p += `<ellipse cx="${r1(cx + sd * (rx + 0.5 - k * 0.3))}" cy="${r1(start + k * 4.6)}" rx="3.3" ry="2.9" fill="${hair}" stroke="${hairDk}" stroke-width=".6"/>`;
          }
          p += `<circle cx="${r1(cx + sd * (rx + 0.5 - n * 0.3))}" cy="${r1(start + n * 4.6 - 1.5)}" r="1.5" fill="${topHi}"/>`;
        }
        return p;
      },
      locs: () => cap("middle", 1.5) + [-1, 1].map((sd) =>
        [0, 1].map((k) => `<rect x="${r1(cx + sd * (rx - 1.5 + k * 4.2) - 2.3)}" y="${cy}" width="4.6" height="${r1(sy + 10 - cy)}" rx="2.3" fill="${hair}" stroke="${hairDk}" stroke-width=".6"/>`).join("")
      ).join(""),
      hijab: () => "",
    };
    add(hairFront[a.hair]());

    // Hijab: fabric framing the face and draping over the shoulders
    if (a.hair === "hijab") {
      const o = rx + 4.5;
      const d = `M${r1(cx - w * 0.85)},${sy + 14} C${r1(cx - o - 2)},${sy} ${r1(cx - o)},${r1(cy + ry * 0.5)} ${r1(cx - o)},${cy} C${r1(cx - o)},${r1(cy - ry * 0.75)} ${r1(cx - o * 0.6)},${r1(cy - ry - 4.5)} ${cx},${r1(cy - ry - 4.5)} C${r1(cx + o * 0.6)},${r1(cy - ry - 4.5)} ${r1(cx + o)},${r1(cy - ry * 0.75)} ${r1(cx + o)},${cy} C${r1(cx + o)},${r1(cy + ry * 0.5)} ${r1(cx + o + 2)},${sy} ${r1(cx + w * 0.85)},${sy + 14}Z`;
      const hole = `M${cx},${r1(cy - ry * 0.72)} C${r1(cx + rx * 0.62)},${r1(cy - ry * 0.72)} ${r1(cx + rx * 0.9)},${r1(cy - ry * 0.2)} ${r1(cx + rx * 0.88)},${r1(cy + ry * 0.25)} C${r1(cx + rx * 0.82)},${r1(cy + ry * 0.75)} ${r1(cx + rx * 0.45)},${r1(cy + ry * 0.98)} ${cx},${r1(cy + ry * 0.98)} C${r1(cx - rx * 0.45)},${r1(cy + ry * 0.98)} ${r1(cx - rx * 0.82)},${r1(cy + ry * 0.75)} ${r1(cx - rx * 0.88)},${r1(cy + ry * 0.25)} C${r1(cx - rx * 0.9)},${r1(cy - ry * 0.2)} ${r1(cx - rx * 0.62)},${r1(cy - ry * 0.72)} ${cx},${r1(cy - ry * 0.72)}Z`;
      add(`<path d="${d} ${hole}" fill="${hair}" fill-rule="evenodd"/><path d="${hole}" fill="none" stroke="${hairDk}" stroke-width="1" opacity=".5"/><path d="M${r1(cx - o + 3)},${sy + 2} Q${cx},${sy + 9} ${r1(cx + o - 3)},${sy + 2}" stroke="${hairDk}" stroke-width=".9" fill="none" opacity=".4"/>`);
    }

    // ---- Glasses ----
    if (a.glasses !== "none") {
      const frame = a.glasses === "sunglasses" ? "#141414" : "#2b2b2b";
      const lens = a.glasses === "sunglasses" ? `fill="#1d1d1d" fill-opacity=".92"` : `fill="#fff" fill-opacity=".18"`;
      const gw = r1(5.4 * s);
      let p = "";
      for (const x of [lx, rxE]) {
        p += a.glasses === "round"
          ? `<circle cx="${x}" cy="${eyeY}" r="${gw}" ${lens} stroke="${frame}" stroke-width="1.3"/>`
          : `<rect x="${r1(x - gw - 0.4)}" y="${r1(eyeY - gw * 0.78)}" width="${r1(2 * gw + 0.8)}" height="${r1(gw * 1.56)}" rx="${a.glasses === "sunglasses" ? 3 : 2}" ${lens} stroke="${frame}" stroke-width="1.3"/>`;
        if (a.glasses === "sunglasses") p += `<path d="M${r1(x - gw + 1.5)},${r1(eyeY - 1.8)} l2.5,-1.4" stroke="#fff" stroke-width=".9" opacity=".45" stroke-linecap="round"/>`;
      }
      p += `<path d="M${r1(lx + gw)},${r1(eyeY - 0.6)} Q${cx},${r1(eyeY - 2.4)} ${r1(rxE - gw)},${r1(eyeY - 0.6)}" stroke="${frame}" stroke-width="1.3" fill="none"/>`;
      p += `<path d="M${r1(lx - gw)},${eyeY} L${r1(cx - rx + 0.6)},${r1(eyeY - 1)} M${r1(rxE + gw)},${eyeY} L${r1(cx + rx - 0.6)},${r1(eyeY - 1)}" stroke="${frame}" stroke-width="1.2"/>`;
      add(p);
    }

    // ---- Headwear ----
    const brimY = r1(cy - ry * 0.52);
    const hats = {
      santa: () => {
        const tipX = r1(cx + rx * 1.25), tipY = r1(cy - ry * 1.25);
        let fluff = "";
        for (let x = cx - rx - 2; x <= cx + rx + 2.5; x += 3.6) fluff += `<circle cx="${r1(x)}" cy="${r1(brimY + ((x * 7) % 3) - 1)}" r="2.3" fill="#fff"/>`;
        return `<path d="M${r1(cx - rx - 2)},${brimY} C${r1(cx - rx)},${r1(cy - ry * 1.5)} ${r1(cx + rx * 0.2)},${r1(cy - ry * 1.9)} ${tipX},${tipY} C${r1(cx + rx * 1.35)},${r1(cy - ry * 1.05)} ${r1(cx + rx * 0.9)},${r1(cy - ry * 1.1)} ${r1(cx + rx * 0.62)},${r1(cy - ry * 1.18)} C${r1(cx + rx * 0.9)},${r1(cy - ry * 0.9)} ${r1(cx + rx + 2)},${r1(brimY - 2)} ${r1(cx + rx + 2)},${brimY}Z" fill="#c8242b"/>`
          + `<path d="M${r1(cx - rx - 1)},${brimY} C${r1(cx - rx + 1)},${r1(cy - ry * 1.3)} ${r1(cx - rx * 0.2)},${r1(cy - ry * 1.55)} ${r1(cx + rx * 0.35)},${r1(cy - ry * 1.6)}" stroke="#9b1a20" stroke-width="2" fill="none" opacity=".55"/>`
          + `<rect x="${r1(cx - rx - 4)}" y="${r1(brimY - 3.5)}" width="${r1(2 * rx + 8)}" height="7" rx="3.5" fill="#fff"/>${fluff}`
          + `<circle cx="${tipX}" cy="${tipY}" r="3.8" fill="#fff"/><circle cx="${r1(tipX - 1)}" cy="${r1(tipY - 1)}" r="1.4" fill="#f1f1f1"/>`;
      },
      elf: () => {
        let zig = `M${r1(cx - rx - 2.5)},${r1(brimY - 3)} L${r1(cx + rx + 2.5)},${r1(brimY - 3)}`;
        const n = 8;
        for (let k = n; k >= 0; k--) zig += ` L${r1(cx - rx - 2.5 + ((2 * rx + 5) * k) / n)},${r1(brimY + (k % 2 ? 4.5 : 2))}`;
        const tipX = r1(cx + rx * 1.2), tipY = r1(cy - ry * 1.55);
        return `<path d="M${r1(cx - rx - 1)},${brimY} Q${r1(cx - rx * 0.1)},${r1(cy - ry * 1.3)} ${tipX},${tipY} Q${r1(cx + rx * 0.5)},${r1(cy - ry * 1.02)} ${r1(cx + rx + 1)},${brimY}Z" fill="#1f8a4c"/>`
          + `<path d="${zig}Z" fill="#c0262d"/><circle cx="${r1(cx - rx * 0.4)}" cy="${r1(brimY - 0.5)}" r=".9" fill="#fff"/><circle cx="${r1(cx + rx * 0.4)}" cy="${r1(brimY - 0.5)}" r=".9" fill="#fff"/>`
          + `<circle cx="${tipX}" cy="${tipY}" r="2.7" fill="#f2c14e" stroke="#c99a1e" stroke-width=".5"/><path d="M${r1(tipX - 1)},${r1(tipY + 0.6)} h2" stroke="#7a5a10" stroke-width=".6"/>`;
      },
      beanie: () => {
        let ribs = "";
        for (let x = cx - rx; x <= cx + rx + 0.5; x += 3) ribs += `<line x1="${r1(x)}" y1="${r1(brimY - 0.5)}" x2="${r1(x)}" y2="${r1(brimY + 5.5)}"/>`;
        return `<path d="M${r1(cx - rx - 1.5)},${r1(brimY + 3)} C${r1(cx - rx - 1.5)},${r1(cy - ry * 1.5)} ${r1(cx + rx + 1.5)},${r1(cy - ry * 1.5)} ${r1(cx + rx + 1.5)},${r1(brimY + 3)}Z" fill="${top}"/>`
          + `<rect x="${r1(cx - rx - 2.5)}" y="${r1(brimY - 1)}" width="${r1(2 * rx + 5)}" height="7.5" rx="3.2" fill="${topDk}"/><g stroke="${shade(top, -0.38)}" stroke-width=".6" opacity=".6">${ribs}</g>`
          + `<circle cx="${cx}" cy="${r1(cy - ry * 1.36)}" r="4.2" fill="#fff"/>`;
      },
      antlers: () => {
        let p = `<path d="M${r1(cx - rx - 0.5)},${r1(cy - ry * 0.3)} Q${cx},${r1(cy - ry * 1.38)} ${r1(cx + rx + 0.5)},${r1(cy - ry * 0.3)}" stroke="#6b4228" stroke-width="2.2" fill="none"/>`;
        for (const sd of [-1, 1]) {
          p += `<path d="M${r1(cx + sd * rx * 0.45)},${r1(cy - ry * 0.85)} C${r1(cx + sd * rx * 0.55)},${r1(cy - ry * 1.3)} ${r1(cx + sd * rx * 0.9)},${r1(cy - ry * 1.45)} ${r1(cx + sd * rx * 1.1)},${r1(cy - ry * 1.62)} M${r1(cx + sd * rx * 0.62)},${r1(cy - ry * 1.2)} L${r1(cx + sd * rx * 0.38)},${r1(cy - ry * 1.52)} M${r1(cx + sd * rx * 0.86)},${r1(cy - ry * 1.42)} L${r1(cx + sd * rx * 0.98)},${r1(cy - ry * 1.76)}" stroke="#8b5a2b" stroke-width="3" fill="none" stroke-linecap="round"/>`;
          p += `<ellipse cx="${r1(cx + sd * rx * 0.98)}" cy="${r1(cy - ry * 0.72)}" rx="2.4" ry="4" fill="#a8743f" transform="rotate(${sd * 40} ${r1(cx + sd * rx * 0.98)} ${r1(cy - ry * 0.72)})"/>`;
        }
        return p;
      },
      holly: () => {
        const hx = r1(cx - rx * 0.55), hy = r1(cy - ry * 0.95);
        return `<path d="M${r1(cx - rx - 0.5)},${r1(cy - ry * 0.25)} Q${cx},${r1(cy - ry * 1.38)} ${r1(cx + rx + 0.5)},${r1(cy - ry * 0.25)}" stroke="#c0262d" stroke-width="2.2" fill="none"/>`
          + `<ellipse cx="${r1(hx - 3)}" cy="${hy}" rx="4.2" ry="2.2" fill="#1f7a4a" transform="rotate(-25 ${r1(hx - 3)} ${hy})"/><ellipse cx="${r1(hx + 3)}" cy="${r1(hy - 1)}" rx="4.2" ry="2.2" fill="#2a9a5c" transform="rotate(20 ${r1(hx + 3)} ${r1(hy - 1)})"/>`
          + `<circle cx="${hx}" cy="${r1(hy + 0.5)}" r="1.6" fill="#e3262f"/><circle cx="${r1(hx + 1.7)}" cy="${r1(hy + 1.8)}" r="1.4" fill="#e3262f"/><circle cx="${r1(hx - 1.5)}" cy="${r1(hy + 2)}" r="1.4" fill="#e3262f"/>`;
      },
      bow: () => {
        const bx = r1(cx + rx * 0.5), by = r1(cy - ry * 0.95);
        return `<path d="M${bx},${by} C${bx - 3},${by - 6} ${bx - 9},${by - 3} ${bx - 7},${by + 2} C${bx - 5},${by + 4} ${bx - 2},${by + 2} ${bx},${by}Z M${bx},${by} C${bx + 3},${by - 6} ${bx + 9},${by - 3} ${bx + 7},${by + 2} C${bx + 5},${by + 4} ${bx + 2},${by + 2} ${bx},${by}Z" fill="#d6283a"/>`
          + `<path d="M${bx - 1},${by + 1} l-2.5,5.5 M${bx + 1},${by + 1} l2.5,5.5" stroke="#d6283a" stroke-width="1.8" stroke-linecap="round"/><circle cx="${bx}" cy="${by}" r="2" fill="#a81d2c"/>`;
      },
      earmuffs: () => {
        let p = `<path d="M${r1(cx - rx - 1)},${cy} Q${cx},${r1(cy - ry * 1.55)} ${r1(cx + rx + 1)},${cy}" stroke="#555" stroke-width="2" fill="none"/>`;
        for (const sd of [-1, 1]) p += `<circle cx="${r1(cx + sd * (rx + 1))}" cy="${cy + 1.5}" r="5.6" fill="${top}" stroke="#fff" stroke-width="1.6" stroke-dasharray="1.4 1"/>`;
        return p;
      },
    };
    if (hats[a.hat]) add(hats[a.hat]());

    const L2 = AGE[a.age];
    const view = crop === "head" ? `${r1(cx - 27)} ${r1(L2.cy - 31)} 54 54` : "5 5 90 90";
    return `<svg viewBox="${view}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs.join("")}</defs>${out.join("")}</svg>`;
  }

  return { SECTIONS, GROUPS, DEFAULT, random, normalize, svg };
})();
