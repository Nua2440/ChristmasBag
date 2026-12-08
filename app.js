(() => {
  "use strict";

  const STORAGE_KEY = "christmasBag.v1";
  const STATUSES = ["idea", "bought", "wrapped"];
  const STATUS_LABEL = { idea: "💡 Idea", bought: "🛍️ Bought", wrapped: "🎁 Wrapped" };

  const $ = (sel, root = document) => root.querySelector(sel);
  const money = (n) =>
    "$" + (Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- State ----------
  let state = load();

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

    $(".avatar", node).textContent = m.emoji;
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

    $(".gifts", node).replaceChildren(...m.gifts.map((g) => renderGift(g)));
    return node;
  }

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

    const title = document.createElement("span");
    title.className = "g-title";
    if (g.link && /^https?:\/\//i.test(g.link)) {
      const a = document.createElement("a");
      a.href = g.link;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = g.title;
      title.append(a);
    } else {
      title.textContent = g.title;
    }

    const price = document.createElement("span");
    price.className = "g-price";
    price.textContent = g.price ? money(g.price) : "";

    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-btn";
    del.dataset.action = "delete-gift";
    del.title = "Remove gift";
    del.textContent = "✖";

    li.append(status, title, price, del);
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
    state.members.push({
      id: uid(),
      name,
      emoji: $("#memberEmoji").value,
      budget: Math.max(0, Number($("#memberBudget").value) || 0),
      gifts: [],
    });
    e.target.reset();
    commit();
    toast(`${name} joined the nice list! 🎅`);
    $("#memberName").focus();
  });

  membersEl.addEventListener("submit", (e) => {
    if (!e.target.matches(".gift-form")) return;
    e.preventDefault();
    const form = e.target;
    const m = findMember(form.closest(".card").dataset.id);
    const title = form.elements.title.value.trim();
    if (!title) return;
    m.gifts.push({
      id: uid(),
      title,
      price: Math.max(0, Number(form.elements.price.value) || 0),
      link: form.elements.link.value.trim(),
      status: "idea",
    });
    commit();
    const newForm = $(`.card[data-id="${m.id}"] .gift-form`);
    newForm && newForm.elements.title.focus();
  });

  membersEl.addEventListener("click", (e) => {
    const card = e.target.closest(".card");
    if (!card) return;
    const m = findMember(card.dataset.id);
    const giftLi = e.target.closest(".gift");
    const g = giftLi && m.gifts.find((x) => x.id === giftLi.dataset.giftId);

    if (e.target.matches('[data-action="cycle"]') && g) {
      g.status = STATUSES[(STATUSES.indexOf(g.status) + 1) % STATUSES.length];
      commit();
      if (g.status === "wrapped") {
        celebrate(e.clientX, e.clientY);
        if (m.gifts.length && m.gifts.every((x) => x.status === "wrapped")) {
          toast(`All of ${m.name}'s gifts are wrapped! 🎉`);
        }
      }
    } else if (e.target.matches('[data-action="delete-gift"]') && g) {
      m.gifts = m.gifts.filter((x) => x !== g);
      commit();
    } else if (e.target.matches(".delete-member")) {
      if (confirm(`Remove ${m.name} and all ${m.gifts.length} of their gifts?`)) {
        state.members = state.members.filter((x) => x !== m);
        commit();
      }
    } else if (e.target.matches(".edit-budget")) {
      const v = prompt(`Budget for ${m.name} ($):`, m.budget || "");
      if (v !== null) {
        m.budget = Math.max(0, Number(v) || 0);
        commit();
      }
    } else if (e.target.matches(".avatar")) {
      const opts = [...$("#memberEmoji").options].map((o) => o.value);
      m.emoji = opts[(opts.indexOf(m.emoji) + 1) % opts.length];
      commit();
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
        members: data.members.map((m) => ({
          id: String(m.id || uid()),
          name: String(m.name || "Someone").slice(0, 40),
          emoji: String(m.emoji || "🎅"),
          budget: Math.max(0, Number(m.budget) || 0),
          gifts: (Array.isArray(m.gifts) ? m.gifts : []).map((g) => ({
            id: String(g.id || uid()),
            title: String(g.title || "Gift").slice(0, 80),
            price: Math.max(0, Number(g.price) || 0),
            link: String(g.link || ""),
            status: STATUSES.includes(g.status) ? g.status : "idea",
          })),
        })),
      };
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
