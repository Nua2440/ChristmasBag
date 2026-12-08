// Winter background: dusk sky, mountains and a cabin, a sledding hill on the left
// and a frozen pond with a hockey game on the right. Drawn as SVG layers so the
// hill stays pinned to the left edge and the pond to the right on any screen.
(function () {
  const host = document.getElementById("scene");
  if (!host) return;

  // Same picture on every visit: seeded random.
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (a, b) => a + rand() * (b - a);
  const r1 = (n) => Math.round(n * 10) / 10;

  // Point and slope angle on a cubic curve [[x0,y0],[x1,y1],[x2,y2],[x3,y3]].
  function onCurve(c, t) {
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    const d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t];
    const x = k.reduce((s, w, i) => s + w * c[i][0], 0);
    const y = k.reduce((s, w, i) => s + w * c[i][1], 0);
    const dx = d.reduce((s, w, i) => s + w * c[i][0], 0);
    const dy = d.reduce((s, w, i) => s + w * c[i][1], 0);
    return { x: r1(x), y: r1(y), a: r1((Math.atan2(dy, dx) * 180) / Math.PI) };
  }
  const curvePath = (c) => `M${c[0]} C${c[1]} ${c[2]} ${c[3]}`;

  // ---------- Little things ----------
  const SKIN = ["#f6d7c3", "#eac0a0", "#d9a27e", "#b97c55", "#8d5a3b", "#5e3b26"];
  const skin = () => SKIN[Math.floor(rand() * SKIN.length)];

  function pine(x, y, h, { color = "#1e4a3c", snow = true, lights = false } = {}) {
    const w = h * 0.55;
    let s = `<g transform="translate(${r1(x)} ${r1(y)})">`;
    s += `<rect x="${r1(-h * 0.05)}" y="${r1(-h * 0.14)}" width="${r1(h * 0.1)}" height="${r1(h * 0.14)}" fill="#4a3226"/>`;
    for (let i = 0; i < 3; i++) {
      const top = -h + i * h * 0.26;
      const bot = -h * 0.1 - (2 - i) * h * 0.18;
      const half = (w / 2) * (0.55 + i * 0.22);
      s += `<path d="M0 ${r1(top)} L${r1(half)} ${r1(bot)} L${r1(-half)} ${r1(bot)}Z" fill="${color}"/>`;
      if (snow) s += `<path d="M0 ${r1(top)} L${r1(half * 0.5)} ${r1(top + (bot - top) * 0.5)} L${r1(half * 0.15)} ${r1(top + (bot - top) * 0.42)} L${r1(-half * 0.2)} ${r1(top + (bot - top) * 0.52)} L${r1(-half * 0.5)} ${r1(top + (bot - top) * 0.45)}Z" fill="#eef4fb" opacity="0.9"/>`;
    }
    if (lights) {
      const cols = ["#ff5a5a", "#ffd84b", "#5affa0", "#6ab8ff", "#ff8be0"];
      for (let i = 0; i < 16; i++) {
        const f = 0.2 + (i / 16) * 0.75;
        const yy = -h + f * h * 0.88;
        const xx = (rand() - 0.5) * w * f * 0.9;
        s += `<circle class="bulb b${i % 3}" cx="${r1(xx)}" cy="${r1(yy)}" r="${r1(h * 0.022)}" fill="${cols[i % cols.length]}"/>`;
      }
      s += `<path d="M0 ${r1(-h - h * 0.09)} l${r1(h * 0.03)} ${r1(h * 0.065)} l${r1(h * 0.07)} 0 l${r1(-h * 0.055)} ${r1(h * 0.04)} l${r1(h * 0.02)} ${r1(h * 0.07)} l${r1(-h * 0.065)} ${r1(-h * 0.045)} l${r1(-h * 0.065)} ${r1(h * 0.045)} l${r1(h * 0.02)} ${r1(-h * 0.07)} l${r1(-h * 0.055)} ${r1(-h * 0.04)} l${r1(h * 0.07)} 0Z" fill="#ffd84b" class="star"/>`;
    }
    return s + "</g>";
  }

  // A person standing, feet at 0,0, facing right. ~40 units tall at scale 1.
  function person({ coat, pants = "#2d3550", hat = "#c0262d", scarf = "#f2c14e", sk = skin(), helmet = false, arms = [[-10, -17], [10, -17]] }) {
    let s = "";
    s += `<rect x="-5" y="-15" width="4.2" height="15" rx="2" fill="${pants}"/><rect x="0.8" y="-15" width="4.2" height="15" rx="2" fill="${pants}"/>`;
    s += `<ellipse cx="-2.8" cy="-0.6" rx="3.4" ry="1.8" fill="#2a1d16"/><ellipse cx="3.4" cy="-0.6" rx="3.4" ry="1.8" fill="#2a1d16"/>`;
    s += `<line x1="-5" y1="-27" x2="${arms[0][0]}" y2="${arms[0][1]}" stroke="${coat}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<path d="M-7.5 -13 L-6.5 -27 Q0 -31 6.5 -27 L7.5 -13 Z" fill="${coat}"/>`;
    s += `<line x1="5" y1="-27" x2="${arms[1][0]}" y2="${arms[1][1]}" stroke="${coat}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<circle cx="${arms[0][0]}" cy="${arms[0][1]}" r="2" fill="${hat}"/><circle cx="${arms[1][0]}" cy="${arms[1][1]}" r="2" fill="${hat}"/>`;
    s += `<rect x="-5.5" y="-30" width="11" height="3.4" rx="1.5" fill="${scarf}"/><rect x="2" y="-28" width="3" height="7" rx="1" fill="${scarf}"/>`;
    s += `<circle cx="0" cy="-35" r="5.4" fill="${sk}"/>`;
    s += `<circle cx="2.6" cy="-34" r="1.3" fill="#f28c8c" opacity="0.7"/>`;
    if (helmet) {
      s += `<path d="M-5.9 -35 A5.9 5.9 0 0 1 5.9 -35 L5.9 -34 L-5.9 -34Z" fill="${hat}"/><path d="M3 -34.5 L6.8 -34.5 L6.8 -30.5" stroke="#cfd6df" stroke-width="1" fill="none"/>`;
    } else {
      s += `<path d="M-5.8 -35.5 A5.8 6.2 0 0 1 5.8 -35.5 Z" fill="${hat}"/><rect x="-6" y="-36.6" width="12" height="2.4" rx="1.2" fill="#fff" opacity="0.9"/><circle cx="0" cy="-42" r="2.2" fill="#fff"/>`;
    }
    return s;
  }

  // Someone sitting on a sled, origin at the bottom of the runners, facing right.
  function rider(x, { coat, hat, scarf = "#fff", sk = skin(), armsUp = false }) {
    let s = `<g transform="translate(${x} 0)">`;
    s += `<rect x="-1" y="-8" width="13" height="4.4" rx="2" fill="#2d3550"/>`;
    s += `<path d="M-7 -5 L-6 -17 Q-1 -20 4 -17 L5 -5Z" fill="${coat}"/>`;
    s += armsUp
      ? `<line x1="-4" y1="-15" x2="-8" y2="-25" stroke="${coat}" stroke-width="3.6" stroke-linecap="round"/><line x1="2" y1="-15" x2="6" y2="-25" stroke="${coat}" stroke-width="3.6" stroke-linecap="round"/>`
      : `<line x1="1" y1="-14" x2="9" y2="-9" stroke="${coat}" stroke-width="3.6" stroke-linecap="round"/>`;
    s += `<rect x="-5.5" y="-19.5" width="10" height="3" rx="1.4" fill="${scarf}"/>`;
    s += `<circle cx="-1" cy="-24" r="5" fill="${sk}"/>`;
    s += `<path d="M-6.4 -24.5 A5.4 5.8 0 0 1 4.4 -24.5Z" fill="${hat}"/><circle cx="-1" cy="-30.6" r="2" fill="#fff"/>`;
    return s + "</g>";
  }
  function sled(len, color = "#b5482e") {
    return `<path d="M-14 -3 L${len} -3 Q${len + 7} -3 ${len + 6} -10" stroke="#5a3a24" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
      `<rect x="-14" y="-6.5" width="${len + 14}" height="4" rx="1.5" fill="${color}"/>`;
  }
  function sledGroup(riders, len, color) {
    return sled(len, color) + riders.join("");
  }

  function skier({ coat, hat, sk }) {
    // Facing right, knees a little bent, poles behind.
    return `<line x1="-16" y1="0" x2="16" y2="0" stroke="#c0262d" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M16 0 Q20 0 20 -3" stroke="#c0262d" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
      `<line x1="-9" y1="-18" x2="-16" y2="-1" stroke="#cfd6df" stroke-width="1.2"/><line x1="9" y1="-18" x2="-4" y2="-1" stroke="#cfd6df" stroke-width="1.2"/>` +
      `<g transform="rotate(8)">${person({ coat, hat, sk, scarf: "#fff", arms: [[-9, -18], [9, -18]] })}</g>`;
  }

  function hockeyKid(team, facing, sk = skin()) {
    const coat = team === "red" ? "#c0262d" : "#1f7a4a";
    const hat = team === "red" ? "#f4f4f4" : "#f2c14e";
    return `<g transform="scale(${facing} 1)">` +
      `<line x1="-6" y1="0.5" x2="0" y2="0.5" stroke="#cfd6df" stroke-width="1.4"/><line x1="1" y1="0.5" x2="7" y2="0.5" stroke="#cfd6df" stroke-width="1.4"/>` +
      `<g transform="rotate(10)">${person({ coat, hat, sk, helmet: true, scarf: coat, arms: [[8, -18], [11, -15]] })}</g>` +
      `<line x1="9" y1="-18" x2="20" y2="-1" stroke="#7a4b2a" stroke-width="2" stroke-linecap="round"/><line x1="20" y1="-1" x2="26" y2="-1" stroke="#7a4b2a" stroke-width="2.6" stroke-linecap="round"/>` +
      `</g>`;
  }

  function goal(x, y, facing) {
    return `<g transform="translate(${x} ${y}) scale(${facing} 1)">` +
      `<path d="M0 0 L0 -16 L-12 -12 L-12 0" fill="url(#net)" stroke="#e7eef6" stroke-width="1"/>` +
      `<path d="M0 0 L0 -16" stroke="#c0262d" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M0 -16 L-12 -12" stroke="#c0262d" stroke-width="2" stroke-linecap="round"/>` +
      `</g>`;
  }

  function snowman(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})">` +
      `<ellipse cx="0" cy="0" rx="18" ry="4" fill="#b9cbe2" opacity="0.6"/>` +
      `<circle cx="0" cy="-14" r="15" fill="#f8fbff" stroke="#d3e0ef" stroke-width="1"/>` +
      `<circle cx="0" cy="-36" r="11" fill="#f8fbff" stroke="#d3e0ef" stroke-width="1"/>` +
      `<circle cx="0" cy="-53" r="8" fill="#f8fbff" stroke="#d3e0ef" stroke-width="1"/>` +
      `<circle cx="-3" cy="-55" r="1.2" fill="#222"/><circle cx="3" cy="-55" r="1.2" fill="#222"/>` +
      `<path d="M0 -52 L9 -50.5 L0 -50Z" fill="#f08a24"/>` +
      `<circle cx="0" cy="-40" r="1.3" fill="#222"/><circle cx="0" cy="-34" r="1.3" fill="#222"/><circle cx="0" cy="-28" r="1.3" fill="#222"/>` +
      `<rect x="-9" y="-47" width="18" height="4" rx="2" fill="#c0262d"/><rect x="3" y="-45" width="4" height="10" rx="1.5" fill="#c0262d"/>` +
      `<rect x="-7" y="-70" width="14" height="10" fill="#222"/><rect x="-10" y="-61" width="20" height="2.4" fill="#222"/><rect x="-7" y="-64" width="14" height="2" fill="#1f7a4a"/>` +
      `<line x1="-10" y1="-38" x2="-24" y2="-46" stroke="#5a3a24" stroke-width="1.6"/><line x1="10" y1="-38" x2="23" y2="-30" stroke="#5a3a24" stroke-width="1.6"/>` +
      `</g>`;
  }

  // ---------- Sky: stars, moon, aurora ----------
  function skySvg() {
    let stars = "";
    for (let i = 0; i < 110; i++) {
      const x = between(0, 1600), y = between(0, 520) * (rand() < 0.7 ? 0.7 : 1);
      stars += `<circle class="${i % 4 === 0 ? "twinkle t" + (i % 3) : ""}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(between(0.6, 1.8))}" fill="#fff" opacity="${r1(between(0.4, 0.95))}"/>`;
    }
    return `<svg class="layer sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <radialGradient id="moonGlow"><stop offset="0" stop-color="#fff6d8" stop-opacity="0.55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
        <linearGradient id="aurora" x1="0" x2="1"><stop offset="0" stop-color="#5affb0" stop-opacity="0"/><stop offset="0.35" stop-color="#5affb0" stop-opacity="0.35"/><stop offset="0.7" stop-color="#7ad9ff" stop-opacity="0.25"/><stop offset="1" stop-color="#c58bff" stop-opacity="0"/></linearGradient>
        <filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
      </defs>
      <path d="M-50 260 C 200 120, 420 250, 700 150 S 1100 120, 1300 60" stroke="url(#aurora)" stroke-width="70" fill="none" filter="url(#soft)" class="aurora"/>
      ${stars}
      <circle cx="1310" cy="150" r="120" fill="url(#moonGlow)"/>
      <circle cx="1310" cy="150" r="44" fill="#fdf6e3"/>
      <circle cx="1296" cy="138" r="8" fill="#efe4c6"/><circle cx="1326" cy="166" r="6" fill="#efe4c6"/><circle cx="1322" cy="132" r="4" fill="#efe4c6"/>
    </svg>`;
  }

  // ---------- Far: mountains, forest, cabin ----------
  function farSvg() {
    const pts = [[0, 230], [110, 150], [200, 210], [320, 110], [430, 200], [540, 140], [660, 220], [780, 120], [900, 210], [1010, 150], [1120, 220], [1240, 100], [1360, 200], [1470, 150], [1600, 210]];
    const mountain = `M0 400 L${pts.map((p) => p.join(" ")).join(" L")} L1600 400Z`;
    let caps = "";
    for (let i = 1; i < pts.length - 1; i++) {
      const [L, P, R] = [pts[i - 1], pts[i], pts[i + 1]];
      if (P[1] > L[1] || P[1] > R[1]) continue;
      const f = 0.3;
      const A = [P[0] + (L[0] - P[0]) * f, P[1] + (L[1] - P[1]) * f];
      const B = [P[0] + (R[0] - P[0]) * f, P[1] + (R[1] - P[1]) * f];
      const m1 = [A[0] + (B[0] - A[0]) * 0.3, Math.max(A[1], B[1]) - 4];
      const m2 = [A[0] + (B[0] - A[0]) * 0.55, Math.max(A[1], B[1]) + 6];
      const m3 = [A[0] + (B[0] - A[0]) * 0.8, Math.max(A[1], B[1]) - 2];
      caps += `<path d="M${P.join(" ")} L${A.map(r1).join(" ")} L${m1.map(r1).join(" ")} L${m2.map(r1).join(" ")} L${m3.map(r1).join(" ")} L${B.map(r1).join(" ")}Z" fill="#eef3fb" opacity="0.85"/>`;
    }
    let back = "", front = "";
    for (let x = -10; x < 1620; x += between(9, 16)) {
      if (x > 700 && x < 900) continue;
      back += pine(x, between(318, 326), between(28, 46), { color: "#1d3d4f", snow: true });
    }
    for (let x = -10; x < 1620; x += between(28, 60)) {
      if (x > 690 && x < 910) continue;
      front += pine(x, between(345, 352), between(36, 58), { color: "#1a4a3a" });
    }
    const smoke = [0, 1, 2].map((i) => `<circle cx="842" cy="262" r="6" fill="#dfe6f0" opacity="0"><animate attributeName="cy" values="262;200" dur="6s" begin="${i * 2}s" repeatCount="indefinite"/><animate attributeName="r" values="5;16" dur="6s" begin="${i * 2}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.55;0" dur="6s" begin="${i * 2}s" repeatCount="indefinite"/></circle>`).join("");
    const bulbs = Array.from({ length: 11 }, (_, i) => `<circle class="bulb b${i % 3}" cx="${742 + i * 11.6}" cy="${300 + Math.abs(i - 5) * 0.6}" r="2" fill="${["#ff5a5a", "#ffd84b", "#5affa0", "#6ab8ff"][i % 4]}"/>`).join("");
    const cabin = `
      <g class="cabin">
        <ellipse cx="800" cy="356" rx="120" ry="10" fill="#c9d8ea"/>
        <rect x="834" y="262" width="14" height="30" fill="#6b4a3a"/><rect x="831" y="258" width="20" height="6" fill="#eef4fb"/>
        <rect x="748" y="296" width="104" height="58" fill="#7a4b2a"/>
        ${[0, 1, 2, 3, 4].map((i) => `<line x1="748" y1="${306 + i * 11}" x2="852" y2="${306 + i * 11}" stroke="#5e3920" stroke-width="1.4"/>`).join("")}
        <path d="M732 300 L800 252 L868 300Z" fill="#5a2f22"/>
        <path d="M728 302 L800 248 L872 302 L862 302 L800 258 L738 302Z" fill="#f6faff"/>
        <path d="M738 302 L800 258 L862 302 L852 297 L800 262 L748 297Z" fill="#f6faff" opacity="0.6"/>
        ${bulbs}
        <circle cx="800" cy="282" r="9" fill="none" stroke="#1f7a4a" stroke-width="4"/><circle cx="800" cy="290" r="2.4" fill="#c0262d"/>
        <rect x="760" y="314" width="22" height="20" fill="#ffd27a" class="window"/><line x1="771" y1="314" x2="771" y2="334" stroke="#7a4b2a" stroke-width="2"/><line x1="760" y1="324" x2="782" y2="324" stroke="#7a4b2a" stroke-width="2"/>
        <rect x="818" y="314" width="22" height="20" fill="#ffd27a" class="window"/><line x1="829" y1="314" x2="829" y2="334" stroke="#7a4b2a" stroke-width="2"/><line x1="818" y1="324" x2="840" y2="324" stroke="#7a4b2a" stroke-width="2"/>
        <rect x="789" y="320" width="22" height="34" rx="2" fill="#8f1a20"/><circle cx="806" cy="338" r="1.4" fill="#f2c14e"/>
        <rect x="746" y="352" width="108" height="5" rx="2.5" fill="#f6faff"/>
        ${smoke}
      </g>`;
    return `<svg class="layer far" viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="mtn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ea3cb"/><stop offset="1" stop-color="#4f6a99"/></linearGradient>
        <radialGradient id="windowGlow"><stop offset="0" stop-color="#ffcf6a" stop-opacity="0.5"/><stop offset="1" stop-color="#ffcf6a" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="${mountain}" fill="url(#mtn)"/>
      ${caps}
      <path d="M0 330 C 300 300, 600 325, 800 315 S 1300 300, 1600 325 L1600 400 L0 400Z" fill="#c2d2e6"/>
      ${back}
      <ellipse cx="800" cy="325" rx="90" ry="45" fill="url(#windowGlow)"/>
      <path d="M0 352 C 400 334, 1200 366, 1600 346 L1600 400 L0 400Z" fill="#dce7f3"/>
      ${front}
      ${cabin}
      ${pine(700, 360, 70)}${pine(905, 362, 64)}${pine(675, 364, 46)}${pine(930, 364, 44)}
    </svg>`;
  }

  // ---------- Left: sledding and skiing hills ----------
  function hillsSvg() {
    const back = [[0, 150], [220, 130], [420, 330], [720, 440]];
    const front = [[0, 320], [200, 310], [380, 470], [720, 505]];
    const at = (c, t) => onCurve(c, t);
    let trees = "";
    for (const [t, h] of [[0.02, 78], [0.07, 60], [0.12, 70], [0.18, 52], [0.25, 44]]) {
      const p = at(back, t);
      trees += pine(p.x, p.y + 4, h);
    }

    // Static people.
    const top = at(front, 0.08);
    const climb = at(front, 0.48);
    const skiTop = at(back, 0.3);
    const skiMid = at(back, 0.62);
    const frontPeople =
      // A parent and kid at the top of the sled hill, waiting their turn.
      `<g transform="translate(${top.x + 4} ${top.y + 2}) scale(1.15)">${person({ coat: "#1f7a4a", hat: "#c0262d", scarf: "#f2c14e", arms: [[-10, -17], [12, -20]] })}</g>` +
      `<g transform="translate(${top.x + 26} ${top.y + 3}) scale(0.85)">${person({ coat: "#6b3fa0", hat: "#f2c14e", scarf: "#ff8be0", arms: [[-12, -24], [10, -17]] })}</g>` +
      `<g transform="translate(${top.x + 46} ${top.y + 4}) rotate(${top.a}) scale(0.95)">${sled(16, "#1f6fb5")}</g>` +
      // Someone pulling an empty sled back up the hill.
      `<g transform="translate(${climb.x} ${climb.y + 2}) scale(-1.05 1.05)">${person({ coat: "#c0262d", hat: "#1f7a4a", scarf: "#fff", arms: [[-10, -17], [11, -13]] })}</g>` +
      `<line x1="${climb.x - 12}" y1="${climb.y - 12}" x2="${climb.x + 26}" y2="${climb.y + 2}" stroke="#5a3a24" stroke-width="1"/>` +
      `<g transform="translate(${climb.x + 32} ${climb.y + 6}) rotate(${at(front, 0.52).a}) scale(-0.95 0.95)">${sled(14, "#c0262d")}</g>`;
    const backPeople =
      // A skier at the top of the back hill, and one mid-run.
      `<g transform="translate(${skiTop.x} ${skiTop.y + 1}) rotate(${skiTop.a * 0.6}) scale(0.8)">${skier({ coat: "#f2c14e", hat: "#1f6fb5", sk: SKIN[1] })}</g>` +
      `<g transform="translate(${skiMid.x} ${skiMid.y + 1}) rotate(${skiMid.a * 0.7}) scale(0.82)">${skier({ coat: "#1f6fb5", hat: "#c0262d", sk: SKIN[4] })}</g>`;

    // Moving: a family toboggan down the front hill, a skier down the back hill.
    const toboggan = sledGroup([
      rider(14, { coat: "#c0262d", hat: "#f2c14e", armsUp: true, sk: SKIN[2] }),
      rider(1, { coat: "#1f6fb5", hat: "#c0262d", sk: SKIN[0] }),
      rider(-11, { coat: "#1f7a4a", hat: "#fff", sk: SKIN[5] }),
    ], 22, "#b5482e");
    const run = (path, body, dur, begin, from, to) =>
      `<g opacity="0">${body}
        <animateMotion path="${path}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" rotate="auto" keyPoints="${from};${to}" keyTimes="0;1" calcMode="spline" keySplines="0.5 0 0.35 1"/>
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.88;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
      </g>`;
    const tracks = `<path d="${curvePath(front.map(([x, y]) => [x, y + 3]))}" stroke="#c9d8ea" stroke-width="1.4" fill="none" stroke-dasharray="40 10" opacity="0.8"/>` +
      `<path d="${curvePath(back.map(([x, y]) => [x, y + 6]))}" stroke="#bccde3" stroke-width="1" fill="none" opacity="0.7"/>`;

    return `<svg class="layer side left" viewBox="0 0 720 520" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3ecf7"/><stop offset="1" stop-color="#c3d3e7"/></linearGradient>
        <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7faff"/><stop offset="0.7" stop-color="#e4edf8"/><stop offset="1" stop-color="#dce7f3"/></linearGradient>
        <linearGradient id="fadeRight" x1="0" x2="1"><stop offset="0.55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <mask id="hillMask"><rect width="720" height="520" fill="url(#fadeRight)"/></mask>
      </defs>
      <g mask="url(#hillMask)">
        <path d="${curvePath(back)} L720 520 L0 520Z" fill="url(#hillBack)"/>
        ${trees}
        <path d="${curvePath(back.map(([x, y]) => [x, y + 1]))}" stroke="#ffffff" stroke-width="3" fill="none" opacity="0.7"/>
        ${backPeople}
        ${run(curvePath(back.map(([x, y]) => [x, y + 1])), `<g transform="scale(0.8)">${skier({ coat: "#c0262d", hat: "#fff", sk: SKIN[3] })}</g>`, 9, 3, 0.12, 0.95)}
        <path d="${curvePath(front)} L720 520 L0 520Z" fill="url(#hillFront)"/>
        <path d="${curvePath(front)}" stroke="#ffffff" stroke-width="4" fill="none"/>
        ${tracks}
        ${frontPeople}
      </g>
      ${run(curvePath(front), `<g transform="scale(1.1)">${toboggan}</g>`, 7, 0, 0.13, 0.98)}
      ${run(curvePath(front), `<g transform="scale(1.05)">${sledGroup([rider(2, { coat: "#f2c14e", hat: "#6b3fa0", armsUp: true, sk: SKIN[3] })], 12, "#1f6fb5")}</g>`, 7, 3.5, 0.13, 0.98)}
    </svg>`;
  }

  // ---------- Right: frozen pond with a hockey game ----------
  function pondSvg() {
    const bank = [[0, 450], [200, 390], [420, 330], [720, 315]];
    let trees = "";
    for (const [x, h] of [[600, 66], [640, 84], [690, 72], [560, 48], [715, 56]]) {
      const p = onCurve(bank, Math.min(1, x / 720));
      trees += pine(x, p.y + 6, h);
    }
    const puckPath = "M300 446 L420 432 L520 452 L380 462 L250 440 L300 446";
    const kids =
      `<g transform="translate(205 452)"><g>${hockeyKid("green", 1, SKIN[1])}<animateTransform attributeName="transform" type="translate" values="0 0;14 -4;0 0" dur="5s" repeatCount="indefinite"/></g></g>` +
      `<g transform="translate(330 432) scale(0.95)"><g>${hockeyKid("red", -1, SKIN[4])}<animateTransform attributeName="transform" type="translate" values="0 0;-18 6;0 0" dur="4s" repeatCount="indefinite"/></g></g>` +
      `<g transform="translate(445 466) scale(1.05)"><g>${hockeyKid("green", -1, SKIN[2])}<animateTransform attributeName="transform" type="translate" values="0 0;-12 -6;0 0" dur="4.6s" repeatCount="indefinite"/></g></g>` +
      `<g transform="translate(540 446)"><g>${hockeyKid("red", -1, SKIN[0])}<animateTransform attributeName="transform" type="translate" values="0 0;-10 4;0 0" dur="3.6s" repeatCount="indefinite"/></g></g>` +
      `<g transform="translate(110 448) scale(0.95)">${hockeyKid("red", 1, SKIN[5])}</g>`;
    // A grown-up teaching a little one to skate, near the bank.
    const lesson =
      `<g transform="translate(600 478) scale(-1.1 1.1)">${person({ coat: "#6b3fa0", hat: "#f2c14e", scarf: "#c0262d", arms: [[-10, -17], [12, -14]] })}<line x1="-6" y1="0.5" x2="6" y2="0.5" stroke="#cfd6df" stroke-width="1.4"/></g>` +
      `<g transform="translate(572 480) scale(-0.75 0.75)">${person({ coat: "#ff8be0", hat: "#fff", scarf: "#1f6fb5", arms: [[-12, -22], [11, -11]] })}<line x1="-6" y1="0.5" x2="6" y2="0.5" stroke="#cfd6df" stroke-width="1.4"/></g>`;
    return `<svg class="layer side right" viewBox="0 0 720 520" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="bank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef4fb"/><stop offset="1" stop-color="#dce7f3"/></linearGradient>
        <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4e6f4"/><stop offset="0.5" stop-color="#99cde3"/><stop offset="1" stop-color="#7db6d3"/></linearGradient>
        <pattern id="net" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0 L3 3 M3 0 L0 3" stroke="#e7eef6" stroke-width="0.5"/></pattern>
        <linearGradient id="fadeLeft" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.22" stop-color="#fff"/></linearGradient>
        <mask id="pondMask"><rect width="720" height="520" fill="url(#fadeLeft)"/></mask>
      </defs>
      <g mask="url(#pondMask)">
        <path d="${curvePath(bank)} L720 520 L0 520Z" fill="url(#bank)"/>
        <path d="${curvePath(bank)}" stroke="#fff" stroke-width="3" fill="none" opacity="0.8"/>
        ${trees}
      </g>
      ${pine(668, 392, 96, { lights: true, snow: true })}
      ${snowman(598, 400, 0.85)}
      <ellipse cx="370" cy="452" rx="318" ry="66" fill="#f6faff"/>
      <ellipse cx="370" cy="452" rx="300" ry="56" fill="url(#ice)"/>
      <path d="M140 436 C 220 424, 300 430, 360 440 M420 470 C 480 462, 540 468, 600 460 M200 474 C 260 480, 300 476, 340 470" stroke="#e9f6fc" stroke-width="2" fill="none" opacity="0.7"/>
      <path d="M260 448 q30 -14 60 0 t60 0 M150 458 q20 8 50 0" stroke="#fff" stroke-width="0.8" fill="none" opacity="0.6"/>
      ${goal(96, 456, 1)}${goal(646, 456, -1)}
      <ellipse cx="0" cy="0" rx="3" ry="1.4" fill="#111">
        <animateMotion path="${puckPath}" dur="6s" repeatCount="indefinite" calcMode="linear"/>
      </ellipse>
      ${kids}
      ${lesson}
      <path d="M52 452 C 60 500, 200 520, 370 520 S 680 500, 688 452 C 686 490, 560 516, 370 516 S 60 492, 52 452Z" fill="#f6faff" opacity="0.9"/>
    </svg>`;
  }

  host.innerHTML = `${skySvg()}${farSvg()}<div class="ground"></div>${hillsSvg()}${pondSvg()}`;

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    host.querySelectorAll("svg").forEach((s) => s.pauseAnimations && s.pauseAnimations());
  }
})();
