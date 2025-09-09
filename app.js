// app.js (full replacement) — uses W3.CSS centered modal

// --- Books available (add more as you generate data files) ---
const BOOKS = [
    { id: "philemon", name: "Philemon", chapters: 1 },
    { id: "john",     name: "John",     chapters: 21 } // John 1 coming later
  ];
  
  const el = {
    book: document.getElementById("bookSelect"),
    chap: document.getElementById("chapterSelect"),
    text: document.getElementById("text"),
  
    // Modal elements (from index.html W3.CSS block)
    modal: document.getElementById("strongsModal"),
    modalBody: document.getElementById("strongsBody"),
    modalCloseIcon: document.getElementById("closeModal"),
    modalCloseBtn: document.getElementById("closeModalBtn")
  };
  
  let strongsHEB = {};
  let strongsGRK = {};
  
  init();
  
  async function init() {
    // Populate book dropdown
    BOOKS.forEach(b => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = b.name;
      el.book.appendChild(opt);
    });
  
    el.book.addEventListener("change", populateChapters);
    el.chap.addEventListener("change", loadChapter);
  
    // Modal close wiring
    el.modalCloseIcon.addEventListener("click", closeModal);
    el.modalCloseBtn.addEventListener("click", closeModal);
    el.modal.addEventListener("click", (e) => {
      // clicking outside the square closes the modal
      if (e.target === el.modal) closeModal();
    });
  
    // Preload dictionaries (fail-safe to empty objects)
    try {
      const [heb, grk] = await Promise.all([
        fetch("data/strongs-hebrew.json").then(r => r.ok ? r.json() : {}).catch(() => ({})),
        fetch("data/strongs-greek.json").then(r => r.ok ? r.json() : {}).catch(() => ({}))
      ]);
      strongsHEB = heb || {};
      strongsGRK = grk || {};
    } catch {
      strongsHEB = {};
      strongsGRK = {};
    }
  
    // Default: Philemon 1
    el.book.value = "philemon";
    populateChapters();
    el.chap.value = "1";
    await loadChapter();
  }
  
  function populateChapters() {
    el.chap.innerHTML = "";
    const book = BOOKS.find(b => b.id === el.book.value);
    const count = book ? book.chapters : 1;
    for (let i = 1; i <= count; i++) {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = i;
      el.chap.appendChild(opt);
    }
  }
  
  async function loadChapter() {
    const bookId = el.book.value;
    const chap = el.chap.value;
    const url = `data/kjv/${bookId}/${chap}.json`;
  
    let data;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Missing or invalid chapter file: ${url}`);
      data = await res.json();
    } catch (err) {
      el.text.innerHTML = `<p class="w3-text-red">Could not load ${bookId} ${chap}. ${err.message}</p>`;
      return;
    }
  
    el.text.innerHTML = "";
    (data.verses || []).forEach(v => {
      const line = document.createElement("div");
      line.className = "verse";
      const vnum = document.createElement("span");
      vnum.className = "vnum";
      vnum.textContent = v.v;
      line.appendChild(vnum);
  
      (v.t || []).forEach(tok => {
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = (tok.w || "") + " ";
        if (tok.s && tok.s.length) {
          span.dataset.strong = tok.s.join(",");
          span.addEventListener("click", onWordClick);
        } else {
          span.classList.add("no-strongs");
        }
        line.appendChild(span);
      });
  
      el.text.appendChild(line);
    });
  }
  
  function onWordClick(e) {
    const ids = e.currentTarget.dataset.strong.split(",").map(s => s.trim()).filter(Boolean);
    renderEntry(ids);
  }
  
  function getEntry(id) {
    if (!id) return null;
    if (id.startsWith("H")) return strongsHEB[id];
    if (id.startsWith("G")) return strongsGRK[id];
    return null;
  }
  
  function renderEntry(ids) {
    const entries = ids
      .map(id => ({ id, data: getEntry(id) }))
      .filter(x => x.data);
  
    if (!entries.length) {
      el.modalBody.innerHTML = `<p class="w3-padding w3-pale-red w3-border">No dictionary entry found for: ${ids.join(", ")}</p>`;
      openModal();
      return;
    }
  
    el.modalBody.innerHTML = entries.map(x => {
      const d = x.data;
      const strongs = d.strongs_def || d.definition || ""; // prefer exact Strong’s
      const kjv = Array.isArray(d.kjv_usage) ? d.kjv_usage.join(", ") : (d.kjv_usage || "");
  
      return `
        <article class="entry">
          <div class="w3-margin-bottom">
            <span class="badge">${escapeHtml(x.id)}</span>
            ${d.translit ? `<span class="badge">${escapeHtml(d.translit)}</span>` : ""}
          </div>
  
          ${d.lemma ? `<h2 class="w3-margin-top w3-margin-bottom" style="font-size:18px;">${escapeHtml(d.lemma)}</h2>` : ""}
          ${d.pos ? `<div class="meta">${escapeHtml(d.pos)}</div>` : ""}
  
          ${d.gloss ? `<div class="gloss w3-margin-top">${escapeHtml(d.gloss)}</div>` : ""}
  
          ${strongs
            ? `<div class="w3-small w3-margin-top" style="white-space:pre-wrap;"><span class="w3-text-grey">Strong’s (verbatim):</span> ${escapeHtml(strongs)}</div>`
            : `<div class="w3-small w3-margin-top w3-pale-red w3-border" style="white-space:pre-wrap;">No Strong’s definition found for ${escapeHtml(x.id)}.</div>`}
  
          ${kjv ? `<div class="w3-small w3-margin-top"><span class="w3-text-grey">KJV usage (in Philemon):</span> ${escapeHtml(kjv)}</div>` : ""}
  
          <hr class="w3-margin-top w3-margin-bottom"/>
        </article>
      `;
    }).join("");
  
    openModal();
  }
  
  // Simple HTML escape so definitions render safely
  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
  
  
  function openModal() {
    el.modal.classList.add("open");          // centers via CSS
    el.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }
  
  function closeModal() {
    el.modal.classList.remove("open");
    el.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }
  
  