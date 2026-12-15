// ข้อมูลและฟังก์ชันที่ใช้ร่วมกันระหว่างหน้าโฮสต์และผู้เล่น
window.BINGO = (() => {
  const CH = ["หมอ","พยาบาล","นักดับเพลิง","ตำรวจ","เชฟ","นักบินอวกาศ","กัปตันนักบิน","ชาวนา","คุณครู","นักวิทยาศาสตร์","ช่างก่อสร้าง","จิตรกร","มือกีตาร์","นักบัลเล่ต์","นักฟุตบอล",
  "นักมวย","นักว่ายน้ำ","บุรุษไปรษณีย์","ช่างภาพ","นักมายากล","ตัวตลก","โจรสลัด","อัศวิน","ราชา","ราชินี","นินจา","ซามูไร","คาวบอย","ไวกิ้ง","พ่อมด",
  "แม่มด","ซูเปอร์ฮีโร่","นักสืบ","คุณยาย","คุณตา","ทารก","นักเรียนหญิง","นักเรียนชาย","เกมเมอร์","ดีเจ","นักร้อง","มือกลอง","บาริสต้า","ช่างตัดผม","ช่างยนต์",
  "คนสวน","ชาวประมง","นักปีนเขา","นักโต้คลื่น","นักสเก็ตบอร์ด","นักปั่นจักรยาน","นักวิ่ง","ครูโยคะ","นักเพาะกาย","นักเทนนิส","นักบาสเกตบอล","นางรำไทย","คนขับตุ๊กตุ๊ก","แม่ค้าส้มตำ","นักธุรกิจ",
  "พนักงานออฟฟิศ","โปรแกรมเมอร์","บรรณารักษ์","ทันตแพทย์","สัตวแพทย์","ผู้ดูแลสวนสัตว์","ไลฟ์การ์ด","เจ้าสาว","เจ้าบ่าว","ซานต้า","นักดำน้ำ","นักสำรวจ","เชียร์ลีดเดอร์","นักท่องเที่ยว","ไรเดอร์ส่งอาหาร"];
  const L = "BINGO";
  const letter = n => L[Math.floor((n - 1) / 15)];
  const pad = n => String(n).padStart(2, "0");
  const fallback = n => {
    const h = (n * 47) % 360;
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="38" r="20" fill="hsl(${h},70%,60%)"/><path d="M14 96c4-26 20-36 36-36s32 10 36 36z" fill="hsl(${h},60%,45%)"/><text x="50" y="45" font-size="18" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="700">${n}</text></svg>`);
  };
  const DEFAULT_CH = CH.slice();
  const CUSTOM = {};           // slot -> uploaded image url (from the admin page)
  const defaultSrc = n => "img/c" + pad(n) + ".webp";
  const srcOf = n => CUSTOM[n] || defaultSrc(n);
  const img = n => {
    const i = new Image(); i.alt = CH[n - 1]; i.src = srcOf(n);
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
      if (!Number.isInteger(n) || n < col * 15 + 1 || n > col * 15 + 15 || seen.has(n)) return false;
      seen.add(n);
    }
    return true;
  };
  const newCard = () => {
    const cols = [0,1,2,3,4].map(c => {
      const a = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1);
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
  const ball = (el, n) => { el.innerHTML = ""; if (!n) el.innerHTML = '<div class="q">?</div>'; else el.append(img(n)); };
  // เซิร์ฟเวอร์ STUN สาธารณะช่วยให้ต่อกันได้ข้ามเครือข่าย
  const PEER_OPTS = { debug: 1, config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:global.stun.twilio.com:3478" }] } };
  // load names/images set on the admin page; the game starts with the defaults if this fails or is slow
  const ready = Promise.race([
    fetch("/api/config", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(cfg => {
      for (const it of (cfg && Array.isArray(cfg.items)) ? cfg.items : []) {
        const n = Number(it.n);
        if (!Number.isInteger(n) || n < 1 || n > 75) continue;
        if (typeof it.name === "string" && it.name.trim()) CH[n - 1] = it.name.trim().slice(0, 40);
        if (typeof it.url === "string" && /^https:\/\//.test(it.url)) CUSTOM[n] = it.url;
      }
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
  return { THEMES, applyTheme, currentTheme, themeOk, CH, DEFAULT_CH, CUSTOM, defaultSrc, srcOf, ready, L, letter, img, lineOf, validCard, newCard, store, rid, toast, overlay, ball, PEER_OPTS };
})();
