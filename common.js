// ข้อมูลและฟังก์ชันที่ใช้ร่วมกันระหว่างหน้าโฮสต์และผู้เล่น
window.BINGO = (() => {
  const CH = ["หมอ","พยาบาล","นักดับเพลิง","ตำรวจ","เชฟ","นักบินอวกาศ","กัปตันนักบิน","ชาวนา","คุณครู","นักวิทยาศาสตร์","ช่างก่อสร้าง","จิตรกร","มือกีตาร์","นักบัลเล่ต์","นักฟุตบอล",
  "นักมวย","นักว่ายน้ำ","บุรุษไปรษณีย์","ช่างภาพ","นักมายากล","ตัวตลก","โจรสลัด","อัศวิน","ราชา","ราชินี","นินจา","ซามูไร","คาวบอย","ไวกิ้ง","พ่อมด",
  "แม่มด","ซูเปอร์ฮีโร่","นักสืบ","คุณยาย","คุณตา","ทารก","นักเรียนหญิง","นักเรียนชาย","เกมเมอร์","ดีเจ","นักร้อง","มือกลอง","บาริสต้า","ช่างตัดผม","ช่างยนต์",
  "คนสวน","ชาวประมง","นักปีนเขา","นักโต้คลื่น","นักสเก็ตบอร์ด","นักปั่นจักรยาน","นักวิ่ง","ครูโยคะ","นักเพาะกาย","นักเทนนิส","นักบาสเกตบอล","นางรำไทย","คนขับตุ๊กตุ๊ก","แม่ค้าส้มตำ","นักธุรกิจ",
  "พนักงานออฟฟิศ","โปรแกรมเมอร์","บรรณารักษ์","ทันตแพทย์","สัตวแพทย์","ผู้ดูแลสวนสัตว์","ไลฟ์การ์ด","เจ้าสาว","เจ้าบ่าว","ซานต้า","นักดำน้ำ","นักสำรวจ","เชียร์ลีดเดอร์","นักท่องเที่ยว","ไรเดอร์ส่งอาหาร"];
  const L = "BINGO";
  const MIN = 25, MAX = 100;
  const pad = n => String(n).padStart(2, "0");
  const fallback = n => {
    const h = (n * 47) % 360;
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="38" r="20" fill="hsl(${h},70%,60%)"/><path d="M14 96c4-26 20-36 36-36s32 10 36 36z" fill="hsl(${h},60%,45%)"/><text x="50" y="45" font-size="18" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">${n}</text></svg>`);
  };
  const DEFAULT_CH = CH.slice();
  const defaultSrc = d => "img/c" + pad(d) + ".webp";
  // the character list: position n (1-based) -> { d: default picture 1..75 (optional), name, url (uploaded, optional) }
  let CHARS = DEFAULT_CH.map((_, i) => ({ d: i + 1 }));
  const SRC = [];
  const COLS = [];             // per column: { start, size }
  const cleanChars = list => {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (const c of list.slice(0, MAX)) {
      if (!c || typeof c !== "object") continue;
      const d = Number(c.d), o = {};
      if (Number.isInteger(d) && d >= 1 && d <= 75) o.d = d;
      if (typeof c.name === "string" && c.name.trim()) o.name = c.name.trim().slice(0, 40);
      if (typeof c.url === "string" && /^https:\/\//.test(c.url)) o.url = c.url;
      if (typeof c.src === "string" && /^https:\/\//.test(c.src)) o.src = c.src;     // full photo, for re-cropping on the admin page
      if (c.crop && typeof c.crop === "object") { const k = ["x", "y", "z"].map(q => Number(c.crop[q])); if (k.every(Number.isFinite)) o.crop = { x: k[0], y: k[1], z: k[2] }; }
      out.push(o);
    }
    return out.length >= MIN ? out : null;
  };
  const setChars = list => {
    const ok = cleanChars(list); if (!ok) return false;
    CHARS = ok; CH.length = 0; SRC.length = 0;
    CHARS.forEach((c, i) => { CH.push(c.name || (c.d ? DEFAULT_CH[c.d - 1] : "ตัวที่ " + (i + 1))); SRC.push(c.url || (c.d ? defaultSrc(c.d) : "")); });
    const N = CHARS.length, base = Math.floor(N / 5), extra = N % 5;
    COLS.length = 0; let st = 1;
    for (let c = 0; c < 5; c++) { const size = base + (c < extra ? 1 : 0); COLS.push({ start: st, size }); st += size; }
    return true;
  };
  setChars(CHARS);
  const count = () => CHARS.length;
  const getChars = () => CHARS.map(c => ({ ...c }));
  // signature of which pictures are in which position (names don't matter); a change means a new round
  const sig = () => CHARS.map(c => c.url || c.d || "-").join("|");
  const colOf = n => COLS.findIndex(c => n >= c.start && n < c.start + c.size);
  const letter = n => L[Math.max(0, colOf(n))];
  const srcOf = n => SRC[n - 1] || fallback(n);
  const img = n => {
    const i = new Image(); i.alt = CH[n - 1] || ""; i.src = srcOf(n);
    if (CHARS[n - 1] && CHARS[n - 1].url) i.className = "photo";   // uploaded photo: crop to fill instead of fitting a cut-out
    i.onerror = () => { i.onerror = null; i.src = fallback(n); };
    return i;
  };
  const LINES = (() => {
    const a = [];
    for (let r = 0; r < 5; r++) a.push([0,1,2,3,4].map(c => r * 5 + c));
    for (let c = 0; c < 5; c++) a.push([0,1,2,3,4].map(r => r * 5 + c));
    a.push([0,6,12,18,24], [4,8,12,16,20]);
    return a;
  })();
  const lineOf = marks => { const m = new Set(marks); m.add(12); return LINES.find(l => l.every(i => m.has(i))) || null; };
  const validCard = card => {
    if (!Array.isArray(card) || card.length !== 25 || card[12] !== 0) return false;
    const seen = new Set();
    for (let i = 0; i < 25; i++) {
      if (i === 12) continue;
      const n = card[i], col = i % 5;
      if (!Number.isInteger(n) || n < COLS[col].start || n >= COLS[col].start + COLS[col].size || seen.has(n)) return false;
      seen.add(n);
    }
    return true;
  };
  const newCard = () => {
    const cols = [0,1,2,3,4].map(c => {
      const a = Array.from({ length: COLS[c].size }, (_, i) => COLS[c].start + i);
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a.slice(0, 5);
    });
    const card = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) card.push(r === 2 && c === 2 ? 0 : cols[c][r]);
    return card;
  };
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const rid = (n = 8) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
  let tt;
  const toast = t => { const e = document.getElementById("toast"); e.textContent = t; e.classList.remove("hide"); clearTimeout(tt); tt = setTimeout(() => e.classList.add("hide"), 2400); };
  const overlay = (title, text) => { document.getElementById("overTitle").textContent = title; document.getElementById("overText").textContent = text; document.getElementById("over").classList.remove("hide"); };
  // show picture n in a circle; does nothing if that picture is already there (no reload, no flicker)
  const ball = (el, n) => {
    const k = n ? srcOf(n) : "?";
    if (el.dataset.k === k && el.firstElementChild) return;
    el.dataset.k = k; el.innerHTML = "";
    if (!n) el.innerHTML = '<div class="q">?</div>'; else el.append(img(n));
  };
  // เซิร์ฟเวอร์ STUN สาธารณะช่วยให้ต่อกันได้ข้ามเครือข่าย
  const PEER_OPTS = { debug: 1, config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:global.stun.twilio.com:3478" }] } };
  // load names/images set on the admin page; the game starts with the defaults if this fails or is slow
  const fromLegacy = items => {   // older config: overrides by slot number on the 75 defaults
    const list = DEFAULT_CH.map((_, i) => ({ d: i + 1 }));
    for (const it of Array.isArray(items) ? items : []) {
      const n = Number(it && it.n); if (!Number.isInteger(n) || n < 1 || n > 75) continue;
      if (typeof it.name === "string" && it.name.trim()) list[n - 1].name = it.name;
      if (typeof it.url === "string") list[n - 1].url = it.url;
    }
    return list;
  };
  const ready = Promise.race([
    fetch("/api/config", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(cfg => {
      if (!cfg) return;
      setChars(Array.isArray(cfg.chars) ? cfg.chars : fromLegacy(cfg.items));
      if (window.BINGO) window.BINGO.setFrame(cfg.frame);
    }).catch(() => {}),
    new Promise(r => setTimeout(r, 4000))
  ]);
  const THEMES = [
    { id: "minimal", name: "มินิมอล", c: ["#eceef2", "#1d3f8f"] },
    { id: "festive", name: "เทศกาล", c: ["#d7263d", "#ffc42e"] },
    { id: "mint", name: "มิ้นต์", c: ["#e4f3ef", "#0f766e"] },
    { id: "night", name: "กลางคืน", c: ["#0d1424", "#4cc3f5"] }
  ];
  const themeOk = t => THEMES.some(x => x.id === t);
  // host and player remember their theme under separate keys, so testing both in one browser can't overwrite the host's choice
  const THEME_KEY = /play/.test(location.pathname) ? "bbh-theme-play" : "bbh-theme";
  const applyTheme = t => {
    if (!themeOk(t)) t = "minimal";
    if (t === "minimal") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, JSON.stringify(t)); } catch (e) {}
    return t;
  };
  const currentTheme = () => { try { const t = JSON.parse(localStorage.getItem(THEME_KEY)); return themeOk(t) ? t : "minimal"; } catch (e) { return "minimal"; } };
  applyTheme(currentTheme());
  // frame of the big picture: "circle" (default) or "square", set on the admin page
  let FRAME = "circle";
  const setFrame = f => { FRAME = f === "square" ? "square" : "circle"; document.documentElement.setAttribute("data-frame", FRAME); return FRAME; };
  const frame = () => FRAME;
  setFrame(FRAME);
  return { setFrame, frame, THEMES, applyTheme, currentTheme, themeOk, CH, DEFAULT_CH, defaultSrc, srcOf, fallback, MIN, MAX, COLS, count, getChars, setChars, cleanChars, fromLegacy, sig, colOf, ready, L, letter, img, lineOf, validCard, newCard, store, rid, toast, overlay, ball, PEER_OPTS };
})();
