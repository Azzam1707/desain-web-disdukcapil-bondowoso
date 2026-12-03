/* HTML carries all public content; JavaScript enhances local interactions. */
document.documentElement.classList.add("js");
// Kata pencarian diseragamkan supaya huruf besar/kecil tidak membedakan hasil.
const normalise = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// Samakan istilah sehari-hari dengan nama layanan dan kondisi yang dipakai situs.
const searchAliases = [
  [/\b(?:kartu tanda penduduk(?: elektronik)?|e ktp|ktp el|ktp elektronik)\b/g, "ktp"],
  [/\bkartu keluarga\b/g, "kk"],
  [/\b(?:akta lahir|akte lahir|akte kelahiran)\b/g, "akta kelahiran"],
  [/\b(?:akta mati|akte mati|akte kematian|akta meninggal)\b/g, "akta kematian"],
  [/\b(?:ilang|kehilangan)\b/g, "hilang"],
  [/\b(?:patah|retak)\b/g, "rusak"],
  [/\b(?:pertama kali|perdana)\b/g, "baru"],
  [/\b(?:ganti|koreksi|perbaiki|perbaikan|perubahan|ubah)(?: elemen)? data\b/g, "ubah data"],
  [/\b(?:biodata|data) (?:salah|keliru)\b/g, "ubah data"],
  [/\b(?:adopsi|mengadopsi|angkat|mengangkat) anak\b/g, "pengangkatan anak"],
  [/\b(?:mengakui|ngakuin) anak\b/g, "pengakuan anak"],
  [/\b(?:mengesahkan|ngesahin) anak\b/g, "pengesahan anak"],
  [/\b(?:kapan buka|jam operasional|jam buka|jam layanan)\b/g, "jam pelayanan"],
  [/\b(?:cek|lacak|lihat|pantau) (?:status )?(?:pengajuan|permohonan)\b/g, "lacak pengajuan"],
  [/\b(?:tidak ada|belum ada|ga ada|gak ada|nggak ada) surat\b/g, "tanpa surat"],
  [/\b(?:warga negara asing|orang asing)\b/g, "wna"],
  [/\b(?:antar|beda|luar) (?:kota|kabupaten)\b/g, "dalam negeri"],
];
const searchFillers = new Set(
  "aku saya mau ingin pengin pengen gimana bagaimana gmn cara bikin membuat buat ngurus ngurusi ngurusin mengurus urus untuk dong ya nih tolong apa aja yang bisa punya lewat via pakai syarat persyaratan".split(" "),
);
const searchTokens = (value) => {
  const text = searchAliases.reduce((text, [pattern, term]) => text.replace(pattern, term), normalise(value));
  return text.split(" ").filter(Boolean);
};
const queryTokens = (query) => [...new Set(searchTokens(query).filter((word) => !searchFillers.has(word)))];
const hasSearchWord = (tokens, word) =>
  tokens.some((token) => token === word || (word.length >= 3 && token.startsWith(word)));
const params = new URLSearchParams(location.search);

// Panduan hero dibuka di desktop; pada HP warga dapat membukanya saat perlu.
const heroGuide = document.querySelector("[data-responsive-guide]");
if (heroGuide) {
  const desktopGuide = window.matchMedia("(min-width: 961px)");
  heroGuide.open = desktopGuide.matches;
  desktopGuide.addEventListener("change", (event) => (heroGuide.open = event.matches));
  // Sisakan tinggi panduan terbuka agar posisi konten beranda tetap stabil.
  observeGuideSize(heroGuide, desktopGuide);
}

// 1. Ikuti tata letak navbar yang dipilih CSS berdasarkan ruang dan ukuran teks.
const menu = document.querySelector(".nav"),
  toggle = document.querySelector(".tombol-menu");
const readingMenuButton = menu?.querySelector(".reading-toggle");
let compactMenu = false;
let readingMenuWasCompact;
const menuIsOpen = () => toggle?.getAttribute("aria-expanded") === "true";
function setMenu(open) {
  if (!open && compactMenu && menu.contains(document.activeElement)) toggle.focus();
  menu.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  menu.inert = compactMenu && !open;
}
function syncMenuLayout() {
  if (!menu || !toggle) return;
  const header = menu.parentElement;
  const nextCompact = window.getComputedStyle(toggle).display !== "none";
  const twoRows = window.getComputedStyle(menu).getPropertyValue("--navigasi-dua-baris").trim() === "1";
  const readingHadFocus = document.activeElement === readingMenuButton;
  const toggleHadFocus = document.activeElement === toggle;

  header.classList.toggle("nav-dua-baris", twoRows);
  if (readingMenuButton) {
    if (twoRows && menu.contains(readingMenuButton)) menu.before(readingMenuButton);
    else if (!twoRows && !menu.contains(readingMenuButton)) menu.append(readingMenuButton);
  }
  if (compactMenu !== nextCompact) {
    compactMenu = nextCompact;
    setMenu(false);
  }
  if (readingHadFocus) {
    (compactMenu && !menuIsOpen() ? toggle : readingMenuButton).focus();
  } else if (!compactMenu && toggleHadFocus) {
    const activeLink = menu.querySelector('[aria-current="page"]') || menu.querySelector("a");
    activeLink?.focus();
  }
}
if (menu && toggle) {
  window.addEventListener("resize", syncMenuLayout);
  toggle.addEventListener("click", () => setMenu(!menuIsOpen()));
  menu.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => {
      if (menuIsOpen()) setMenu(false);
    }),
  );
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuIsOpen()) {
      setMenu(false);
      toggle.focus();
    }
  });
  for (const type of ["click", "focusin"]) {
    document.addEventListener(type, (event) => {
      if (menuIsOpen() && !event.target.closest(".header-inner")) setMenu(false);
    });
  }
}

// 2. Dialog bawaan browser menjaga fokus keyboard tetap di dalam panel yang terbuka.
for (const trigger of document.querySelectorAll("[data-open-dialog]")) {
  const dialog = document.getElementById(trigger.dataset.openDialog);
  if (!dialog?.showModal) continue;
  trigger.hidden = false;
  trigger.addEventListener("click", (event) => {
    event.preventDefault();
    if (trigger === readingMenuButton) readingMenuWasCompact = compactMenu;
    if (menuIsOpen() && menu.contains(trigger)) {
      toggle.focus();
      setMenu(false);
    }
    dialog.showModal();
  });
}
document
  .querySelectorAll("[data-close-dialog]")
  .forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
document.querySelectorAll("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        dialog.close();
    }
  }),
);

// 3. Preferensi baca disimpan di perangkat, dengan fallback jika penyimpanan ditolak.
const reading = document.querySelector("#pengaturan-baca");
let preferences = { size: "standard", contrast: false, motion: false };
try {
  const saved = JSON.parse(localStorage.getItem("bondowoso:reading:v1") || "null");
  if (saved && typeof saved === "object")
    preferences = {
      size: ["standard", "large", "larger"].includes(saved.size) ? saved.size : "standard",
      contrast: saved.contrast === true,
      motion: saved.motion === true,
    };
} catch {
  reading.querySelector("[data-preference-warning]").hidden = false;
}
function applyReading(save = false) {
  document.documentElement.dataset.textSize = preferences.size;
  document.documentElement.dataset.contrast = preferences.contrast ? "high" : "standard";
  document.documentElement.dataset.reduceMotion = String(preferences.motion);
  syncMenuLayout();
  reading
    .querySelectorAll("[name=text-size]")
    .forEach((input) => (input.checked = input.value === preferences.size));
  reading.querySelector("#high-contrast").checked = preferences.contrast;
  reading.querySelector("#reduce-motion").checked = preferences.motion;
  if (save)
    try {
      localStorage.setItem("bondowoso:reading:v1", JSON.stringify(preferences));
    } catch {
      reading.querySelector("[data-preference-warning]").hidden = false;
    }
}
applyReading();
reading.addEventListener("close", () => {
  if (readingMenuWasCompact !== undefined && readingMenuWasCompact !== compactMenu) {
    (compactMenu ? toggle : readingMenuButton)?.focus();
  }
  readingMenuWasCompact = undefined;
});
reading.addEventListener("change", () => {
  preferences = {
    size: reading.querySelector("[name=text-size]:checked").value,
    contrast: reading.querySelector("#high-contrast").checked,
    motion: reading.querySelector("#reduce-motion").checked,
  };
  applyReading(true);
});
reading.querySelector("[data-reset-reading]").addEventListener("click", () => {
  preferences = { size: "standard", contrast: false, motion: false };
  applyReading(true);
});

// 4. Filter katalog hanya mengatur kartu layanan, terpisah dari pencarian seluruh situs.
const catalog = document.querySelector("[data-catalog]");
if (catalog) {
  const input = document.querySelector("#service-query"),
    category = document.querySelector("#service-category");
  const cards = [...catalog.querySelectorAll("[data-search]")],
    expand = document.querySelector("[data-expand-services]");
  let expanded = false;
  const globalSearch = input.form?.hasAttribute("data-site-search-form");
  if (!globalSearch) input.value = (params.get("q") || "").slice(0, 100);
  if ([...category.options].some((o) => o.value === params.get("kategori")))
    category.value = params.get("kategori");
  function search(updateURL = true) {
    const words = queryTokens(globalSearch ? "" : input.value),
      filtering = words.length > 0 || category.value !== "";
    let matches = 0,
      visible = 0;
    for (const card of cards) {
      const terms = searchTokens(card.dataset.search),
        match =
          words.every((word) => hasSearchWord(terms, word)) &&
          (!category.value || card.dataset.category === category.value);
      const show = match && (filtering || expanded || card.dataset.extra !== "true");
      card.hidden = !show;
      if (match) matches++;
      if (show) visible++;
    }
    document.querySelector("#result-count").textContent = filtering
      ? matches + " layanan ditemukan"
      : visible + " dari " + cards.length + " layanan ditampilkan";
    document.querySelector("#empty-results").hidden = matches !== 0;
    if (expand) {
      const extraCount = cards.filter((card) => card.dataset.extra === "true").length;
      expand.hidden = filtering || extraCount === 0;
      expand.setAttribute("aria-expanded", String(expanded));
      expand.querySelector("span").textContent = expanded
        ? "Sembunyikan layanan lainnya"
        : "Tampilkan " + extraCount + " layanan lainnya";
    }
    document.querySelectorAll("[data-reset-search]").forEach((b) => (b.hidden = !filtering));
    if (updateURL && location.protocol !== "file:") {
      const query = new URLSearchParams(location.search);
      if (!globalSearch) {
        query.delete("q");
        if (input.value.trim()) query.set("q", input.value.trim());
      }
      query.delete("kategori");
      if (category.value) query.set("kategori", category.value);
      history.replaceState(
        null,
        "",
        location.pathname + (query.size ? "?" + query : "") + location.hash,
      );
    }
  }
  if (!globalSearch) {
    document.querySelector("#catalog-search").addEventListener("submit", (event) => {
      event.preventDefault();
      search();
      document.querySelector("#layanan")?.scrollIntoView({ block: "start" });
    });
    input.addEventListener("input", () => search());
  }
  category.addEventListener("change", () => search());
  expand?.addEventListener("click", () => {
    expanded = !expanded;
    search(false);
  });
  document.querySelectorAll("[data-reset-search]").forEach((button) =>
    button.addEventListener("click", () => {
      if (!globalSearch) input.value = "";
      category.value = "";
      expanded = true;
      search();
      if (!globalSearch) input.focus();
    }),
  );
  search(false);
}

// 5. Pencarian umum memakai isi halaman publik yang disiapkan saat build.
const siteForm = document.querySelector("[data-site-search-form]");
if (siteForm) {
  const input = siteForm.querySelector("input"),
    results = document.querySelector("[data-site-results]");
  const type = results.querySelector("#search-type"),
    entries = [...results.querySelectorAll("[data-site-entry]")];
  const list = results.querySelector(".site-results-list"),
    count = results.querySelector("[data-site-count]");
  input.value = (params.get("q") || "").slice(0, 100);
  if ([...type.options].some((option) => option.value === params.get("jenis")))
    type.value = params.get("jenis");
  const index = entries.map((element, order) => {
    const title = searchTokens(element.dataset.title);
    const aliases = searchTokens(element.dataset.aliases || "");
    return {
      element,
      order,
      title,
      aliases,
      intent: searchTokens(element.dataset.siteIntent || ""),
      terms: [...new Set([...title, ...aliases, ...searchTokens(element.dataset.siteSearch)])],
    };
  });
  function searchSite(updateURL = true) {
    const query = input.value.trim(),
      words = queryTokens(query);
    results.hidden = !query;
    const matches = [];
    for (const entry of index) {
      const match =
        words.length > 0 &&
        words.every((word) => hasSearchWord(entry.terms, word)) &&
        entry.intent.every((word) => words.includes(word)) &&
        (!type.value || entry.element.dataset.kind === type.value);
      entry.element.hidden = !match;
      if (match) matches.push(entry);
    }
    const rankingWords = words[0] === "berita" && words.length > 1 ? words.slice(1) : words;
    const score = (entry) =>
      rankingWords.reduce(
        (sum, word) =>
          sum +
          (hasSearchWord(entry.title, word) ? 4 : 0) +
          (entry.aliases.includes(word) ? 3 : 0),
        0,
      );
    matches.sort((a, b) =>
      b.intent.length - a.intent.length || score(b) - score(a) || a.order - b.order,
    );
    matches.forEach((entry) => list.append(entry.element));
    count.textContent = matches.length + " informasi ditemukan untuk “" + query + "”";
    results.querySelector("[data-site-empty]").hidden = matches.length !== 0;
    results.querySelector("[data-clear-site-filter]").hidden = !type.value;
    if (updateURL && location.protocol !== "file:") {
      const url = new URL(location.href);
      url.searchParams.delete("q");
      url.searchParams.delete("jenis");
      if (query) url.searchParams.set("q", query);
      if (type.value) url.searchParams.set("jenis", type.value);
      history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  }
  siteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    searchSite();
    if (!results.hidden) {
      const heading = results.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus();
      heading.scrollIntoView({ block: "start" });
    }
  });
  input.addEventListener("input", () => searchSite());
  type.addEventListener("change", () => searchSite());
  results.querySelector("[data-clear-site-search]").addEventListener("click", () => {
    input.value = "";
    type.value = "";
    searchSite();
    input.focus();
  });
  results.querySelector("[data-clear-site-filter]").addEventListener("click", () => {
    type.value = "";
    searchSite();
  });
  searchSite(false);
}

// 6. Setiap kondisi memiliki checklist sendiri agar tanda berkas tidak tertukar.
const conditions = [...document.querySelectorAll("[data-condition]")];
let selected = conditions[0];
function updateSummary() {
  if (!selected) return;
  const label = document.querySelector("[data-condition-link][aria-current=true]")?.textContent;
  const condition = document.querySelector("[data-summary-condition]"),
    progress = document.querySelector("[data-summary-progress]");
  if (condition) condition.textContent = label ? "Kondisi: " + label : "";
  if (progress) progress.textContent = selected.querySelector("[data-progress]")?.textContent || "";
}
function selectCondition() {
  selected = conditions.find((section) => section.id === location.hash.slice(1)) || conditions[0];
  for (const section of conditions) {
    section.hidden = section !== selected;
    section.classList.toggle("print-selected", section === selected);
  }
  document.querySelectorAll("[data-condition-link]").forEach((link) => {
    if (link.hash.slice(1) === selected?.id) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
  updateSummary();
}
if (conditions.length) {
  for (const section of conditions) {
    const boxes = [...section.querySelectorAll("input[type=checkbox]")];
    const key =
      "bondowoso:checklist:v2:" +
      section.dataset.service +
      ":" +
      section.dataset.condition +
      ":" +
      section.dataset.revision;
    let stored = {},
      persistent = true;
    function warning() {
      persistent = false;
      section.querySelector("[data-storage-warning]").hidden = false;
    }
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) stored = parsed;
    } catch {
      warning();
    }
    for (const box of boxes) box.checked = stored[box.value] === true;
    function progress() {
      const count = boxes.filter((b) => b.checked).length;
      section.querySelector("[data-progress]").textContent =
        count +
        " dari " +
        boxes.length +
        " berkas ditandai siap · " +
        (boxes.length - count) +
        " belum ditandai";
      if (selected === section) updateSummary();
    }
    function save() {
      progress();
      if (persistent)
        try {
          localStorage.setItem(
            key,
            JSON.stringify(Object.fromEntries(boxes.map((b) => [b.value, b.checked]))),
          );
        } catch {
          warning();
        }
    }
    for (const box of boxes) {
      box.disabled = false;
      box.addEventListener("change", save);
    }
    const reset = section.querySelector("[data-reset-checklist]");
    reset.hidden = false;
    reset.addEventListener("click", () => {
      const dialog = document.querySelector("#hapus-tanda-persiapan"),
        confirm = dialog.querySelector("[data-confirm-reset]");
      confirm.onclick = () => {
        boxes.forEach((b) => (b.checked = false));
        save();
        dialog.close();
      };
      dialog.showModal();
    });
    progress();
  }
  selectCondition();
  window.addEventListener("hashchange", selectCondition);
}
// 7. Konteks kebutuhan hanya ditampilkan jika id-nya dikenali oleh halaman.
const context = document.querySelector("[data-need-context]"),
  needLinks = [...document.querySelectorAll("[data-need-id]")];
if (context && params.get("kebutuhan")) {
  const known = needLinks.find((a) => a.dataset.needId === params.get("kebutuhan"));
  if (known) {
    context.hidden = false;
    context.textContent = "Kebutuhan Anda: " + known.dataset.needTitle;
  }
}
// 8. Cetak memakai kondisi aktif; CSS cetak menyembunyikan navigasi dan kondisi lain.
const printButton = document.querySelector("[data-print]");
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener("click", () => {
    selectCondition();
    window.print();
  });
}
// 9. Filter daftar dipakai ulang pada halaman berita dan pertanyaan umum.
const filter = document.querySelector("[data-list-filter]");
if (filter) {
  const items = [...document.querySelectorAll("[data-list-item]")];
  filter.addEventListener("input", () => {
    let visible = 0;
    const query = normalise(filter.value);
    for (const item of items) {
      item.hidden = !normalise(item.textContent).includes(query);
      if (!item.hidden) visible++;
    }
    document.querySelector("[data-list-count]").textContent = visible + " hasil";
    document.querySelector("[data-list-empty]").hidden = visible !== 0;
  });
}

// 10. Pelacakan contoh memakai satu nomor register tanpa mengirim atau menyimpan input.
const trackingForm = document.querySelector("[data-tracking-form]");
if (trackingForm) {
  const register = trackingForm.querySelector("#tracking-register");
  const answer = trackingForm.querySelector("#tracking-answer");
  const challenge = trackingForm.querySelector("#tracking-challenge");
  const empty = document.querySelector("[data-tracking-empty]");
  const history = document.querySelector("[data-tracking-history]");
  const emptyHeading = empty.querySelector("h2");
  const emptyMessage = empty.querySelector("[data-tracking-message]");
  const initialHeading = emptyHeading.textContent;
  const initialMessage = emptyMessage.textContent;
  const demoRegister = register.dataset.demoRegister;
  let total = 0;

  function showFieldError(field, message) {
    const error = document.getElementById(field.id + "-error");
    error.textContent = message;
    error.hidden = !message;
    if (message) {
      field.setAttribute("aria-invalid", "true");
      field.focus();
    } else {
      field.removeAttribute("aria-invalid");
    }
  }

  function showTrackingResult(state) {
    history.hidden = state !== "found";
    empty.hidden = state === "found";
    if (state === "found") {
      history.querySelector("h2").focus();
      return;
    }
    const missing = state === "missing";
    emptyHeading.textContent = missing ? "Nomor contoh tidak ditemukan" : initialHeading;
    emptyMessage.textContent = missing
      ? "Gunakan tombol Isi nomor contoh untuk mencoba lagi. Cek pengajuan asli melalui kontak Dukcapil."
      : initialMessage;
    if (missing) emptyHeading.focus();
  }

  function newChallenge() {
    const first = 2 + Math.floor(Math.random() * 11);
    let second = 1 + Math.floor(Math.random() * 9);
    if (first + second === total) second = (second % 9) + 1;
    total = first + second;
    challenge.textContent = first + " + " + second + " = ?";
    answer.value = "";
    showFieldError(answer, "");
  }

  trackingForm.querySelector("[data-tracking-example]").addEventListener("click", () => {
    register.value = demoRegister;
    showFieldError(register, "");
    showTrackingResult("idle");
    answer.focus();
  });
  trackingForm.querySelector("[data-tracking-refresh]").addEventListener("click", newChallenge);
  register.addEventListener("input", () => {
    showFieldError(register, "");
    if (!history.hidden || emptyHeading.textContent !== initialHeading) showTrackingResult("idle");
  });
  answer.addEventListener("input", () => showFieldError(answer, ""));

  trackingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const code = register.value.trim().toUpperCase();
    const response = answer.value.trim();
    if (!code) {
      showFieldError(register, "Masukkan nomor register contoh.");
      return;
    }
    if (!/^[A-Z0-9][A-Z0-9.-]{0,31}$/.test(code)) {
      showFieldError(register, "Gunakan huruf, angka, titik, atau tanda hubung.");
      return;
    }
    if (!/^\d{1,2}$/.test(response) || Number(response) !== total) {
      showFieldError(answer, response ? "Hasil hitungan belum tepat. Coba lagi." : "Masukkan hasil hitungan.");
      return;
    }
    showFieldError(register, "");
    newChallenge();
    showTrackingResult(code === demoRegister ? "found" : "missing");
  });

  newChallenge();
  trackingForm.querySelector("[data-tracking-fields]").disabled = false;
}

function observeGuideSize(guide, desktopGuide) {
  const panel = guide.closest(".hero-aside");
  const layout = panel.closest(".hero-layout");

  function reserveGuideSpace() {
    if (!desktopGuide.matches) return;
    const wasOpen = guide.open;
    // Ukur versi terbuka, lalu pulihkan keadaan sebelum browser menggambar.
    if (!wasOpen) guide.open = true;
    const expandedHeight = panel.getBoundingClientRect().height;
    if (!wasOpen) guide.open = false;
    layout.style.setProperty("--tinggi-panduan-terbuka", expandedHeight + "px");
  }

  reserveGuideSpace();
  const observer = new ResizeObserver(reserveGuideSpace);
  observer.observe(panel);
  const textSize = new MutationObserver(reserveGuideSpace);
  textSize.observe(document.documentElement, { attributeFilter: ["data-text-size"] });
  document.fonts.ready.then(reserveGuideSpace);
}
