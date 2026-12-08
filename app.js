import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js?v=5";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

const LEGACY_KEY = "christmasBag.v1"; // the list saved in this browser by the first version
const FAMILY_KEY = "christmasBag.family";
const SITE_URL = location.origin + location.pathname.replace(/index\.html$/, "");

const STATUSES = ["idea", "bought", "wrapped"];
const STATUS_LABEL = { idea: "💡 Idea", bought: "🛍️ Bought", wrapped: "🎁 Wrapped" };
const ROLE_LABEL = { parent: "Parent", adult: "Adult", kid: "Kid" };
const EMOJI_AVATARS = ["🎅", "🤶", "🧝", "⛄", "🦌", "🐶", "🐱", "🐰", "🐠", "🦜"];

// Gift name → icon. The first match wins, so more specific patterns come first.
const GIFT_ICONS = [
  [/gift ?cards?|voucher|certificate/, "💳"],
  [/video ?games?|xbox|playstation|\bps[45]\b|nintendo|\bswitch\b|controller|steam deck/, "🎮"],
  [/board ?games?|card games?|monopoly|chess|\bdice\b/, "🎲"],
  [/\bgames?\b/, "🎮"],
  [/puzzle|rubik/, "🧩"],
  [/lego|building (set|blocks)|\bblocks\b/, "🧱"],
  [/teddy|plush|stuffed|\bbear\b|squishmallow/, "🧸"],
  [/\bdolls?\b|barbie/, "🪆"],
  [/\bbooks?\b|novel|kindle|e-?reader|cookbook|comic|manga|journal|diary/, "📚"],
  [/headphone|earbud|airpod|earphone|headset/, "🎧"],
  [/speaker|alexa|echo dot|sonos/, "🔊"],
  [/laptop|computer|macbook|\bpc\b|chromebook/, "💻"],
  [/keyboard|\bmouse\b/, "⌨️"],
  [/phone|iphone|android|tablet|ipad/, "📱"],
  [/watch|fitbit/, "⌚"],
  [/camera|polaroid|gopro/, "📷"],
  [/\btv\b|television|monitor|projector/, "📺"],
  [/drone/, "🚁"],
  [/guitar|ukulele|\bbass\b/, "🎸"],
  [/piano|synth/, "🎹"],
  [/\bdrums?\b/, "🥁"],
  [/music|vinyl|\brecord|album|\bcds?\b/, "🎵"],
  [/movie|film|dvd|blu-?ray/, "🎬"],
  [/tickets?|concert|\bshow\b|theat/, "🎟️"],
  [/\bbikes?\b|bicycle|scooter/, "🚲"],
  [/skateboard/, "🛹"],
  [/\bski(s|ing)?\b|snowboard|sled/, "🎿"],
  [/soccer|football|basketball|baseball|\bballs?\b/, "⚽"],
  [/golf/, "⛳"],
  [/fishing|\brod\b/, "🎣"],
  [/tent|camping|sleeping bag|hiking/, "🏕️"],
  [/backpack|\bbag\b|purse|handbag|wallet/, "👜"],
  [/yoga|\bgym\b|weights|dumbbell|fitness/, "🏋️"],
  [/sweater|jumper|hoodie|jacket|\bcoat\b|cardigan/, "🧥"],
  [/pajama|pyjama|\bpjs?\b|robe/, "🛌"],
  [/shirt|\btee\b|blouse/, "👕"],
  [/\bdress|gown/, "👗"],
  [/jeans|pants|trousers|leggings/, "👖"],
  [/\bsocks?\b/, "🧦"],
  [/scarf/, "🧣"],
  [/gloves?|mittens?/, "🧤"],
  [/\bhat\b|beanie|\bcap\b/, "🧢"],
  [/shoes?|sneakers?|boots?|slippers?|trainers/, "👟"],
  [/sunglass|glasses/, "🕶️"],
  [/\brings?\b|necklace|bracelet|earrings?|jewel|pendant/, "💍"],
  [/perfume|cologne|fragrance/, "🧴"],
  [/makeup|make-up|lipstick|mascara|nail polish|cosmetic/, "💄"],
  [/candle/, "🕯️"],
  [/\bspa\b|\bbath\b|skin ?care|lotion/, "🛁"],
  [/plant|flower|succulent|bouquet/, "🪴"],
  [/\bmug\b|coffee|\btea\b|espresso/, "☕"],
  [/chocolate|candy|sweets|cookie|fudge|treats/, "🍫"],
  [/wine|champagne|prosecco/, "🍷"],
  [/beer|whisk|bourbon|liquor|\bgin\b|vodka|\brum\b/, "🥃"],
  [/kitchen|\bpans?\b|\bpot\b|blender|air fryer|mixer|knife|knives|\bcook/, "🍳"],
  [/\btools?\b|drill|wrench|screwdriver/, "🔧"],
  [/\bart\b|paint|sketch|crayon|marker|pencil/, "🎨"],
  [/craft|knit|yarn|\bsew/, "🧶"],
  [/blanket|pillow|\bthrow\b/, "🛋️"],
  [/\bcars?\b|truck|train/, "🚗"],
  [/\bdino/, "🦖"],
  [/robot/, "🤖"],
  [/telescope|science|microscope/, "🔭"],
  [/money|cash/, "💵"],
  [/\bdog\b|puppy|\bcat\b|kitten|\bpet\b/, "🐾"],
  [/subscription|membership/, "🗓️"],
  [/\btrip\b|travel|vacation|flight/, "✈️"],
  [/\btoys?\b/, "🧸"],
];
const giftIcon = (title) => {
  const t = String(title).toLowerCase();
  const hit = GIFT_ICONS.find(([re]) => re.test(t));
  return hit ? hit[1] : "🎁";
};

// ---------- Small helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const money = (n) =>
  "$" + (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });

// Build an element: h("button", { class: "btn", onclick: fn }, "Text", childNode, ...)
function h(tag, attrs, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "dataset") Object.assign(e.dataset, v);
    else if (k === "value") e.value = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  }
  return e;
}

// Accepts "amazon.com/thing" as well as full URLs; returns "" if it isn't a usable web link.
function normalizeLink(v) {
  v = String(v || "").trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  try {
    const u = new URL(v);
    return u.hostname.includes(".") ? u.href : "";
  } catch {
    return "";
  }
}

const spentOn = (gifts) => gifts.reduce((s, g) => s + (g.status !== "idea" ? Number(g.price) || 0 : 0), 0);
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const firstName = (m) => m.display_name.split(" ")[0];

// ---------- State ----------
const S = {
  session: null,
  families: [], // [{ id, name }]
  family: null,
  me: null, // my cb_members row in the current family
  year: new Date().getFullYear(),
  tab: (location.hash.match(/^#(plan|wishes|family)$/) || [])[1] || null,
  members: [],
  wishes: [],
  gifts: [],
  budgets: [],
  editing: null, // { type: "gift" | "wish" | "member", id }
  search: "",
  openPeeks: new Set(),
  focusNext: null,
  newMemberAvatar: Avatar.random(),
  signInSentTo: null,
};

const others = () => S.members.filter((m) => m.id !== S.me.id);
const memberById = (id) => S.members.find((m) => m.id === id);
const isAdult = () => S.me && (S.me.role === "parent" || S.me.role === "adult");

function planInfo() {
  const parent = S.me.role === "parent";
  return { scope: parent ? "parents" : "private", key: parent ? "parents" : S.me.id };
}
function planGifts() {
  const { scope } = planInfo();
  return S.gifts.filter((g) => g.scope === scope && (scope === "parents" || g.owner_id === S.me.id));
}
function budgetFor(recipientId) {
  const { key } = planInfo();
  const b = S.budgets.find((x) => x.plan_key === key && x.recipient_id === recipientId);
  return b ? Number(b.amount) : 0;
}

// ---------- Toast, notice, confetti ----------
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}

function notice({ icon = "🎄", title, message }) {
  const d = $("#noticeDialog");
  $(".notice-icon", d).textContent = icon;
  $(".notice-title", d).textContent = title;
  $(".notice-message", d).textContent = message;
  d.showModal();
  return new Promise((resolve) => d.addEventListener("close", resolve, { once: true }));
}

function celebrate(x, y) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const bits = ["✨", "⭐", "❄️", "🎉"];
  for (let i = 0; i < 12; i++) {
    const s = h("span", { class: "confetti" }, bits[i % bits.length]);
    Object.assign(s.style, { left: x + "px", top: y + "px" });
    document.body.append(s);
    const angle = (Math.PI * 2 * i) / 12;
    const dist = 50 + Math.random() * 40;
    s.animate(
      [
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(${Math.cos(angle) * dist - 9}px, ${Math.sin(angle) * dist - 9}px) scale(0.4)`, opacity: 0 },
      ],
      { duration: 700, easing: "ease-out" }
    ).onfinish = () => s.remove();
  }
}

// Run a Supabase call; on success reload and re-render, on failure show the error.
async function run(request, okMessage) {
  const { error } = await request;
  if (error) {
    console.error(error);
    toast("😬 " + (error.message || "Something went wrong"));
    return false;
  }
  if (okMessage) toast(okMessage);
  await reload();
  return true;
}

// ---------- Avatars ----------
// Stored on a member as builder choices, or as { emoji: "🐶" }.
function setAvatarContent(el, av) {
  if (av && av.emoji) {
    el.textContent = av.emoji;
    el.classList.add("is-emoji");
  } else {
    el.innerHTML = Avatar.svg(av); // built only from whitelisted option values
    el.classList.remove("is-emoji");
  }
}
const memberAvatar = (m) => (m.avatar && m.avatar.emoji ? { emoji: String(m.avatar.emoji) } : m.avatar || {});

function avatarButton(av, { title, onclick, cls = "" } = {}) {
  const b = h(onclick ? "button" : "div", {
    class: `avatar ${cls}`, type: onclick ? "button" : null, title, "aria-label": title, onclick,
  });
  setAvatarContent(b, av);
  return b;
}

const avatarDialog = $("#avatarDialog");
let avatarDialogState = null;

const AVATAR_SECTIONS = [...Avatar.SECTIONS, ["friends", "Festive friends"]];
let avatarSection = "body"; // remembered between openings

function openAvatarDialog(initial, onSave) {
  avatarDialogState = {
    current: initial && initial.emoji ? { ...Avatar.random(), emoji: initial.emoji } : Avatar.normalize(initial),
    onSave,
  };
  if (initial && initial.emoji) avatarSection = "friends";
  renderAvatarDialog();
  avatarDialog.showModal();
}

function renderAvatarDialog() {
  const cur = avatarDialogState.current;
  const { emoji, ...base } = cur;
  setAvatarContent($(".avatar-preview", avatarDialog), cur);

  $(".avatar-sections", avatarDialog).replaceChildren(
    ...AVATAR_SECTIONS.map(([id, label]) =>
      h("button", {
        type: "button", role: "tab", class: `sec-tab${avatarSection === id ? " active" : ""}`,
        "aria-selected": String(avatarSection === id), dataset: { section: id },
      }, label)
    )
  );

  const groups = avatarSection === "friends"
    ? [h("div", { class: "avatar-group" },
        h("span", { class: "group-label" }, "Pick a festive friend instead"),
        h("div", { class: "opts" },
          EMOJI_AVATARS.map((e) =>
            h("button", { type: "button", class: `opt opt-emoji${cur.emoji === e ? " selected" : ""}`, dataset: { emoji: e }, "aria-label": e }, e)
          )
        )
      )]
    : Avatar.GROUPS.filter((g) => g.section === avatarSection).map((g) =>
        h("div", { class: "avatar-group" },
          h("span", { class: "group-label" }, g.label),
          h("div", { class: "opts" },
            Object.entries(g.values).map(([value, info]) => {
              const name = Array.isArray(info) ? info[0] : info;
              const selected = !cur.emoji && cur[g.key] === value;
              const b = h("button", {
                type: "button", class: `opt opt-${g.type}${selected ? " selected" : ""}`,
                title: name, "aria-label": `${g.label}: ${name}`, "aria-pressed": String(selected),
                dataset: { key: g.key, value },
              });
              if (g.type === "swatch") b.style.background = info[1];
              else {
                // Hairstyle previews leave off any hat so the hair itself is visible. Whitelisted values only.
                const look = g.section === "hair" ? { ...base, hat: "none" } : base;
                b.innerHTML = Avatar.svg({ ...look, [g.key]: value }, { crop: g.crop });
                b.append(h("small", {}, name));
              }
              return b;
            })
          )
        )
      );
  $(".avatar-groups", avatarDialog).replaceChildren(...groups);
}

avatarDialog.addEventListener("click", (e) => {
  const opt = e.target.closest(".opt");
  const tab = e.target.closest(".sec-tab");
  if (tab) {
    avatarSection = tab.dataset.section;
    renderAvatarDialog();
  } else if (opt && opt.dataset.key) {
    const { emoji, ...rest } = avatarDialogState.current;
    avatarDialogState.current = { ...rest, [opt.dataset.key]: opt.dataset.value };
    renderAvatarDialog();
  } else if (opt && opt.dataset.emoji) {
    avatarDialogState.current = { ...avatarDialogState.current, emoji: opt.dataset.emoji };
    renderAvatarDialog();
  } else if (e.target.closest(".avatar-random")) {
    avatarDialogState.current = Avatar.random();
    renderAvatarDialog();
  } else if (e.target.closest(".avatar-cancel") || e.target === avatarDialog) {
    avatarDialog.close();
  } else if (e.target.closest(".avatar-save")) {
    const cur = avatarDialogState.current;
    avatarDialog.close();
    avatarDialogState.onSave(cur.emoji ? { emoji: cur.emoji } : Avatar.normalize(cur));
  }
});

// ---------- Loading ----------
function showLoading(text = "Unwrapping your list… 🎁") {
  $("#app").replaceChildren(h("p", { class: "loading" }, text));
}

async function boot() {
  if (!S.session) {
    Object.assign(S, { me: null, family: null, families: [], editing: null });
    return renderSignIn();
  }
  showLoading();
  await sb.rpc("cb_claim_invites"); // join any family that invited this email
  // The database only returns families you belong to, so no join is needed.
  const { data, error } = await sb.from("cb_families").select("id, name").order("created_at");
  if (error) return renderError(error);
  S.families = data;
  if (!S.families.length) return renderOnboarding();
  const saved = localStorage.getItem(FAMILY_KEY);
  S.family = S.families.find((f) => f.id === saved) || S.families[0];
  await reload();
}

async function loadFamily() {
  const fam = S.family.id;
  const [mem, wis, gif, bud, fams] = await Promise.all([
    sb.from("cb_members").select("*").eq("family_id", fam).order("created_at"),
    sb.from("cb_wishes").select("*").eq("family_id", fam).eq("year", S.year).order("created_at"),
    sb.from("cb_gifts").select("*").eq("family_id", fam).eq("year", S.year).order("created_at"),
    sb.from("cb_budgets").select("*").eq("family_id", fam).eq("year", S.year),
    sb.from("cb_families").select("id, name").eq("id", fam).single(),
  ]);
  for (const r of [mem, wis, gif, bud, fams]) if (r.error) throw r.error;
  S.members = mem.data;
  S.wishes = wis.data;
  S.gifts = gif.data;
  S.budgets = bud.data;
  S.family = fams.data;
  S.me = S.members.find((m) => m.user_id === S.session.user.id);
  if (!S.me) throw new Error("You're no longer part of this family.");
  const tabs = tabsFor(S.me.role).map(([id]) => id);
  if (!tabs.includes(S.tab)) S.tab = tabs[0];
  history.replaceState(null, "", "#" + S.tab);
}

async function reload() {
  try {
    await loadFamily();
    render();
  } catch (e) {
    renderError(e);
  }
}

// ---------- Top-level render ----------
function tabsFor(role) {
  if (role === "parent") return [["plan", "🎁 Gift plan"], ["wishes", "⭐ Wish lists"], ["family", "👪 Family"]];
  if (role === "adult") return [["plan", "🎁 My gift plan"], ["wishes", "⭐ Wish lists"]];
  return [["wishes", "⭐ My wish list"], ["plan", "🤫 My secret gift list"]];
}

function render() {
  // Keep focus (and the caret) in the same input across re-renders.
  const active = document.activeElement;
  const keepId = S.focusNext || (active && active.id);
  const sel = !S.focusNext && active && typeof active.selectionStart === "number"
    ? [active.selectionStart, active.selectionEnd] : null;
  S.focusNext = null;

  const view = { plan: renderPlan, wishes: renderWishes, family: renderFamily }[S.tab]();
  $("#app").replaceChildren(renderTopbar(), renderTabs(), view);

  if (keepId) {
    const n = document.getElementById(keepId);
    if (n) {
      n.focus();
      if (sel && n.setSelectionRange) try { n.setSelectionRange(...sel); } catch { /* not a text input */ }
    }
  }
}

function renderError(e) {
  console.error(e);
  $("#app").replaceChildren(
    h("section", { class: "panel" },
      h("h2", {}, "😬 Something went wrong"),
      h("p", {}, e.message || String(e)),
      h("button", { class: "btn btn-red", onclick: () => boot() }, "Try again"), " ",
      S.session && h("button", { class: "btn btn-ghost", onclick: () => sb.auth.signOut() }, "Sign out")
    )
  );
}

function renderTopbar() {
  const famPicker = S.families.length > 1
    ? h("select", {
        class: "family-select", "aria-label": "Family",
        onchange: (e) => { S.family = S.families.find((f) => f.id === e.target.value); localStorage.setItem(FAMILY_KEY, S.family.id); reload(); },
      }, S.families.map((f) => h("option", { value: f.id, selected: f.id === S.family.id }, f.name)))
    : h("span", { class: "family-name" }, S.family.name);

  const setYear = (y) => { S.year = y; S.editing = null; reload(); };
  const now = new Date().getFullYear();

  return h("div", { class: "topbar" },
    h("div", { class: "tb-family" }, "🏡 ", famPicker),
    h("div", { class: "year-nav" },
      h("button", { class: "icon-btn light", title: "Previous Christmas", "aria-label": "Previous Christmas", onclick: () => setYear(S.year - 1) }, "◀"),
      h("span", { class: "year" }, `Christmas ${S.year}`),
      h("button", { class: "icon-btn light", title: "Next Christmas", "aria-label": "Next Christmas", onclick: () => setYear(S.year + 1) }, "▶"),
      S.year !== now && h("button", { class: "btn btn-ghost btn-sm light", onclick: () => setYear(now) }, "This year")
    ),
    h("div", { class: "me-chip" },
      avatarButton(memberAvatar(S.me), {
        cls: "avatar-sm", title: "Change your avatar",
        onclick: () => openAvatarDialog(memberAvatar(S.me), (av) =>
          run(sb.rpc("cb_update_my_avatar", { fam: S.family.id, new_avatar: av }), "Looking good! ✨")),
      }),
      h("span", {}, h("strong", {}, S.me.display_name), h("small", {}, ROLE_LABEL[S.me.role])),
      h("button", { class: "btn btn-ghost btn-sm light", onclick: () => sb.auth.signOut() }, "Sign out")
    )
  );
}

function renderTabs() {
  return h("nav", { class: "tabs", role: "tablist" },
    tabsFor(S.me.role).map(([id, label]) =>
      h("button", {
        class: `tab${S.tab === id ? " active" : ""}`, role: "tab", "aria-selected": String(S.tab === id),
        onclick: () => { S.tab = id; S.editing = null; history.replaceState(null, "", "#" + id); render(); },
      }, label)
    )
  );
}

// ---------- Sign in & onboarding ----------
function renderSignIn() {
  const legacy = readLegacy();
  const status = h("p", { class: "status" });
  const form = h("form", {
    class: "row-form",
    onsubmit: async (e) => {
      e.preventDefault();
      const email = form.elements.email.value.trim().toLowerCase();
      const btn = form.querySelector("button");
      btn.disabled = true;
      status.textContent = "Sending…";
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: SITE_URL } });
      btn.disabled = false;
      if (error) status.textContent = "😬 " + error.message;
      else {
        S.signInSentTo = email;
        renderSignIn();
      }
    },
  },
    h("input", { name: "email", type: "email", required: true, placeholder: "you@example.com", autocomplete: "email", id: "signin-email" }),
    h("button", { class: "btn btn-red", type: "submit" }, "✉️ Email me a sign-in link")
  );

  $("#app").replaceChildren(
    h("section", { class: "panel signin" },
      S.signInSentTo
        ? [
            h("h2", {}, "📬 Check your email"),
            h("p", {}, `We sent a sign-in link to ${S.signInSentTo}. Open it on this device and you'll land right back here.`),
            h("button", { class: "btn btn-ghost", onclick: () => { S.signInSentTo = null; renderSignIn(); } }, "Use a different email"),
          ]
        : [
            h("h2", {}, "Sign in to your family's Christmas Bag"),
            h("p", {}, "Enter your email and we'll send you a link: no password needed. If someone in your family invited you, use the email address they invited."),
            form,
            status,
          ],
      legacy && h("p", { class: "hint" }, `🎁 Found a list saved on this device (${plural(legacy.members.length, "person", "people")}). Once you're signed in, a parent can bring it in from the Family tab.`)
    )
  );
}

function renderOnboarding() {
  const email = S.session.user.email;
  let avatar = Avatar.random();
  const avBtn = avatarButton(avatar, {
    title: "Choose your avatar", cls: "avatar-pick",
    onclick: () => openAvatarDialog(avatar, (av) => { avatar = av; setAvatarContent(avBtn, av); }),
  });
  const form = h("form", {
    class: "row-form",
    onsubmit: async (e) => {
      e.preventDefault();
      const { data, error } = await sb.rpc("cb_create_family", {
        family_name: form.elements.family.value.trim(),
        my_name: form.elements.me.value.trim(),
        my_avatar: avatar,
      });
      if (error) return toast("😬 " + error.message);
      localStorage.setItem(FAMILY_KEY, data);
      S.tab = "family";
      toast("Your family list is ready! 🎄");
      boot();
    },
  },
    avBtn,
    h("input", { name: "me", required: true, maxlength: 40, placeholder: "Your name (e.g. Mom)" }),
    h("input", { name: "family", required: true, maxlength: 60, placeholder: "Family name (e.g. The Smiths)" }),
    h("button", { class: "btn btn-red", type: "submit" }, "🎄 Start our family list")
  );

  $("#app").replaceChildren(
    h("section", { class: "panel" },
      h("h2", {}, "👋 Welcome!"),
      h("p", {}, `You're signed in as ${email}, but you're not in a family list yet.`),
      h("div", { class: "two-col" },
        h("div", { class: "subpanel" },
          h("h3", {}, "Were you invited?"),
          h("p", {}, `Ask the person who set up your family list to add ${email} in their Family tab, then reload this page.`),
          h("button", { class: "btn btn-ghost", onclick: () => boot() }, "↻ Check again")
        ),
        h("div", { class: "subpanel" },
          h("h3", {}, "Starting your family's list?"),
          h("p", {}, "You'll be the first parent. You can invite everyone else next."),
          form
        )
      ),
      h("p", {}, h("button", { class: "btn btn-ghost btn-sm", onclick: () => sb.auth.signOut() }, "Sign out"))
    )
  );
}

// ---------- Gift plan ----------
function renderPlan() {
  const { scope } = planInfo();
  const gifts = planGifts();
  const people = others();
  const kid = S.me.role === "kid";

  const banner = scope === "parents"
    ? "👀 Shared with the other parents. Nobody ever sees the gifts planned for them."
    : kid
      ? "🤫 This is your secret list. Only you can see it!"
      : "🔒 Only you can see this list.";

  const q = S.search.trim().toLowerCase();
  const matchGift = (g) => !q || g.title.toLowerCase().includes(q);
  const visiblePeople = people.filter(
    (r) => !q || r.display_name.toLowerCase().includes(q) || gifts.some((g) => g.recipient_id === r.id && matchGift(g))
  );

  const totalBudget = people.reduce((s, r) => s + budgetFor(r.id), 0);

  return h("section", { class: "view" },
    h("p", { class: "banner" }, banner),
    h("div", { class: "stats" },
      stat(people.length, "People"),
      stat(gifts.length, "Gifts"),
      stat(gifts.filter((g) => g.status !== "idea").length, "Bought"),
      stat(money(spentOn(gifts)), "Spent"),
      stat(money(totalBudget), "Budget")
    ),
    h("div", { class: "toolbar panel" },
      h("input", {
        id: "plan-search", type: "search", placeholder: "🔍 Search gifts or people…", value: S.search,
        oninput: (e) => { S.search = e.target.value; render(); },
      }),
      !gifts.length && h("button", { class: "btn btn-ghost", onclick: bringOverIdeas }, `↩ Bring over ideas from ${S.year - 1}`),
      h("button", { class: "btn btn-ghost", onclick: exportYear }, "⬇ Export")
    ),
    people.length
      ? h("div", { class: "members" }, visiblePeople.map((r) => recipientCard(r, gifts.filter((g) => g.recipient_id === r.id && (matchGift(g) || r.display_name.toLowerCase().includes(q))))))
      : h("p", { class: "empty" }, S.me.role === "parent"
          ? "It's just you so far! Add your family in the 👪 Family tab."
          : "Nobody else is in the family list yet.")
  );
}

const stat = (value, label) => h("div", { class: "stat" }, h("span", {}, String(value)), h("label", {}, label));

function recipientCard(r, gifts) {
  const allGifts = planGifts().filter((g) => g.recipient_id === r.id);
  const budget = budgetFor(r.id);
  const spent = spentOn(allGifts);
  const over = budget > 0 && spent > budget;
  const giftsText = plural(allGifts.length, "gift");
  const line = budget > 0
    ? `${giftsText} · ${money(spent)} of ${money(budget)}${over ? " — over budget!" : ""}`
    : `${giftsText} · ${money(spent)} · no budget set`;

  return h("article", { class: "card" },
    h("div", { class: "ribbon", "aria-hidden": "true" }),
    h("header", { class: "card-head" },
      avatarButton(memberAvatar(r)),
      h("div", { class: "who" },
        h("h2", { class: "name" }, r.display_name),
        h("div", { class: `budget-line${over ? " over" : ""}` }, line)
      ),
      h("button", { class: "icon-btn", title: "Set budget", "aria-label": `Set budget for ${r.display_name}`, onclick: () => setBudget(r) }, "💰")
    ),
    h("div", { class: "progress", style: budget > 0 ? null : "visibility:hidden" },
      h("div", { class: `bar${over ? " over" : ""}`, style: `width:${budget > 0 ? Math.min((spent / budget) * 100, 100) : 0}%` })
    ),
    h("ul", { class: "gifts", dataset: { empty: "No gifts yet — what would they love?" } },
      gifts.map((g) => (S.editing && S.editing.type === "gift" && S.editing.id === g.id ? giftEditor(g) : giftRow(g, r)))
    ),
    wishPeek(r),
    addGiftForm(r)
  );
}

function giftRow(g, r) {
  const link = normalizeLink(g.link);
  return h("li", { class: `gift ${g.status}` },
    h("button", {
      type: "button", class: `status ${g.status}`, title: "Click to change status",
      onclick: async (e) => {
        const next = STATUSES[(STATUSES.indexOf(g.status) + 1) % STATUSES.length];
        const { clientX, clientY } = e;
        if (await run(sb.from("cb_gifts").update({ status: next }).eq("id", g.id)) && next === "wrapped") {
          celebrate(clientX, clientY);
          const mine = planGifts().filter((x) => x.recipient_id === r.id);
          if (mine.length && mine.every((x) => x.status === "wrapped")) toast(`All of ${r.display_name}'s gifts are wrapped! 🎉`);
        }
      },
    }, STATUS_LABEL[g.status]),
    h("span", { class: "g-icon", "aria-hidden": "true" }, giftIcon(g.title)),
    h("span", { class: "g-title" },
      link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer", title: link }, g.title + " ↗") : g.title,
      g.caution_with && h("span", { class: "caution", title: "Someone may already have this one covered" }, `⚠️ Check with ${g.caution_with}`)
    ),
    h("span", { class: "g-price" }, g.price ? money(g.price) : ""),
    h("button", {
      class: "icon-btn", title: "Edit gift", "aria-label": "Edit gift",
      onclick: () => { S.editing = { type: "gift", id: g.id }; S.focusNext = `edit-${g.id}-${g.link ? "title" : "link"}`; render(); },
    }, "✏️"),
    h("button", {
      class: "icon-btn", title: "Remove gift", "aria-label": "Remove gift",
      onclick: () => run(sb.from("cb_gifts").delete().eq("id", g.id)),
    }, "✖")
  );
}

function itemEditor(item, { table, withNote = false, onSaved } = {}) {
  const id = item.id;
  const form = h("form", {
    class: "item-edit-form", autocomplete: "off",
    onsubmit: async (e) => {
      e.preventDefault();
      const title = form.elements.title.value.trim();
      if (!title) return;
      const rawLink = form.elements.link.value.trim();
      const link = normalizeLink(rawLink);
      if (rawLink && !link) {
        toast("That link doesn't look right. Try copying it again 🔗");
        return form.elements.link.focus();
      }
      const patch = { title, price: Math.max(0, Number(form.elements.price.value) || 0), link: link || null };
      if (withNote) patch.note = form.elements.note.value.trim() || null;
      if (onSaved) Object.assign(patch, await onSaved(patch));
      S.editing = null;
      await run(sb.from(table).update(patch).eq("id", id));
    },
    onkeydown: (e) => { if (e.key === "Escape") { S.editing = null; render(); } },
  },
    h("input", { id: `edit-${id}-title`, name: "title", maxlength: 80, required: true, "aria-label": "Name", value: item.title }),
    h("input", { name: "price", type: "number", min: 0, step: "0.01", placeholder: "$", "aria-label": "Price", value: item.price || "" }),
    h("input", { id: `edit-${id}-link`, name: "link", inputmode: "url", placeholder: "Paste a link…", "aria-label": "Link", value: item.link || "" }),
    withNote && h("input", { name: "note", maxlength: 200, placeholder: "Note (size, colour…)", "aria-label": "Note", value: item.note || "" }),
    h("div", { class: "edit-actions" },
      h("button", { type: "button", class: "btn btn-ghost btn-sm", onclick: () => { S.editing = null; render(); } }, "Cancel"),
      h("button", { type: "submit", class: "btn btn-green btn-sm" }, "Save")
    )
  );
  return h("li", { class: "gift editing" }, form);
}

function giftEditor(g) {
  return itemEditor(g, {
    table: "cb_gifts",
    onSaved: async (patch) =>
      S.me.role !== "parent" && patch.title !== g.title
        ? { caution_with: await checkDuplicate(g.recipient_id, patch.title) }
        : {},
  });
}

function addGiftForm(r) {
  const fid = `add-${r.id}`;
  const form = h("form", {
    class: "gift-form", autocomplete: "off",
    onsubmit: async (e) => {
      e.preventDefault();
      const title = form.elements.title.value.trim();
      if (!title) return;
      S.focusNext = `${fid}-title`;
      await addGift(r, {
        title,
        price: Math.max(0, Number(form.elements.price.value) || 0),
        link: normalizeLink(form.elements.link.value),
      });
    },
  },
    h("input", { id: `${fid}-title`, name: "title", maxlength: 80, required: true, placeholder: "Gift idea…", "aria-label": `Gift idea for ${r.display_name}` }),
    h("input", { name: "price", type: "number", min: 0, step: "0.01", placeholder: "$", "aria-label": "Price" }),
    h("input", { name: "link", inputmode: "url", placeholder: "Link (optional)", "aria-label": "Link" }),
    h("button", { type: "submit", class: "btn btn-green" }, "Add 🎁")
  );
  return form;
}

async function checkDuplicate(recipientId, title) {
  const { data, error } = await sb.rpc("cb_check_duplicate", {
    fam: S.family.id, yr: S.year, recipient: recipientId, gift_title: title,
  });
  if (error) console.warn(error);
  return error ? null : data;
}

async function addGift(r, { title, price = 0, link = "", wish_id = null }) {
  const { scope } = planInfo();
  const caution = S.me.role !== "parent" ? await checkDuplicate(r.id, title) : null;
  const ok = await run(sb.from("cb_gifts").insert({
    family_id: S.family.id, year: S.year, scope, owner_id: S.me.id, recipient_id: r.id,
    title, price: Number(price) || 0, link: link || null, wish_id, caution_with: caution,
  }));
  if (ok && caution) {
    await notice({
      icon: "⚠️",
      title: "Heads up!",
      message: `Check with ${caution} about “${title}” for ${r.display_name} before you buy it. They might already have this one covered.`,
    });
  }
  return ok;
}

async function setBudget(r) {
  const v = prompt(`Budget for ${r.display_name} ($):`, budgetFor(r.id) || "");
  if (v === null) return;
  const { key } = planInfo();
  await run(sb.from("cb_budgets").upsert({
    family_id: S.family.id, year: S.year, plan_key: key, recipient_id: r.id, amount: Math.max(0, Number(v) || 0),
  }));
}

// A peek at someone's wish list from their gift-plan card (adults only).
function wishPeek(r) {
  if (!isAdult()) return null;
  const ws = S.wishes.filter((w) => w.member_id === r.id);
  if (!ws.length) return null;
  const d = h("details", {
    class: "wish-peek", open: S.openPeeks.has(r.id),
    ontoggle: () => (d.open ? S.openPeeks.add(r.id) : S.openPeeks.delete(r.id)),
  },
    h("summary", {}, `⭐ ${firstName(r)}'s wish list (${ws.length})`),
    h("ul", { class: "wish-mini" }, ws.map((w) => wishRow(w, { plannable: r })))
  );
  return d;
}

// ---------- Wish lists ----------
function renderWishes() {
  const mine = S.wishes.filter((w) => w.member_id === S.me.id);
  const kid = S.me.role === "kid";

  const myPanel = h("section", { class: "card wish-card mine" },
    h("header", { class: "card-head" },
      avatarButton(memberAvatar(S.me)),
      h("div", { class: "who" },
        h("h2", { class: "name" }, kid ? "My Christmas wish list ✨" : "My wish list"),
        h("div", { class: "budget-line" }, kid
          ? "Add everything you're hoping for! The grown-ups in the family can see this list."
          : "The other grown-ups in the family can see this list.")
      )
    ),
    h("ul", { class: "gifts", dataset: { empty: "Nothing here yet. What are you wishing for?" } },
      mine.map((w) => (S.editing && S.editing.type === "wish" && S.editing.id === w.id
        ? itemEditor(w, { table: "cb_wishes", withNote: true })
        : wishRow(w, { editable: true })))
    ),
    addWishForm(S.me),
    !mine.length && h("button", { class: "btn btn-ghost btn-sm", onclick: bringOverWishes }, `↩ Copy my wishes from ${S.year - 1}`)
  );

  if (kid) return h("section", { class: "view" }, myPanel);

  const people = others();
  return h("section", { class: "view" },
    h("p", { class: "banner" }, "⭐ Wish lists are visible to every grown-up in the family. Kids only see their own. Tap “+ Plan it” to add a wish to your gift plan."),
    myPanel,
    h("h2", { class: "section-title" }, "Everyone's wish lists"),
    people.length
      ? h("div", { class: "members" },
          people.map((r) => {
            const ws = S.wishes.filter((w) => w.member_id === r.id);
            const canEdit = S.me.role === "parent";
            return h("article", { class: "card wish-card" },
              h("div", { class: "ribbon", "aria-hidden": "true" }),
              h("header", { class: "card-head" },
                avatarButton(memberAvatar(r)),
                h("div", { class: "who" },
                  h("h2", { class: "name" }, r.display_name),
                  h("div", { class: "budget-line" }, `${ROLE_LABEL[r.role]} · ${plural(ws.length, "wish", "wishes")}`)
                )
              ),
              h("ul", { class: "gifts", dataset: { empty: `${firstName(r)} hasn't added any wishes yet.` } },
                ws.map((w) => (S.editing && S.editing.type === "wish" && S.editing.id === w.id
                  ? itemEditor(w, { table: "cb_wishes", withNote: true })
                  : wishRow(w, { editable: canEdit, plannable: r })))
              ),
              canEdit && r.role === "kid" && addWishForm(r)
            );
          })
        )
      : h("p", { class: "empty" }, "Nobody else is in the family list yet.")
  );
}

function wishRow(w, { editable = false, plannable = null } = {}) {
  const link = normalizeLink(w.link);
  const planned = S.gifts.some((g) => g.wish_id === w.id);
  return h("li", { class: "gift wish" },
    h("span", { class: "g-icon", "aria-hidden": "true" }, giftIcon(w.title)),
    h("span", { class: "g-title" },
      link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer", title: link }, w.title + " ↗") : w.title,
      w.note && h("small", { class: "g-note" }, w.note)
    ),
    h("span", { class: "g-price" }, w.price ? money(w.price) : ""),
    plannable && (planned
      ? h("span", { class: "planned", title: "Already in your gift plan" }, "✓ Planned")
      : h("button", {
          class: "btn btn-ghost btn-sm", title: "Add to your gift plan",
          onclick: () => addGift(plannable, { title: w.title, price: w.price, link: w.link, wish_id: w.id })
            .then((ok) => ok && toast(`Added to your plan for ${plannable.display_name} 🎁`)),
        }, "+ Plan it")),
    editable && h("button", {
      class: "icon-btn", title: "Edit wish", "aria-label": "Edit wish",
      onclick: () => { S.editing = { type: "wish", id: w.id }; S.focusNext = `edit-${w.id}-title`; render(); },
    }, "✏️"),
    editable && h("button", {
      class: "icon-btn", title: "Remove wish", "aria-label": "Remove wish",
      onclick: () => run(sb.from("cb_wishes").delete().eq("id", w.id)),
    }, "✖")
  );
}

function addWishForm(member) {
  const fid = `wish-${member.id}`;
  const form = h("form", {
    class: "gift-form wish-form", autocomplete: "off",
    onsubmit: async (e) => {
      e.preventDefault();
      const title = form.elements.title.value.trim();
      if (!title) return;
      const rawLink = form.elements.link.value.trim();
      const link = normalizeLink(rawLink);
      if (rawLink && !link) return toast("That link doesn't look right. Try copying it again 🔗");
      S.focusNext = `${fid}-title`;
      await run(sb.from("cb_wishes").insert({
        family_id: S.family.id, year: S.year, member_id: member.id, title,
        price: Math.max(0, Number(form.elements.price.value) || 0),
        link: link || null, note: form.elements.note.value.trim() || null,
      }), member.id === S.me.id ? "Added to your wish list ⭐" : null);
    },
  },
    h("input", { id: `${fid}-title`, name: "title", maxlength: 80, required: true, placeholder: "I wish for…", "aria-label": "Wish" }),
    h("input", { name: "price", type: "number", min: 0, step: "0.01", placeholder: "$", "aria-label": "Price (optional)" }),
    h("input", { name: "link", inputmode: "url", placeholder: "Link (optional)", "aria-label": "Link" }),
    h("input", { name: "note", maxlength: 200, placeholder: "Note: size, colour… (optional)", "aria-label": "Note", class: "note-input" }),
    h("button", { type: "submit", class: "btn btn-green" }, "Add ⭐")
  );
  return form;
}

// ---------- Family (parents) ----------
function renderFamily() {
  const legacy = readLegacy();
  const legacyDone = localStorage.getItem(LEGACY_KEY + ".imported") === S.family.id;

  const avBtn = avatarButton(S.newMemberAvatar, {
    title: "Choose how they look", cls: "avatar-pick",
    onclick: () => openAvatarDialog(S.newMemberAvatar, (av) => { S.newMemberAvatar = av; render(); }),
  });
  const addForm = h("form", {
    class: "row-form", autocomplete: "off",
    onsubmit: async (e) => {
      e.preventDefault();
      const f = addForm.elements;
      const name = f.name.value.trim();
      const email = f.email.value.trim().toLowerCase() || null;
      S.focusNext = "new-member-name";
      if (await run(sb.from("cb_members").insert({
        family_id: S.family.id, display_name: name, email, role: f.role.value, avatar: S.newMemberAvatar,
      }), `${name} joined the family list! 🎅`)) {
        S.newMemberAvatar = Avatar.random();
        render();
      }
    },
  },
    avBtn,
    h("input", { id: "new-member-name", name: "name", required: true, maxlength: 40, placeholder: "Name" }),
    h("input", { name: "email", type: "email", placeholder: "Email (to invite them)" }),
    roleSelect("kid"),
    h("button", { class: "btn btn-red", type: "submit" }, "+ Add")
  );

  return h("section", { class: "view" },
    h("section", { class: "panel" },
      h("div", { class: "panel-head" },
        h("h2", {}, `👪 ${S.family.name}`),
        h("button", {
          class: "btn btn-ghost btn-sm",
          onclick: async () => {
            const name = prompt("Family name:", S.family.name);
            if (name && name.trim()) await run(sb.from("cb_families").update({ name: name.trim() }).eq("id", S.family.id));
          },
        }, "✏️ Rename")
      ),
      h("p", { class: "hint" },
        "Add everyone you buy for. Give them an email to invite them: they sign in with that address and join automatically. ",
        h("strong", {}, "Parents"), " share the gift plan and manage the family. ",
        h("strong", {}, "Adults"), " get a private gift plan and see the wish lists. ",
        h("strong", {}, "Kids"), " get a wish list and a secret gift list."
      ),
      addForm
    ),
    h("ul", { class: "member-list" }, S.members.map(memberRow)),
    legacy && !legacyDone && h("section", { class: "panel" },
      h("h3", {}, "🎁 Bring in your old list"),
      h("p", {}, `This device has a list from before sign-in (${plural(legacy.members.length, "person", "people")}, ${plural(legacy.members.reduce((s, m) => s + (m.gifts || []).length, 0), "gift")}). Bring it into the parents' gift plan for ${S.year}?`),
      h("button", { class: "btn btn-green", onclick: () => importLegacy(legacy) }, "Bring it in"), " ",
      h("button", { class: "btn btn-ghost", onclick: () => { localStorage.setItem(LEGACY_KEY + ".imported", S.family.id); render(); } }, "No thanks")
    ),
    h("section", { class: "panel" },
      h("h3", {}, "Import a saved file"),
      h("p", { class: "hint" }, "Files exported from the first version of Christmas Bag go into the parents' gift plan for this year."),
      h("label", { class: "btn btn-ghost", for: "importFile" }, "⬆ Import file"),
      h("input", {
        id: "importFile", type: "file", accept: "application/json", hidden: true,
        onchange: async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          try {
            const data = JSON.parse(await file.text());
            if (!data || !Array.isArray(data.members)) throw new Error("bad format");
            await importLegacy(data);
          } catch {
            toast("That file doesn't look like a Christmas Bag list 🤔");
          }
        },
      })
    )
  );
}

function roleSelect(value) {
  return h("select", { name: "role", "aria-label": "Role" },
    Object.entries(ROLE_LABEL).map(([v, label]) => h("option", { value: v, selected: v === value }, label))
  );
}

function memberRow(m) {
  const me = m.id === S.me.id;
  const editing = S.editing && S.editing.type === "member" && S.editing.id === m.id;
  const av = avatarButton(memberAvatar(m), {
    title: `Change ${m.display_name}'s avatar`,
    onclick: () => openAvatarDialog(memberAvatar(m), (a) =>
      run(me ? sb.rpc("cb_update_my_avatar", { fam: S.family.id, new_avatar: a })
             : sb.from("cb_members").update({ avatar: a }).eq("id", m.id))),
  });

  if (editing) {
    const form = h("form", {
      class: "row-form", autocomplete: "off",
      onsubmit: async (e) => {
        e.preventDefault();
        const f = form.elements;
        S.editing = null;
        await run(sb.from("cb_members").update({
          display_name: f.name.value.trim(), email: f.email.value.trim().toLowerCase() || null, role: f.role.value,
        }).eq("id", m.id), "Saved ✨");
      },
      onkeydown: (e) => { if (e.key === "Escape") { S.editing = null; render(); } },
    },
      h("input", { id: `member-${m.id}-name`, name: "name", required: true, maxlength: 40, value: m.display_name, "aria-label": "Name" }),
      h("input", { name: "email", type: "email", value: m.email || "", placeholder: "Email", "aria-label": "Email", disabled: !!m.user_id }),
      roleSelect(m.role),
      h("button", { type: "button", class: "btn btn-ghost btn-sm", onclick: () => { S.editing = null; render(); } }, "Cancel"),
      h("button", { type: "submit", class: "btn btn-green btn-sm" }, "Save")
    );
    return h("li", { class: "member-row editing" }, av, form);
  }

  let status;
  if (m.user_id) status = h("span", { class: "pill ok" }, "✅ Joined");
  else if (m.email) status = h("span", { class: "pill wait" }, "✉️ Not joined yet");
  else status = h("span", { class: "pill none" }, "No email");

  return h("li", { class: "member-row" },
    av,
    h("div", { class: "who" },
      h("strong", {}, m.display_name, me ? " (you)" : ""),
      h("small", {}, `${ROLE_LABEL[m.role]}${m.email ? " · " + m.email : ""}`)
    ),
    status,
    h("div", { class: "row-actions" },
      !m.user_id && m.email && h("a", { class: "btn btn-red btn-sm", href: inviteMailto(m) }, "✉️ Send invite"),
      !m.user_id && m.email && h("button", {
        class: "btn btn-ghost btn-sm", title: "Copy the invite message to paste into a text or chat",
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(inviteText(m));
            toast("Invite copied: paste it into a text or chat 📋");
          } catch {
            prompt("Copy this invite:", inviteText(m));
          }
        },
      }, "📋 Copy"),
      h("button", {
        class: "icon-btn", title: "Edit", "aria-label": `Edit ${m.display_name}`,
        onclick: () => { S.editing = { type: "member", id: m.id }; S.focusNext = `member-${m.id}-name`; render(); },
      }, "✏️"),
      !me && h("button", {
        class: "icon-btn", title: "Remove", "aria-label": `Remove ${m.display_name}`,
        onclick: () => {
          if (confirm(`Remove ${m.display_name} from the family list? Their wishes and every gift planned for them, in every year, will be deleted too.`)) {
            run(sb.from("cb_members").delete().eq("id", m.id), `${m.display_name} was removed.`);
          }
        },
      }, "🗑️")
    )
  );
}

function inviteText(m) {
  const kid = m.role === "kid";
  return [
    `Hi ${firstName(m)}! 🎄`,
    "",
    kid
      ? "You're invited to our family Christmas Bag! Make your Christmas wish list, and keep a secret list of gifts you want to give (only you can see it)."
      : `You're invited to the ${S.family.name} Christmas Bag, where we share wish lists and plan gifts for Christmas.`,
    "",
    `1. Open ${SITE_URL}`,
    `2. Sign in with this email address: ${m.email}`,
    "3. Click the sign-in link that arrives in your inbox.",
    "",
    "Merry Christmas! 🎅",
    S.me.display_name,
  ].join("\n");
}

function inviteMailto(m) {
  const subject = `You're invited to our family Christmas Bag 🎄`;
  return `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(inviteText(m))}`;
}

// ---------- Year carry-over ----------
async function bringOverIdeas() {
  const prev = S.year - 1;
  const { scope, key } = planInfo();
  let q = sb.from("cb_gifts").select("*").eq("family_id", S.family.id).eq("year", prev).eq("scope", scope).eq("status", "idea");
  if (scope === "private") q = q.eq("owner_id", S.me.id);
  const [{ data: gifts, error }, { data: budgets, error: bErr }] = await Promise.all([
    q,
    sb.from("cb_budgets").select("*").eq("family_id", S.family.id).eq("year", prev).eq("plan_key", key),
  ]);
  if (error || bErr) return toast("😬 " + (error || bErr).message);
  if (!gifts.length && !budgets.length) return toast(`Nothing to bring over from ${prev}.`);
  if (gifts.length) {
    const ok = await run(sb.from("cb_gifts").insert(gifts.map((g) => ({
      family_id: S.family.id, year: S.year, scope, owner_id: S.me.id, recipient_id: g.recipient_id,
      title: g.title, price: g.price, link: g.link, caution_with: g.caution_with,
    }))));
    if (!ok) return;
  }
  if (budgets.length) {
    await run(sb.from("cb_budgets").upsert(budgets.map((b) => ({ ...b, year: S.year }))));
  }
  toast(`Brought over ${plural(gifts.length, "idea")} from ${prev} ✨`);
}

async function bringOverWishes() {
  const prev = S.year - 1;
  const { data, error } = await sb.from("cb_wishes").select("*")
    .eq("family_id", S.family.id).eq("year", prev).eq("member_id", S.me.id);
  if (error) return toast("😬 " + error.message);
  if (!data.length) return toast(`No wishes from ${prev} to copy.`);
  await run(sb.from("cb_wishes").insert(data.map((w) => ({
    family_id: S.family.id, year: S.year, member_id: S.me.id, title: w.title, price: w.price, link: w.link, note: w.note,
  }))), `Copied ${plural(data.length, "wish", "wishes")} from ${prev} ⭐`);
}

// ---------- Export / import ----------
function exportYear() {
  const name = (id) => (memberById(id) || {}).display_name || "?";
  const data = {
    family: S.family.name,
    year: S.year,
    exportedBy: S.me.display_name,
    giftPlan: planGifts().map((g) => ({ for: name(g.recipient_id), title: g.title, price: Number(g.price), link: g.link, status: g.status })),
    wishLists: S.wishes.map((w) => ({ who: name(w.member_id), title: w.title, price: Number(w.price), link: w.link, note: w.note })),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = h("a", { href: URL.createObjectURL(blob), download: `christmas-bag-${S.year}.json` });
  a.click();
  URL.revokeObjectURL(a.href);
}

function readLegacy() {
  try {
    const data = JSON.parse(localStorage.getItem(LEGACY_KEY));
    return data && Array.isArray(data.members) && data.members.length ? data : null;
  } catch {
    return null;
  }
}

// Old format: { members: [{ name, emoji | avatar, budget, gifts: [{ title, price, link, status }] }] }
async function importLegacy(data) {
  let people = 0, giftCount = 0, skipped = 0;
  showLoading("Bringing in your list… 🎁");
  try {
    for (const old of data.members) {
      const name = String(old.name || "Someone").trim().slice(0, 40);
      let m = S.members.find((x) => x.display_name.toLowerCase() === name.toLowerCase());
      if (m && m.id === S.me.id) {
        skipped += (old.gifts || []).length; // gifts for yourself stay a surprise
        continue;
      }
      if (!m) {
        const avatar = old.avatar && typeof old.avatar === "object" ? Avatar.normalize(old.avatar) : { emoji: String(old.emoji || "🎅").slice(0, 16) };
        const { data: row, error } = await sb.from("cb_members")
          .insert({ family_id: S.family.id, display_name: name, role: "kid", avatar }).select().single();
        if (error) throw error;
        m = row;
        S.members.push(row);
        people++;
      }
      const gifts = (Array.isArray(old.gifts) ? old.gifts : []).map((g) => ({
        family_id: S.family.id, year: S.year, scope: "parents", owner_id: S.me.id, recipient_id: m.id,
        title: String(g.title || "Gift").slice(0, 80), price: Math.max(0, Number(g.price) || 0),
        link: normalizeLink(g.link) || null, status: STATUSES.includes(g.status) ? g.status : "idea",
      }));
      if (gifts.length) {
        const { error } = await sb.from("cb_gifts").insert(gifts);
        if (error) throw error;
        giftCount += gifts.length;
      }
      if (Number(old.budget) > 0) {
        const { error } = await sb.from("cb_budgets").upsert({
          family_id: S.family.id, year: S.year, plan_key: "parents", recipient_id: m.id, amount: Number(old.budget),
        });
        if (error) throw error;
      }
    }
    localStorage.setItem(LEGACY_KEY + ".imported", S.family.id);
    toast(`Brought in ${plural(giftCount, "gift")}${people ? ` and ${plural(people, "new person", "new people")}` : ""} 🎉`);
    if (skipped) notice({ icon: "🤫", title: "Some gifts were skipped", message: `${plural(skipped, "gift")} on the old list were for you, so they weren't brought in. No peeking!` });
    if (people) S.tab = "family";
  } catch (e) {
    toast("😬 " + (e.message || "Import failed"));
  }
  await reload();
}

// ---------- Countdown ----------
function updateCountdown() {
  const now = new Date();
  let xmas = new Date(now.getFullYear(), 11, 25);
  const el = $("#countdown");
  if (now.getMonth() === 11 && now.getDate() === 25) {
    el.textContent = "🎉 Merry Christmas! 🎉";
    return;
  }
  if (now > xmas) xmas = new Date(now.getFullYear() + 1, 11, 25);
  const ms = xmas - now;
  const d = Math.floor(ms / 86400000);
  const hrs = Math.floor((ms % 86400000) / 3600000);
  const min = Math.floor((ms % 3600000) / 60000);
  el.textContent = `⏳ ${d} days, ${hrs} hours, ${min} minutes until Christmas`;
}
updateCountdown();
setInterval(updateCountdown, 30000);

// ---------- Snow ----------
(function snow() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#snow");
  const ctx = c.getContext("2d");
  let flakes = [];
  function resize() {
    c.width = innerWidth;
    c.height = innerHeight;
    const n = Math.min(160, Math.floor((c.width * c.height) / 9000));
    flakes = Array.from({ length: n }, () => ({
      x: Math.random() * c.width, y: Math.random() * c.height,
      r: 1 + Math.random() * 3, s: 0.3 + Math.random() * 1.2, d: Math.random() * Math.PI * 2,
    }));
  }
  function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    for (const f of flakes) {
      f.y += f.s;
      f.d += 0.01;
      f.x += Math.sin(f.d) * 0.5;
      if (f.y > c.height + 5) { f.y = -5; f.x = Math.random() * c.width; }
      ctx.moveTo(f.x, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();
    requestAnimationFrame(tick);
  }
  addEventListener("resize", resize);
  resize();
  tick();
})();

// ---------- Start ----------
$("#noticeDialog").addEventListener("click", (e) => {
  if (e.target.closest(".notice-ok") || e.target === e.currentTarget) e.currentTarget.close();
});

// Refresh when coming back to the tab, so changes made by others show up.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && S.me && !S.editing && !document.querySelector("dialog[open]")) reload();
});

sb.auth.onAuthStateChange((_event, session) => {
  const changed = (session && session.user.id) !== (S.session && S.session.user.id);
  S.session = session;
  // Don't call Supabase inside this callback; defer.
  if (changed || _event === "INITIAL_SESSION") setTimeout(boot, 0);
});
