(() => {
  "use strict";

  const STORAGE_KEY = "christmasBag.v1";
  const STATUSES = ["idea", "bought", "wrapped"];
  const STATUS_LABEL = { idea: "💡 Idea", bought: "🛍️ Bought", wrapped: "🎁 Wrapped" };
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
    const t = title.toLowerCase();
    const hit = GIFT_ICONS.find(([re]) => re.test(t));
    return hit ? hit[1] : "🎁";
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const money = (n) =>
    "$" + (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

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

  // ---------- State ----------
  let state = load();
  let editing = null; // { memberId, giftId } of the gift being edited inline

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (data && Array.isArray(data.members)) return data;
    } catch { /* fall through */ }
    return { members: [] };
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function commit() {
    save();
    render();
  }

  const findMember = (id) => state.members.find((m) => m.id === id);

  // ---------- Avatars ----------
  // A member has either `avatar` (illustrated, from the builder) or `emoji`.
  function setAvatarContent(el, av) {
    if (av && av.emoji) {
      el.textContent = av.emoji;
      el.classList.add("is-emoji");
    } else {
      el.innerHTML = Avatar.svg(av); // built only from whitelisted option values
      el.classList.remove("is-emoji");
    }
  }
  const memberAvatar = (m) => (m.avatar ? m.avatar : { emoji: m.emoji || "🎅" });

  const dialog = $("#avatarDialog");
  let dialogState = null; // { current, onSave }

  function openAvatarDialog(initial, onSave) {
    dialogState = {
      current: initial.emoji ? { ...Avatar.random(), emoji: initial.emoji } : Avatar.normalize(initial),
      onSave,
    };
    renderAvatarDialog();
    dialog.showModal();
  }

  function renderAvatarDialog() {
    const cur = dialogState.current;
    setAvatarContent($(".avatar-preview", dialog), cur);

    const groupsEl = $(".avatar-groups", dialog);
    groupsEl.replaceChildren();
    for (const g of Avatar.GROUPS) {
      const row = document.createElement("div");
      row.className = "avatar-group";
      const label = document.createElement("span");
      label.className = "group-label";
      label.textContent = g.label;
      const opts = document.createElement("div");
      opts.className = "opts";
      for (const [value, info] of Object.entries(g.values)) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `opt opt-${g.type}`;
        b.dataset.key = g.key;
        b.dataset.value = value;
        const name = Array.isArray(info) ? info[0] : info;
        b.title = name;
        b.setAttribute("aria-label", `${g.label}: ${name}`);
        const selected = !cur.emoji && cur[g.key] === value;
        b.classList.toggle("selected", selected);
        b.setAttribute("aria-pressed", String(selected));
        if (g.type === "swatch") {
          b.style.background = info[1];
        } else {
          const { emoji, ...base } = cur;
          b.innerHTML = Avatar.svg({ ...base, [g.key]: value });
          const cap = document.createElement("small");
          cap.textContent = name;
          b.append(cap);
        }
        opts.append(b);
      }
      row.append(label, opts);
      groupsEl.append(row);
    }

    const emojiRow = $(".emoji-opts", dialog);
    emojiRow.replaceChildren(
      ...EMOJI_AVATARS.map((e) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "opt opt-emoji";
        b.dataset.emoji = e;
        b.textContent = e;
        b.classList.toggle("selected", cur.emoji === e);
        return b;
      })
    );
  }

  dialog.addEventListener("click", (e) => {
    const opt = e.target.closest(".opt");
    if (opt && opt.dataset.key) {
      const { emoji, ...rest } = dialogState.current;
      dialogState.current = { ...rest, [opt.dataset.key]: opt.dataset.value };
      renderAvatarDialog();
    } else if (opt && opt.dataset.emoji) {
      dialogState.current = { ...dialogState.current, emoji: opt.dataset.emoji };
      renderAvatarDialog();
    } else if (e.target.matches(".avatar-random")) {
      dialogState.current = Avatar.random();
      renderAvatarDialog();
    } else if (e.target.matches(".avatar-cancel")) {
      dialog.close();
    } else if (e.target.matches(".avatar-save")) {
      const cur = dialogState.current;
      dialogState.onSave(cur.emoji ? { emoji: cur.emoji } : Avatar.normalize(cur));
      dialog.close();
    } else if (e.target === dialog) {
      dialog.close(); // clicked the backdrop
    }
  });

  function applyAvatarToMember(m, av) {
    if (av.emoji) {
      m.emoji = av.emoji;
      delete m.avatar;
    } else {
      m.avatar = av;
      delete m.emoji;
    }
  }

  // Avatar picked for the next member added
  let pendingAvatar = Avatar.random();
  const pendingBtn = $("#memberAvatarBtn");
  const showPending = () => setAvatarContent(pendingBtn, pendingAvatar);
  pendingBtn.addEventListener("click", () =>
    openAvatarDialog(pendingAvatar, (av) => { pendingAvatar = av; showPending(); })
  );
  showPending();

  // ---------- Rendering ----------
  const membersEl = $("#members");
  const tpl = $("#memberTpl");

  function render() {
    membersEl.replaceChildren(...state.members.map(renderMember));
    $("#empty").hidden = state.members.length > 0;
    renderStats();
    applySearch();
  }

  function renderMember(m) {
    const node = tpl.content.firstElementChild.cloneNode(true);
    node.dataset.id = m.id;

    setAvatarContent($(".avatar", node), memberAvatar(m));
    $(".name", node).textContent = m.name;

    const spent = spentFor(m);
    const line = $(".budget-line", node);
    const bar = $(".bar", node);
    const count = m.gifts.length;
    const giftsText = `${count} gift${count === 1 ? "" : "s"}`;

    if (m.budget > 0) {
      const pct = (spent / m.budget) * 100;
      const over = spent > m.budget;
      line.textContent = `${giftsText} · ${money(spent)} of ${money(m.budget)}${over ? " — over budget!" : ""}`;
      line.classList.toggle("over", over);
      bar.style.width = Math.min(pct, 100) + "%";
      bar.classList.toggle("over", over);
    } else {
      line.textContent = `${giftsText} · ${money(spent)} · no budget set`;
      $(".progress", node).style.visibility = "hidden";
    }

    $(".gifts", node).replaceChildren(
      ...m.gifts.map((g) =>
        editing && editing.memberId === m.id && editing.giftId === g.id ? renderGiftEditor(g) : renderGift(g)
      )
    );
    return node;
  }

  const iconButton = (action, title, text) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "icon-btn";
    b.dataset.action = action;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.textContent = text;
    return b;
  };

  function renderGift(g) {
    const li = document.createElement("li");
    li.className = `gift ${g.status}`;
    li.dataset.giftId = g.id;

    const status = document.createElement("button");
    status.type = "button";
    status.className = `status ${g.status}`;
    status.dataset.action = "cycle";
    status.title = "Click to change status";
    status.textContent = STATUS_LABEL[g.status];

    const icon = document.createElement("span");
    icon.className = "g-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = giftIcon(g.title);

    const title = document.createElement("span");
    title.className = "g-title";
    const link = normalizeLink(g.link);
    if (link) {
      const a = document.createElement("a");
      a.href = link;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = g.title + " ↗";
      a.title = link;
      title.append(a);
    } else {
      title.textContent = g.title;
    }

    const price = document.createElement("span");
    price.className = "g-price";
    price.textContent = g.price ? money(g.price) : "";

    li.append(
      status, icon, title, price,
      iconButton("edit-gift", "Edit gift", "✏️"),
      iconButton("delete-gift", "Remove gift", "✖")
    );
    return li;
  }

  function renderGiftEditor(g) {
    const li = document.createElement("li");
    li.className = "gift editing";
    li.dataset.giftId = g.id;

    const form = document.createElement("form");
    form.className = "gift-edit-form";
    form.autocomplete = "off";
    form.innerHTML = `
      <input name="title" type="text" maxlength="80" required aria-label="Gift name" />
      <input name="price" type="number" min="0" step="0.01" placeholder="$" aria-label="Price" />
      <input name="link" type="text" inputmode="url" placeholder="Paste a link…" aria-label="Link" />
      <div class="edit-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-action="cancel-edit">Cancel</button>
        <button type="submit" class="btn btn-green btn-sm">Save</button>
      </div>`;
    form.elements.title.value = g.title;
    form.elements.price.value = g.price || "";
    form.elements.link.value = g.link || "";
    li.append(form);
    return li;
  }

  const spentFor = (m) =>
    m.gifts.reduce((sum, g) => sum + (g.status !== "idea" ? Number(g.price) || 0 : 0), 0);

  function renderStats() {
    const gifts = state.members.flatMap((m) => m.gifts);
    $("#statMembers").textContent = state.members.length;
    $("#statGifts").textContent = gifts.length;
    $("#statDone").textContent = gifts.filter((g) => g.status !== "idea").length;
    $("#statSpent").textContent = money(state.members.reduce((s, m) => s + spentFor(m), 0));
    $("#statBudget").textContent = money(state.members.reduce((s, m) => s + (Number(m.budget) || 0), 0));
  }

  // ---------- Search ----------
  const searchEl = $("#search");
  function applySearch() {
    const q = searchEl.value.trim().toLowerCase();
    membersEl.querySelectorAll(".card").forEach((card) => {
      const member = findMember(card.dataset.id);
      const nameMatch = member.name.toLowerCase().includes(q);
      let anyGift = false;
      card.querySelectorAll(".gift").forEach((li) => {
        const g = member.gifts.find((x) => x.id === li.dataset.giftId);
        const match = !q || nameMatch || g.title.toLowerCase().includes(q);
        li.classList.toggle("hidden", !match);
        anyGift ||= match;
      });
      card.hidden = q && !nameMatch && !anyGift;
    });
  }
  searchEl.addEventListener("input", applySearch);

  // ---------- Events ----------
  $("#memberForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#memberName").value.trim();
    if (!name) return;
    const m = {
      id: uid(),
      name,
      budget: Math.max(0, Number($("#memberBudget").value) || 0),
      gifts: [],
    };
    applyAvatarToMember(m, pendingAvatar);
    state.members.push(m);
    e.target.reset();
    pendingAvatar = Avatar.random();
    showPending();
    commit();
    toast(`${name} joined the nice list! 🎅`);
    $("#memberName").focus();
  });

  function focusCardField(memberId, selector) {
    const el = $(`.card[data-id="${memberId}"] ${selector}`);
    if (el) el.focus();
  }

  membersEl.addEventListener("submit", (e) => {
    const form = e.target;
    const m = findMember(form.closest(".card").dataset.id);

    if (form.matches(".gift-form")) {
      e.preventDefault();
      const title = form.elements.title.value.trim();
      if (!title) return;
      m.gifts.push({
        id: uid(),
        title,
        price: Math.max(0, Number(form.elements.price.value) || 0),
        link: normalizeLink(form.elements.link.value),
        status: "idea",
      });
      commit();
      focusCardField(m.id, '.gift-form input[name="title"]');
    } else if (form.matches(".gift-edit-form")) {
      e.preventDefault();
      const g = m.gifts.find((x) => x.id === form.closest(".gift").dataset.giftId);
      const title = form.elements.title.value.trim();
      if (!g || !title) return;
      const rawLink = form.elements.link.value.trim();
      const link = normalizeLink(rawLink);
      if (rawLink && !link) {
        toast("That link doesn't look right — try copying it again 🔗");
        form.elements.link.focus();
        return;
      }
      g.title = title;
      g.price = Math.max(0, Number(form.elements.price.value) || 0);
      g.link = link;
      editing = null;
      commit();
    }
  });

  membersEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && e.target.closest(".gift-edit-form")) {
      editing = null;
      render();
    }
  });

  membersEl.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const m = findMember(card.dataset.id);
    const giftLi = e.target.closest(".gift");
    const g = giftLi && m.gifts.find((x) => x.id === giftLi.dataset.giftId);
    const action = e.target.closest("[data-action]")?.dataset.action;

    if (action === "cycle" && g) {
      g.status = STATUSES[(STATUSES.indexOf(g.status) + 1) % STATUSES.length];
      commit();
      if (g.status === "wrapped") {
        celebrate(e.clientX, e.clientY);
        if (m.gifts.length && m.gifts.every((x) => x.status === "wrapped")) {
          toast(`All of ${m.name}'s gifts are wrapped! 🎉`);
        }
      }
    } else if (action === "delete-gift" && g) {
      m.gifts = m.gifts.filter((x) => x !== g);
      if (editing && editing.giftId === g.id) editing = null;
      commit();
    } else if (action === "edit-gift" && g) {
      editing = { memberId: m.id, giftId: g.id };
      render();
      // Jump straight to the link box when there isn't one yet; otherwise the name.
      focusCardField(m.id, `.gift-edit-form input[name="${g.link ? "title" : "link"}"]`);
    } else if (action === "cancel-edit") {
      editing = null;
      render();
    } else if (e.target.closest(".delete-member")) {
      if (confirm(`Remove ${m.name} and all ${m.gifts.length} of their gifts?`)) {
        state.members = state.members.filter((x) => x !== m);
        commit();
      }
    } else if (e.target.closest(".edit-budget")) {
      const v = prompt(`Budget for ${m.name} ($):`, m.budget || "");
      if (v !== null) {
        m.budget = Math.max(0, Number(v) || 0);
        commit();
      }
    } else if (e.target.closest(".avatar")) {
      openAvatarDialog(memberAvatar(m), (av) => { applyAvatarToMember(m, av); commit(); });
    } else if (e.target.matches(".name")) {
      startRename(e.target, m);
    }
  });

  function startRename(el, m) {
    el.contentEditable = "true";
    el.focus();
    document.getSelection().selectAllChildren(el);
    const finish = (keep) => {
      el.contentEditable = "false";
      const v = el.textContent.trim();
      if (keep && v) m.name = v.slice(0, 40);
      commit();
    };
    el.addEventListener("blur", () => finish(true), { once: true });
    el.addEventListener("keydown", function onKey(ev) {
      if (ev.key === "Enter") { ev.preventDefault(); el.removeEventListener("keydown", onKey); el.blur(); }
      if (ev.key === "Escape") { el.textContent = m.name; el.removeEventListener("keydown", onKey); el.blur(); }
    });
  }

  // ---------- Export / Import ----------
  $("#exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `christmas-bag-${new Date().getFullYear()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("#importFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.members)) throw new Error("bad format");
      state = {
        members: data.members.map((m) => {
          const member = {
            id: String(m.id || uid()),
            name: String(m.name || "Someone").slice(0, 40),
            budget: Math.max(0, Number(m.budget) || 0),
            gifts: (Array.isArray(m.gifts) ? m.gifts : []).map((g) => ({
              id: String(g.id || uid()),
              title: String(g.title || "Gift").slice(0, 80),
              price: Math.max(0, Number(g.price) || 0),
              link: normalizeLink(g.link),
              status: STATUSES.includes(g.status) ? g.status : "idea",
            })),
          };
          if (m.avatar && typeof m.avatar === "object") member.avatar = Avatar.normalize(m.avatar);
          else member.emoji = String(m.emoji || "🎅").slice(0, 16);
          return member;
        }),
      };
      editing = null;
      commit();
      toast("List imported! 📜");
    } catch {
      toast("That file doesn't look like a Christmas Bag list 🤔");
    }
    e.target.value = "";
  });

  // ---------- Toast & confetti ----------
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function celebrate(x, y) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bits = ["✨", "⭐", "❄️", "🎉"];
    for (let i = 0; i < 12; i++) {
      const s = document.createElement("span");
      s.textContent = bits[i % bits.length];
      Object.assign(s.style, {
        position: "fixed", left: x + "px", top: y + "px", zIndex: 20,
        pointerEvents: "none", fontSize: "18px",
      });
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
    const h = Math.floor((ms % 86400000) / 3600000);
    const min = Math.floor((ms % 3600000) / 60000);
    el.textContent = `⏳ ${d} days, ${h} hours, ${min} minutes until Christmas`;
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
        x: Math.random() * c.width,
        y: Math.random() * c.height,
        r: 1 + Math.random() * 3,
        s: 0.3 + Math.random() * 1.2,
        d: Math.random() * Math.PI * 2,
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

  render();
})();
