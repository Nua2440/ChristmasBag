// Builds simple illustrated SVG avatars from a few choices
// (age, body size, skin tone, hair style and colour, facial hair, glasses, hat, sweater).
window.Avatar = (() => {
  "use strict";

  const SKIN = {
    s1: ["Very light", "#ffe0c4"],
    s2: ["Light", "#f1c27d"],
    s3: ["Medium light", "#e0ac69"],
    s4: ["Medium", "#c68642"],
    s5: ["Medium dark", "#8d5524"],
    s6: ["Dark", "#5c3a21"],
  };
  const HAIR_COLOR = {
    black: ["Black", "#1f1a17"],
    darkbrown: ["Dark brown", "#4a2f1f"],
    brown: ["Brown", "#7b4a2a"],
    red: ["Red", "#b4472b"],
    blonde: ["Blonde", "#e6c46f"],
    gray: ["Gray", "#a7a7a7"],
    white: ["White", "#f2f2f2"],
    pink: ["Pink", "#f08cc0"],
  };
  const TOP = {
    red: ["Red", "#c0262d"],
    green: ["Green", "#1f7a4a"],
    blue: ["Blue", "#2d6cc0"],
    purple: ["Purple", "#7b4bb3"],
    gold: ["Gold", "#e0a526"],
    gray: ["Gray", "#6b6f76"],
  };

  // The choices offered in the builder. "preview" groups show a mini avatar; "swatch" groups show a colour.
  const GROUPS = [
    { key: "age", label: "Age", type: "preview", values: { baby: "Baby", kid: "Kid", adult: "Adult" } },
    { key: "build", label: "Size", type: "preview", values: { slim: "Slim", average: "Average", broad: "Broad" } },
    { key: "skin", label: "Skin tone", type: "swatch", values: SKIN },
    {
      key: "hair", label: "Hair style", type: "preview",
      values: { bald: "Bald", short: "Short", curly: "Curly", long: "Long", bun: "Bun", pigtails: "Pigtails", afro: "Afro" },
    },
    { key: "hairColor", label: "Hair colour", type: "swatch", values: HAIR_COLOR },
    { key: "facial", label: "Facial hair", type: "preview", values: { none: "None", mustache: "Mustache", beard: "Beard" } },
    { key: "glasses", label: "Glasses", type: "preview", values: { no: "No", yes: "Yes" } },
    { key: "hat", label: "Santa hat", type: "preview", values: { no: "No", yes: "Yes" } },
    { key: "top", label: "Sweater", type: "swatch", values: TOP },
  ];

  const DEFAULT = {
    age: "adult", build: "average", skin: "s3", hair: "short", hairColor: "brown",
    facial: "none", glasses: "no", hat: "no", top: "red",
  };

  const pick = (obj) => {
    const keys = Object.keys(obj);
    return keys[Math.floor(Math.random() * keys.length)];
  };

  function random() {
    const a = {};
    for (const g of GROUPS) a[g.key] = pick(g.values);
    // Keep the random ones mostly plain: extras are occasional.
    a.facial = Math.random() < 0.2 && a.age === "adult" ? (Math.random() < 0.5 ? "beard" : "mustache") : "none";
    a.glasses = Math.random() < 0.25 ? "yes" : "no";
    a.hat = Math.random() < 0.3 ? "yes" : "no";
    if (a.hairColor === "pink" && Math.random() < 0.7) a.hairColor = "brown";
    return a;
  }

  function normalize(a) {
    const out = { ...DEFAULT };
    if (a && typeof a === "object") {
      for (const g of GROUPS) {
        if (Object.prototype.hasOwnProperty.call(g.values, a[g.key])) out[g.key] = a[g.key];
      }
    }
    return out;
  }

  const r1 = (n) => Math.round(n * 10) / 10;

  function svg(input) {
    const a = normalize(input);
    const skin = SKIN[a.skin][1];
    const hairC = HAIR_COLOR[a.hairColor][1];
    const topC = TOP[a.top][1];
    const buildW = { slim: 15, average: 19, broad: 24 }[a.build];
    const headW = { slim: 0.94, average: 1, broad: 1.08 }[a.build];

    const L = {
      adult: { cy: 27, r: 12, bodyY: 64, bodyRy: 16, bodyScale: 1 },
      kid: { cy: 30, r: 13, bodyY: 66, bodyRy: 13, bodyScale: 0.8 },
      baby: { cy: 32, r: 15, bodyY: 68, bodyRy: 12, bodyScale: 0.72 },
    }[a.age];
    const cx = 32, cy = L.cy, ry = L.r, rx = r1(L.r * headW);

    const parts = [];
    const add = (s) => parts.push(s);

    // Hair that sits behind the head
    if (a.hair === "afro") add(`<circle cx="${cx}" cy="${r1(cy - ry * 0.25)}" r="${r1(rx * 1.5)}" fill="${hairC}"/>`);

    // Body (sweater) with a few snowflake dots
    const bRx = r1(buildW * L.bodyScale);
    add(`<ellipse cx="${cx}" cy="${L.bodyY}" rx="${bRx}" ry="${L.bodyRy}" fill="${topC}"/>`);
    const chestY = r1(L.bodyY - L.bodyRy * 0.45);
    for (const dx of [-0.45, 0, 0.45]) add(`<circle cx="${r1(cx + bRx * dx)}" cy="${chestY}" r="1.3" fill="#fff" opacity=".8"/>`);

    if (a.hair === "long") {
      add(`<path d="M${r1(cx - rx - 2)},${cy - 2} L${r1(cx - rx - 3)},${r1(cy + ry + 10)} Q${cx},${r1(cy + ry + 14)} ${r1(cx + rx + 3)},${r1(cy + ry + 10)} L${r1(cx + rx + 2)},${cy - 2}Z" fill="${hairC}"/>`);
    }
    if (a.hair === "pigtails") {
      for (const s of [-1, 1]) add(`<circle cx="${r1(cx + s * (rx + 3))}" cy="${r1(cy - ry * 0.15)}" r="${r1(rx * 0.4)}" fill="${hairC}"/>`);
    }

    // Neck, ears, head
    add(`<rect x="${r1(cx - 3.5)}" y="${r1(cy + ry - 3)}" width="7" height="8" fill="${skin}"/>`);
    for (const s of [-1, 1]) add(`<circle cx="${r1(cx + s * rx)}" cy="${cy + 1}" r="${r1(ry * 0.22)}" fill="${skin}"/>`);
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/>`);

    // Face
    const eyeY = r1(cy + ry * 0.05);
    const eyeDx = rx * 0.38;
    for (const s of [-1, 1]) {
      add(`<circle cx="${r1(cx + s * eyeDx)}" cy="${eyeY}" r="1.5" fill="#2b1d14"/>`);
      add(`<circle cx="${r1(cx + s * rx * 0.58)}" cy="${r1(cy + ry * 0.38)}" r="2.3" fill="#ff6f6f" opacity=".3"/>`);
    }
    add(`<path d="M${r1(cx - rx * 0.25)},${r1(cy + ry * 0.42)} Q${cx},${r1(cy + ry * 0.64)} ${r1(cx + rx * 0.25)},${r1(cy + ry * 0.42)}" stroke="#7a3b2e" stroke-width="1.4" fill="none" stroke-linecap="round"/>`);

    // Hair on top of the head
    const cap = `<path d="M${r1(cx - rx - 1)},${cy + 2} A${rx + 1},${ry + 1} 0 0 1 ${r1(cx + rx + 1)},${cy + 2} Q${r1(cx + rx * 0.35)},${r1(cy - ry * 0.75)} ${r1(cx - rx * 0.15)},${r1(cy - ry * 0.45)} Q${r1(cx - rx * 0.65)},${r1(cy - ry * 0.25)} ${r1(cx - rx - 1)},${cy + 2}Z" fill="${hairC}"/>`;
    if (a.hair !== "bald") add(cap);
    if (a.hair === "curly") {
      for (let i = 0; i <= 6; i++) {
        const t = Math.PI + (i * Math.PI) / 6;
        add(`<circle cx="${r1(cx + Math.cos(t) * rx * 0.95)}" cy="${r1(cy + Math.sin(t) * ry * 0.95)}" r="${r1(rx * 0.32)}" fill="${hairC}"/>`);
      }
    }
    if (a.hair === "bun") add(`<circle cx="${cx}" cy="${r1(cy - ry - 2.5)}" r="${r1(rx * 0.42)}" fill="${hairC}"/>`);

    // Facial hair
    if (a.facial === "beard") {
      add(`<path d="M${r1(cx - rx)},${cy} Q${cx},${r1(cy + ry * 1.9)} ${r1(cx + rx)},${cy} L${r1(cx + rx * 0.75)},${cy + 2} Q${cx},${r1(cy + ry * 1.1)} ${r1(cx - rx * 0.75)},${cy + 2}Z" fill="${hairC}"/>`);
    }
    if (a.facial === "beard" || a.facial === "mustache") {
      add(`<ellipse cx="${cx}" cy="${r1(cy + ry * 0.33)}" rx="${r1(rx * 0.32)}" ry="${r1(ry * 0.1)}" fill="${hairC}"/>`);
    }

    if (a.glasses === "yes") {
      const gr = r1(rx * 0.25);
      for (const s of [-1, 1]) add(`<circle cx="${r1(cx + s * eyeDx)}" cy="${eyeY}" r="${gr}" fill="rgba(255,255,255,.25)" stroke="#3a2a20" stroke-width="1.3"/>`);
      add(`<line x1="${r1(cx - eyeDx + gr)}" y1="${eyeY}" x2="${r1(cx + eyeDx - gr)}" y2="${eyeY}" stroke="#3a2a20" stroke-width="1.3"/>`);
    }

    if (a.hat === "yes") {
      const brimY = r1(cy - ry * 0.55);
      const tipX = r1(cx + rx * 1.1), tipY = r1(cy - ry * 1.35);
      add(`<path d="M${r1(cx - rx - 1)},${brimY} Q${r1(cx - rx * 0.2)},${r1(cy - ry * 2)} ${tipX},${tipY} Q${r1(cx + rx * 0.5)},${r1(cy - ry * 1.1)} ${r1(cx + rx + 1)},${brimY}Z" fill="#c0262d"/>`);
      add(`<rect x="${r1(cx - rx - 3)}" y="${r1(brimY - 3)}" width="${r1(rx * 2 + 6)}" height="6" rx="3" fill="#fff"/>`);
      add(`<circle cx="${tipX}" cy="${tipY}" r="3.2" fill="#fff"/>`);
    }

    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join("")}</svg>`;
  }

  return { GROUPS, DEFAULT, random, normalize, svg };
})();
