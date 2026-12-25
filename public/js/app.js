// Emel Öğretmen - 3 Aşamalı Düzen: Ana Ekran -> Sınıf İçi Dersler -> Ders İçi Etkinlik Başlıkları

(function () {
  const SAVED_KEY = "emel_saved_ids_v1";
  const DL_KEY = "emel_dl_counts_v1";
  const LIKED_KEY = "emel_site_liked_v1";
  const VISITED_KEY = "emel_site_visited_v1";
  const LOCAL_STATS_KEY = "emel_site_stats_local_v1";

  const ALL_CATEGORIES = [
    "1",
    "2",
    "3",
    "4",
    "belirli-gunler",
    "gorsel-sanatlar",
    "haftalik-fasikul",
    "surec-degerlendirme",
    "etkinlikler",
    "denemeler"
  ];

  const SUBJECT_ICONS = {
    "İlk Okuma Yazma": "📖",
    "Türkçe": "📝",
    "Matematik": "🔢",
    "Hayat Bilgisi": "🌱",
    "Fen Bilimleri": "🔬",
    "Sosyal Bilgiler": "🌍",
    "İngilizce": "🇬🇧",
    "Görsel Sanatlar": "🎨",
    "Millî Bayramlar": "🇹🇷",
    "Atatürk Haftası": "⭐",
    "Okul ve Doğa Haftaları": "🌿",
    "Boyama ve Pano": "🖍️",
    "Boyama Sayfaları": "🎨",
    "Çizim ve Desen Çalışmaları": "✏️",
    "Kes-Yapıştır & Origami": "✂️",
    "Sınıf Panosu & Etkinlikleri": "🖼️",
    "1. Sınıf": "1️⃣",
    "2. Sınıf": "2️⃣",
    "3. Sınıf": "3️⃣",
    "4. Sınıf": "4️⃣",
    "Sınıf Materyalleri": "📌",
    "Sınıf Süsleri": "🎀"
  };

  const state = {
    view: "home",          // "home" | "class-subjects" | "subject-detail" | "search" | "saved"
    category: null,        // "1" | "2" | "3" | "4" | "belirli-gunler"
    subject: null,         // e.g. "Türkçe", "Matematik"
    sort: "newest",
    query: "",
    panelUnlocked: false,
    teacherPin: "",
    usingDefaultPin: false,
    activePreviewId: null,
    activeObjectUrl: null
  };

  const el = {
    brandReset: document.getElementById("brandReset"),
    btnSavedToggle: document.getElementById("btnSavedToggle"),
    savedCount: document.getElementById("savedCount"),
    btnOpenPanel: document.getElementById("btnOpenPanel"),

    // Üç nokta menü
    dotsMenuWrap: document.getElementById("dotsMenuWrap"),
    btnDotsMenu: document.getElementById("btnDotsMenu"),
    dotsDropdown: document.getElementById("dotsDropdown"),

    // Ana ekran
    homeView: document.getElementById("homeView"),
    homeSearchInput: document.getElementById("homeSearchInput"),
    homeSearchBtn: document.getElementById("homeSearchBtn"),
    homeSearchClear: document.getElementById("homeSearchClear"),
    latestTickerTrack: document.getElementById("latestTickerTrack"),
    statTotalFiles: document.getElementById("statTotalFiles"),
    statTotalDownloads: document.getElementById("statTotalDownloads"),
    aboutText: document.getElementById("aboutText"),

    // Sınıf / Ders görünümü
    classView: document.getElementById("classView"),
    btnBackHome: document.getElementById("btnBackHome"),
    btnBackToClass: document.getElementById("btnBackToClass"),
    breadcrumbText: document.getElementById("breadcrumbText"),
    classBanner: document.getElementById("classBanner"),
    classBannerPhotoWrap: document.getElementById("classBannerPhotoWrap"),
    classBannerImg: document.getElementById("classBannerImg"),
    classBannerPill: document.getElementById("classBannerPill"),
    classBannerTitle: document.getElementById("classBannerTitle"),
    classBannerSub: document.getElementById("classBannerSub"),

    // Seviye 2: Dersler dizini (alt alta)
    subjectDirectory: document.getElementById("subjectDirectory"),
    directoryHint: document.getElementById("directoryHint"),
    subjectMenuList: document.getElementById("subjectMenuList"),

    // Seviye 3: Dersin içi / Arama / Kaydedilenler
    subjectContentWrap: document.getElementById("subjectContentWrap"),
    classSearchInput: document.getElementById("classSearchInput"),
    filterSort: document.getElementById("filterSort"),
    resultsSummary: document.getElementById("resultsSummary"),
    btnResetFilters: document.getElementById("btnResetFilters"),
    activityListCard: document.getElementById("activityListCard"),
    activityTitleList: document.getElementById("activityTitleList"),
    emptyState: document.getElementById("emptyState"),
    btnEmptyReset: document.getElementById("btnEmptyReset"),

    // Önizleme Modalı
    previewModal: document.getElementById("previewModal"),
    previewBadges: document.getElementById("previewBadges"),
    previewTitle: document.getElementById("previewTitle"),
    previewDesc: document.getElementById("previewDesc"),
    previewKazanimBox: document.getElementById("previewKazanimBox"),
    previewKazanim: document.getElementById("previewKazanim"),
    previewFrame: document.getElementById("previewFrame"),
    previewFallback: document.getElementById("previewFallback"),
    previewMeta: document.getElementById("previewMeta"),
    btnPreviewPrint: document.getElementById("btnPreviewPrint"),
    btnPreviewCopyLink: document.getElementById("btnPreviewCopyLink"),
    btnPreviewDownload: document.getElementById("btnPreviewDownload"),

    // Öğretmen Paneli
    teacherModal: document.getElementById("teacherModal"),
    panelLoginView: document.getElementById("panelLoginView"),
    panelMainView: document.getElementById("panelMainView"),
    pinForm: document.getElementById("pinForm"),
    pinInput: document.getElementById("pinInput"),
    btnPinSubmit: document.getElementById("btnPinSubmit"),
    pinError: document.getElementById("pinError"),
    legacyMigrateBox: document.getElementById("legacyMigrateBox"),
    legacyMigrateText: document.getElementById("legacyMigrateText"),
    btnMigrateLegacy: document.getElementById("btnMigrateLegacy"),
    cloudStatusText: document.getElementById("cloudStatusText"),
    panelCount: document.getElementById("panelCount"),
    addActivityForm: document.getElementById("addActivityForm"),
    btnSubmitActivity: document.getElementById("btnSubmitActivity"),
    fTitle: document.getElementById("fTitle"),
    fGrade: document.getElementById("fGrade"),
    fSubject: document.getElementById("fSubject"),
    fSubjectLabel: document.getElementById("fSubjectLabel"),
    fType: document.getElementById("fType"),
    fDesc: document.getElementById("fDesc"),
    fKazanim: document.getElementById("fKazanim"),
    fPages: document.getElementById("fPages"),
    fFile: document.getElementById("fFile"),
    dropzoneText: document.getElementById("dropzoneText"),
    localFileWrap: document.getElementById("localFileWrap"),
    linkFileWrap: document.getElementById("linkFileWrap"),
    fExternalUrl: document.getElementById("fExternalUrl"),
    manageList: document.getElementById("manageList"),
    btnExportData: document.getElementById("btnExportData"),

    // En Alt Etkileşim Sayaçları
    btnSiteLike: document.getElementById("btnSiteLike"),
    statSiteLikes: document.getElementById("statSiteLikes"),
    siteLikeLabel: document.getElementById("siteLikeLabel"),
    statSiteClicks: document.getElementById("statSiteClicks"),
    statSiteVisitors: document.getElementById("statSiteVisitors"),

    toast: document.getElementById("toast")
  };

  function trLower(str) {
    return (str || "").toLocaleLowerCase("tr-TR");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeCategoryKey(sinif) {
    const s = String(sinif || "").trim();
    const low = trLower(s);
    if (s === "belirli-gunler" || low.includes("belirli")) return "belirli-gunler";
    if (s === "gorsel-sanatlar" || low.includes("gorsel") || low.includes("görsel")) return "gorsel-sanatlar";
    if (s === "haftalik-fasikul" || low.includes("fasikül") || low.includes("fasikul")) return "haftalik-fasikul";
    if (s === "surec-degerlendirme" || low.includes("süreç") || low.includes("surec") || low.includes("değerlendirme")) return "surec-degerlendirme";
    if (s === "etkinlikler" || low === "etkinlikler" || low.includes("materyal") || low.includes("süs")) return "etkinlikler";
    if (s === "denemeler" || low.includes("deneme")) return "denemeler";
    if (["1", "2", "3", "4"].includes(s)) return s;
    return "1";
  }

  function getCategoryInfo(key) {
    const map = window.EMEL_KATEGORILER || {};
    if (map[key]) return map[key];
    const fallbackNames = {
      "belirli-gunler": { ad: "Belirli Gün ve Haftalar", renkSinifi: "grade-5" },
      "gorsel-sanatlar": { ad: "Görsel Sanatlar", renkSinifi: "grade-6" },
      "haftalik-fasikul": { ad: "Haftalık Fasikül", renkSinifi: "grade-7", sekmeTipi: "sinif" },
      "surec-degerlendirme": { ad: "Süreç Değerlendirme", renkSinifi: "grade-8", sekmeTipi: "sinif" },
      "etkinlikler": { ad: "Sınıf Materyalleri ve Süsleri", renkSinifi: "grade-9", sekmeTipi: "bolum" },
      "denemeler": { ad: "Denemeler", renkSinifi: "grade-10", sekmeTipi: "sinif" }
    };
    const fb = fallbackNames[key] || { ad: `${key}. Sınıf`, renkSinifi: `grade-${key}` };
    return {
      ad: fb.ad,
      altBaslik: "Görmek istediğiniz bölümün üzerine tıklayın.",
      rozet: "Etkinlikler",
      gorsel: "img/emel-ogretmen-logo.jpg?v=16",
      renkSinifi: fb.renkSinifi,
      sekmeTipi: fb.sekmeTipi || "ders",
      sekmeler: []
    };
  }

  function getGradePillClass(catKey) {
    if (catKey === "belirli-gunler") return { pill: "pill-grade-5", label: "Belirli Günler" };
    if (catKey === "gorsel-sanatlar") return { pill: "pill-grade-6", label: "Görsel Sanatlar" };
    if (catKey === "haftalik-fasikul") return { pill: "pill-grade-7", label: "Haftalık Fasikül" };
    if (catKey === "surec-degerlendirme") return { pill: "pill-grade-8", label: "Süreç Değerlendirme" };
    if (catKey === "etkinlikler") return { pill: "pill-grade-9", label: "Sınıf Materyalleri & Süsleri" };
    if (catKey === "denemeler") return { pill: "pill-grade-10", label: "Denemeler" };
    return { pill: `pill-grade-${catKey}`, label: `${catKey}. Sınıf` };
  }

  function formatDateTR(iso) {
    if (!iso) return "";
    const parts = iso.split("-");
    if (parts.length !== 3) return iso;
    const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
    const m = parseInt(parts[1], 10) - 1;
    return `${parseInt(parts[2], 10)} ${months[m] || parts[1]} ${parts[0]}`;
  }

  function getSavedSet() {
    try {
      return new Set(JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"));
    } catch (_) {
      return new Set();
    }
  }

  function saveSavedSet(set) {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...set]));
  }

  function getDownloadAdjustments() {
    try {
      return JSON.parse(localStorage.getItem(DL_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function getDownloadCount(item) {
    const adj = getDownloadAdjustments();
    return (item.indirmeSayisi || 0) + (adj[item.id] || 0);
  }

  function incrementDownload(id) {
    const adj = getDownloadAdjustments();
    adj[id] = (adj[id] || 0) + 1;
    localStorage.setItem(DL_KEY, JSON.stringify(adj));
    updateStats();
    if (state.view === "subject-detail" || state.view === "search" || state.view === "saved") {
      renderActivityTitles();
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 3200);
  }

  function closeDotsMenu() {
    el.dotsDropdown.hidden = true;
    el.btnDotsMenu.setAttribute("aria-expanded", "false");
  }

  function toggleDotsMenu() {
    const open = el.dotsDropdown.hidden;
    el.dotsDropdown.hidden = !open;
    el.btnDotsMenu.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function updateStats() {
    const all = window.EmelStore.getAllActivities();
    el.statTotalFiles.textContent = all.length;

    const totalDl = all.reduce((sum, item) => sum + getDownloadCount(item), 0);
    el.statTotalDownloads.textContent = totalDl.toLocaleString("tr-TR");

    ALL_CATEGORIES.forEach((key) => {
      const count = all.filter((item) => normalizeCategoryKey(item.sinif) === key).length;
      const cardBadge = document.querySelector(`[data-count-grade="${key}"]`);
      if (cardBadge) cardBadge.textContent = `${count} etkinlik`;
      const menuBadge = document.querySelector(`[data-menu-count="${key}"]`);
      if (menuBadge) menuBadge.textContent = count;
    });

    const saved = getSavedSet();
    const validSaved = [...saved].filter((id) => all.some((a) => a.id === id));
    el.savedCount.textContent = validSaved.length;
    el.panelCount.textContent = all.length;
  }

  function getActivityThumbUrl(item) {
    const catKey = normalizeCategoryKey(item.sinif);
    const fallback = getCategoryInfo(catKey).gorsel;
    if (item.gorsel) return item.gorsel;
    if (!item.isLocalUpload && !item.isCloudUpload && item.dosyaYolu && /^dosyalar\/.+\.pdf$/i.test(item.dosyaYolu)) {
      const slug = item.dosyaYolu.replace(/^dosyalar\//i, "").replace(/\.pdf$/i, "");
      return `img/etkinlikler/${slug}.jpg?v=7`;
    }
    return fallback;
  }

  function renderLatestTicker() {
    const all = [...window.EmelStore.getAllActivities()];
    all.sort((a, b) => {
      const d = (b.tarih || "").localeCompare(a.tarih || "");
      return d !== 0 ? d : (b.createdAt || 0) - (a.createdAt || 0);
    });
    const latest = all.slice(0, 8);
    if (latest.length === 0) {
      el.latestTickerTrack.innerHTML = "";
      return;
    }

    const buildCard = (item) => {
      const catKey = normalizeCategoryKey(item.sinif);
      const pillInfo = getGradePillClass(catKey);
      const fallbackImg = getCategoryInfo(catKey).gorsel;
      const thumbUrl = getActivityThumbUrl(item);
      return `
        <button class="ticker-card" data-ticker-id="${escapeHtml(item.id)}">
          <div class="ticker-thumb-wrap">
            <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(item.baslik)}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallbackImg)}';">
          </div>
          <div class="ticker-card-top">
            <span class="pill ${pillInfo.pill}">${escapeHtml(pillInfo.label)}</span>
            <span class="pill pill-subject">${escapeHtml(item.ders)}</span>
          </div>
          <div class="ticker-card-title">${escapeHtml(item.baslik)}</div>
          <div class="ticker-card-foot">
            <span>📅 ${formatDateTR(item.tarih)} • ${escapeHtml(item.dosyaTuru || "PDF")}</span>
            <span class="ticker-card-cta">İncele →</span>
          </div>
        </button>`;
    };

    const cardsHtml = latest.map(buildCard).join("");
    el.latestTickerTrack.innerHTML = cardsHtml + cardsHtml;
  }

  function highlightActiveMenuItem() {
    const activeTarget = (state.view === "class-subjects" || state.view === "subject-detail")
      ? state.category
      : (state.view === "home" ? "home" : "");
    document.querySelectorAll("[data-menu-target]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.menuTarget === activeTarget);
    });
    el.btnSavedToggle.classList.toggle("active", state.view === "saved");
  }

  // SEVİYE 1: ANA EKRAN
  function openHomeView() {
    state.view = "home";
    state.category = null;
    state.subject = null;
    state.query = "";
    el.homeSearchInput.value = "";
    el.homeSearchClear.hidden = true;
    el.classSearchInput.value = "";

    el.homeView.hidden = false;
    el.classView.hidden = true;
    highlightActiveMenuItem();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // SEVİYE 2: SINIF İÇİ (SADECE DERSLER ALT ALTA LİSTELENİR)
  function openClassSubjectsView(categoryKey) {
    state.view = "class-subjects";
    state.category = categoryKey;
    state.subject = null;
    state.query = "";

    el.homeView.hidden = true;
    el.classView.hidden = false;
    el.btnBackToClass.hidden = true;
    el.subjectDirectory.hidden = false;
    el.subjectContentWrap.hidden = true;

    const info = getCategoryInfo(categoryKey);
    el.breadcrumbText.textContent = `Ana Ekran / ${info.ad}`;
    el.classBanner.className = `class-banner ${info.renkSinifi}`;
    el.classBannerPhotoWrap.hidden = false;
    el.classBannerImg.src = info.gorsel;
    el.classBannerImg.alt = info.ad;
    el.classBannerPill.textContent = info.rozet;
    el.classBannerTitle.textContent = info.ad;
    const isGradeTabs = info.sekmeTipi === "sinif";
    const isSectionTabs = info.sekmeTipi === "bolum";
    const promptText = isGradeTabs
      ? "İçerikleri görmek için aşağıdan bir sınıf seçin."
      : (isSectionTabs
        ? "İçerikleri görmek için aşağıdan bir bölüm seçin."
        : "Etkinlikleri görmek için aşağıdan bir ders seçin.");
    el.classBannerSub.textContent = promptText;
    if (el.directoryHint) {
      el.directoryHint.textContent = promptText.replace(/\.$/, ":");
    }

    renderSubjectDirectory();
    highlightActiveMenuItem();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSubjectDirectory() {
    if (!state.category) return;
    const all = window.EmelStore.getAllActivities();
    const catItems = all.filter((item) => normalizeCategoryKey(item.sinif) === state.category);
    const info = getCategoryInfo(state.category);
    el.subjectMenuList.className = `subject-menu-list ${info.renkSinifi}`;

    const subjectNames = [...(info.sekmeler || [])];
    catItems.forEach((item) => {
      if (item.ders && !subjectNames.includes(item.ders)) subjectNames.push(item.ders);
    });

    el.subjectMenuList.innerHTML = subjectNames
      .map((subj) => {
        const count = catItems.filter((i) => i.ders === subj).length;
        const icon = SUBJECT_ICONS[subj] || "📘";
        return `
          <button class="subject-menu-btn" type="button" data-open-subject="${escapeHtml(subj)}">
            <span class="subject-menu-left">
              <span class="subject-menu-icon" aria-hidden="true">${icon}</span>
              <span>
                <span class="subject-menu-name">${escapeHtml(subj)}</span>
                <span class="subject-menu-sub">${count > 0 ? "Etkinlik başlıklarını görmek için tıklayın" : "Henüz etkinlik eklenmedi"}</span>
              </span>
            </span>
            <span class="subject-menu-right">
              <span class="subject-menu-count">${count} etkinlik</span>
              <span class="subject-menu-arrow">İçeri Gir →</span>
            </span>
          </button>`;
      })
      .join("");
  }

  // SEVİYE 3: DERSİN İÇİ (SADECE O DERSE AİT BAŞLIKLAR LİSTELENİR)
  function openSubjectDetailView(categoryKey, subjectName) {
    state.view = "subject-detail";
    state.category = categoryKey;
    state.subject = subjectName;
    state.query = "";
    el.classSearchInput.value = "";
    el.classSearchInput.placeholder = `${subjectName} dersinde başlık ara...`;

    el.homeView.hidden = true;
    el.classView.hidden = false;
    el.subjectDirectory.hidden = true;
    el.subjectContentWrap.hidden = false;

    const info = getCategoryInfo(categoryKey);
    const icon = SUBJECT_ICONS[subjectName] || "📘";
    const isGradeTabs = info.sekmeTipi === "sinif";
    const isSectionTabs = info.sekmeTipi === "bolum";
    el.btnBackToClass.hidden = false;
    el.btnBackToClass.textContent = isGradeTabs
      ? `← ${info.ad} Sınıflarına Dön`
      : (isSectionTabs ? `← ${info.ad} Bölümlerine Dön` : `← ${info.ad} Derslerine Dön`);
    el.breadcrumbText.textContent = `Ana Ekran / ${info.ad} / ${subjectName}`;

    el.classBanner.className = `class-banner ${info.renkSinifi}`;
    el.classBannerPhotoWrap.hidden = false;
    el.classBannerImg.src = info.gorsel;
    el.classBannerImg.alt = info.ad;
    el.classBannerPill.textContent = isGradeTabs
      ? `${info.ad} • Sınıf`
      : (isSectionTabs ? `${info.ad} • Bölüm` : `${info.ad} • Ders`);
    el.classBannerTitle.textContent = `${icon} ${subjectName}`;
    el.classBannerSub.textContent = `${info.ad} — ${subjectName} içerikleri aşağıda sıralanmıştır.`;

    renderActivityTitles();
    highlightActiveMenuItem();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openSavedView() {
    state.view = "saved";
    state.category = null;
    state.subject = null;
    state.query = "";
    el.classSearchInput.value = "";
    el.classSearchInput.placeholder = "Kaydedilenlerde ara...";

    el.homeView.hidden = true;
    el.classView.hidden = false;
    el.btnBackToClass.hidden = true;
    el.subjectDirectory.hidden = true;
    el.subjectContentWrap.hidden = false;

    el.breadcrumbText.textContent = "Ana Ekran / Kaydedilenler";
    el.classBanner.className = "class-banner grade-saved";
    el.classBannerPhotoWrap.hidden = true;
    el.classBannerPill.textContent = "Favori Listem 🔖";
    el.classBannerTitle.textContent = "Kaydedilen Etkinlikler";
    el.classBannerSub.textContent = "Sonra indirmek için kaydettiğiniz çalışma kağıtları.";

    renderActivityTitles();
    highlightActiveMenuItem();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openSearchView(query) {
    state.view = "search";
    state.category = null;
    state.subject = null;
    state.query = query;
    el.classSearchInput.value = query;
    el.classSearchInput.placeholder = "Tüm sınıflarda başlık ara...";

    el.homeView.hidden = true;
    el.classView.hidden = false;
    el.btnBackToClass.hidden = true;
    el.subjectDirectory.hidden = true;
    el.subjectContentWrap.hidden = false;

    el.breadcrumbText.textContent = "Ana Ekran / Arama Sonuçları";
    el.classBanner.className = "class-banner grade-search";
    el.classBannerPhotoWrap.hidden = true;
    el.classBannerPill.textContent = "Hızlı Arama 🔍";
    el.classBannerTitle.textContent = `"${query}" için Sonuçlar`;
    el.classBannerSub.textContent = "Tüm sınıflar ve derslerde eşleşen etkinlik başlıkları.";

    renderActivityTitles();
    highlightActiveMenuItem();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function sortList(list) {
    const copy = [...list];
    if (state.sort === "popular") {
      copy.sort((a, b) => getDownloadCount(b) - getDownloadCount(a));
    } else if (state.sort === "title") {
      copy.sort((a, b) => a.baslik.localeCompare(b.baslik, "tr"));
    } else {
      copy.sort((a, b) => {
        const d = (b.tarih || "").localeCompare(a.tarih || "");
        return d !== 0 ? d : (b.createdAt || 0) - (a.createdAt || 0);
      });
    }
    return copy;
  }

  function renderActivityTitles() {
    if (state.view === "search") {
      el.classBannerTitle.textContent = state.query.trim()
        ? `"${state.query.trim()}" için Sonuçlar`
        : "Tüm Etkinlikler";
    }

    const all = window.EmelStore.getAllActivities();
    const saved = getSavedSet();
    const q = trLower(state.query.trim());

    let matched = all.filter((item) => {
      const catKey = normalizeCategoryKey(item.sinif);
      if (state.view === "saved" && !saved.has(item.id)) return false;
      if (state.view === "subject-detail") {
        if (catKey !== state.category) return false;
        if (item.ders !== state.subject) return false;
      }
      if (q) {
        const hay = trLower(
          [
            item.baslik,
            item.ders,
            item.tur,
            getCategoryInfo(catKey).ad,
            item.aciklama,
            item.kazanim,
            ...(item.etiketler || [])
          ].join(" ")
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    matched = sortList(matched);

    el.resultsSummary.innerHTML = `<strong>${matched.length}</strong> etkinlik listeleniyor`;
    el.btnResetFilters.hidden = !q;

    if (matched.length === 0) {
      el.activityListCard.hidden = true;
      el.activityTitleList.innerHTML = "";
      el.emptyState.hidden = false;
      const activeCatInfo = state.category ? getCategoryInfo(state.category) : null;
      el.btnEmptyReset.textContent = state.view === "subject-detail"
        ? (activeCatInfo && activeCatInfo.sekmeTipi === "sinif" ? "Sınıflara Geri Dön" : "Derslere Geri Dön")
        : "Ana Ekrana Dön";
      return;
    }

    el.emptyState.hidden = true;
    el.activityListCard.hidden = false;
    const showBadges = state.view !== "subject-detail";

    el.activityTitleList.innerHTML = matched
      .map((item) => {
        const isSaved = saved.has(item.id);
        const dlCount = getDownloadCount(item);
        const catKey = normalizeCategoryKey(item.sinif);
        const pillInfo = getGradePillClass(catKey);

        return `
          <li class="activity-title-row">
            <div class="row-main">
              <span class="row-icon" aria-hidden="true">📄</span>
              <div class="row-text">
                <button class="row-title-btn" data-action="preview" data-id="${escapeHtml(item.id)}">${escapeHtml(item.baslik)}</button>
                <div class="row-meta">
                  ${showBadges ? `<span class="pill ${pillInfo.pill}">${escapeHtml(pillInfo.label)}</span><span class="pill pill-subject">${escapeHtml(item.ders)}</span>` : ""}
                  <span class="pill-format">${escapeHtml(item.dosyaTuru || "PDF")}</span>
                  <span>${item.sayfaSayisi || 1} sayfa</span>
                  <span>• ${escapeHtml(item.dosyaBoyutu || "PDF")}</span>
                  <span>• ⬇️ ${dlCount}</span>
                  <span>• ${formatDateTR(item.tarih)}</span>
                </div>
              </div>
            </div>
            <div class="row-actions">
              <button class="btn-outline" data-action="preview" data-id="${escapeHtml(item.id)}">Önizle</button>
              <button class="btn-primary" data-action="download" data-id="${escapeHtml(item.id)}">İndir</button>
              <button class="btn-save ${isSaved ? "saved" : ""}" data-action="save" data-id="${escapeHtml(item.id)}" title="${isSaved ? "Kaydedilenlerden çıkar" : "Kaydet"}" aria-label="Kaydet">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
                </svg>
              </button>
            </div>
          </li>`;
      })
      .join("");
  }

  async function triggerDownload(item) {
    if (!item) return;

    const rawUrl = item.dosyaYolu || "";
    const isExternal = /^https?:\/\//i.test(rawUrl);
    const isCloudFile = rawUrl.startsWith("/api/files/");
    const a = document.createElement("a");
    a.href = isCloudFile ? `${rawUrl}?download=1` : rawUrl;
    if (isExternal) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    } else {
      a.setAttribute("download", item.dosyaAdi || "");
    }
    document.body.appendChild(a);
    a.click();
    a.remove();

    incrementDownload(item.id);
    showToast(`"${item.baslik}" indiriliyor...`);
  }

  async function openPreviewModal(id) {
    const all = window.EmelStore.getAllActivities();
    const item = all.find((x) => x.id === id);
    if (!item) return;

    state.activePreviewId = id;
    if (state.activeObjectUrl) {
      URL.revokeObjectURL(state.activeObjectUrl);
      state.activeObjectUrl = null;
    }

    const catKey = normalizeCategoryKey(item.sinif);
    const metaStyle = getGradePillClass(catKey);
    el.previewBadges.innerHTML = `
      <span class="pill ${metaStyle.pill}">${escapeHtml(metaStyle.label)}</span>
      <span class="pill pill-subject">${escapeHtml(item.ders)}</span>
      <span class="pill-format">${escapeHtml(item.tur || "Etkinlik")}</span>
      <span class="pill-format">${escapeHtml(item.dosyaTuru || "PDF")}</span>
    `;
    el.previewTitle.textContent = item.baslik;
    el.previewDesc.textContent = item.aciklama;

    if (item.kazanim) {
      el.previewKazanimBox.hidden = false;
      el.previewKazanim.textContent = item.kazanim;
    } else {
      el.previewKazanimBox.hidden = true;
    }

    el.previewMeta.textContent = `${item.sayfaSayisi || 1} sayfa • ${item.dosyaBoyutu || ""} • ${getDownloadCount(item)} indirme`;

    el.previewFallback.hidden = true;
    el.previewFrame.hidden = false;

    const fileType = (item.dosyaTuru || "").toUpperCase();
    const rawUrl = item.dosyaYolu || "";
    const driveFileMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    const isDriveFolder = /drive\.google\.com\/.*\/folders\//i.test(rawUrl);
    const isPreviewableCloud =
      rawUrl.startsWith("/api/files/") &&
      ["PDF", "PNG", "JPG", "JPEG", "WEBP", "GIF"].includes(fileType);

    if (item.onizlemeYolu) {
      el.previewFrame.src = item.onizlemeYolu;
    } else if (driveFileMatch) {
      el.previewFrame.src = `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
    } else if (isPreviewableCloud || /\.pdf(\?|$)/i.test(rawUrl)) {
      el.previewFrame.src = rawUrl;
    } else {
      el.previewFrame.hidden = true;
      el.previewFrame.src = "about:blank";
      el.previewFallback.hidden = false;
      el.previewFallback.innerHTML = isDriveFolder
        ? `<p>Bu içerik bir <strong>Google Drive klasörü</strong> olarak paylaşılmıştır. Aşağıdaki <strong>"Dosyayı İndir"</strong> butonuna tıklayarak klasördeki tüm dosyaları açabilirsiniz.</p>`
        : `<p>Bu dosya türü tarayıcıda doğrudan önizlenemiyor, ancak aşağıdaki butondan hemen indirebilirsiniz.</p>`;
    }

    el.btnPreviewDownload.onclick = (e) => {
      e.preventDefault();
      triggerDownload(item);
    };

    el.previewModal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    if (modalEl === el.previewModal) {
      el.previewFrame.src = "about:blank";
      if (state.activeObjectUrl) {
        URL.revokeObjectURL(state.activeObjectUrl);
        state.activeObjectUrl = null;
      }
    }
    if (el.previewModal.hidden && el.teacherModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  function renderManageList() {
    const all = window.EmelStore.getAllActivities();
    el.panelCount.textContent = all.length;

    if (all.length === 0) {
      el.manageList.innerHTML = "<p>Henüz etkinlik bulunmuyor.</p>";
      return;
    }

    el.manageList.innerHTML = all
      .map((item) => {
        const catLabel = getCategoryInfo(normalizeCategoryKey(item.sinif)).ad;
        return `
        <div class="manage-item">
          <div>
            <strong>${escapeHtml(item.baslik)}</strong>
            <small>${escapeHtml(catLabel)} • ${escapeHtml(item.ders)} • ${escapeHtml(item.dosyaTuru || "PDF")} ${item.isCloudUpload ? "• (Bulutta Yayında)" : ""}</small>
          </div>
          <button class="btn-danger" data-delete-id="${escapeHtml(item.id)}">Sil</button>
        </div>`;
      })
      .join("");
  }

  function refreshAllViews() {
    updateStats();
    renderLatestTicker();
    if (state.view === "class-subjects") renderSubjectDirectory();
    if (state.view === "subject-detail" || state.view === "search" || state.view === "saved") {
      renderActivityTitles();
    }
    if (state.panelUnlocked) {
      renderManageList();
    }
  }

  function updateLegacyMigrateBanner() {
    if (!el.legacyMigrateBox) return;
    const legacyItems = window.EmelStore.getLegacyLocalActivities();
    if (legacyItems.length > 0) {
      el.legacyMigrateBox.hidden = false;
      el.legacyMigrateText.textContent = `Bu tarayıcıda daha önce eklenmiş ${legacyItems.length} yerel etkinlik bulundu. Tek tıkla buluta aktarıp herkese görünür yapabilirsiniz.`;
    } else {
      el.legacyMigrateBox.hidden = true;
    }
  }

  function initEvents() {
    // Logo -> Ana Ekran
    el.brandReset.addEventListener("click", (e) => {
      e.preventDefault();
      closeDotsMenu();
      openHomeView();
    });

    el.btnBackHome.addEventListener("click", openHomeView);

    el.btnBackToClass.addEventListener("click", () => {
      if (state.category) openClassSubjectsView(state.category);
      else openHomeView();
    });

    // Ana ekrandaki 9 Sınıf / Bölüm Butonu -> İlgili Bölümün Sekmelerine girer
    document.querySelectorAll("[data-open-category]").forEach((btn) => {
      btn.addEventListener("click", () => {
        trackSiteClick();
        openClassSubjectsView(btn.dataset.openCategory);
      });
    });

    // Sınıf / Bölüm içindeki sekme butonuna tıklayınca -> O sekmenin içine girer!
    el.subjectMenuList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-open-subject]");
      if (!btn || !state.category) return;
      trackSiteClick();
      openSubjectDetailView(state.category, btn.dataset.openSubject);
    });

    // Hareketli Yeni Eklenenler kartına tıklayınca önizleme aç
    el.latestTickerTrack.addEventListener("click", (e) => {
      const card = e.target.closest("[data-ticker-id]");
      if (!card) return;
      trackSiteClick();
      openPreviewModal(card.dataset.tickerId);
    });

    // Üç Nokta Menüsü
    el.btnDotsMenu.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleDotsMenu();
    });

    document.querySelectorAll("[data-menu-target]").forEach((item) => {
      item.addEventListener("click", () => {
        const target = item.dataset.menuTarget;
        closeDotsMenu();
        trackSiteClick();
        if (target === "home") openHomeView();
        else openClassSubjectsView(target);
      });
    });

    document.addEventListener("click", (e) => {
      if (!el.dotsMenuWrap.contains(e.target)) closeDotsMenu();
    });

    // Ana ekran arama
    const runHomeSearch = () => {
      const q = el.homeSearchInput.value.trim();
      if (q) openSearchView(q);
    };

    el.homeSearchInput.addEventListener("input", () => {
      el.homeSearchClear.hidden = !el.homeSearchInput.value;
    });

    el.homeSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        runHomeSearch();
      }
    });

    el.homeSearchBtn.addEventListener("click", runHomeSearch);

    el.homeSearchClear.addEventListener("click", () => {
      el.homeSearchInput.value = "";
      el.homeSearchClear.hidden = true;
      el.homeSearchInput.focus();
    });

    // Ders içi arama & sıralama
    el.classSearchInput.addEventListener("input", () => {
      state.query = el.classSearchInput.value;
      renderActivityTitles();
    });

    el.filterSort.addEventListener("change", () => {
      state.sort = el.filterSort.value;
      renderActivityTitles();
    });

    el.btnResetFilters.addEventListener("click", () => {
      state.query = "";
      el.classSearchInput.value = "";
      renderActivityTitles();
    });

    el.btnEmptyReset.addEventListener("click", () => {
      if (state.view === "subject-detail" && state.category) {
        openClassSubjectsView(state.category);
      } else {
        openHomeView();
      }
    });

    // Kaydedilenler
    el.btnSavedToggle.addEventListener("click", () => {
      closeDotsMenu();
      if (state.view === "saved") openHomeView();
      else openSavedView();
    });

    // Başlık satırı aksiyonları (Önizle / İndir / Kaydet)
    el.activityTitleList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      const all = window.EmelStore.getAllActivities();
      const item = all.find((x) => x.id === id);

      if (action === "save") {
        const saved = getSavedSet();
        if (saved.has(id)) {
          saved.delete(id);
          showToast("Kaydedilenlerden çıkarıldı.");
        } else {
          saved.add(id);
          showToast("Etkinlik kaydedilenlere eklendi.");
        }
        saveSavedSet(saved);
        updateStats();
        renderActivityTitles();
      } else if (action === "preview") {
        trackSiteClick();
        openPreviewModal(id);
      } else if (action === "download") {
        trackSiteClick();
        triggerDownload(item);
      }
    });

    // Modal kapatma
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    [el.previewModal, el.teacherModal].forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDotsMenu();
        if (!el.previewModal.hidden) closeModal(el.previewModal);
        if (!el.teacherModal.hidden) closeModal(el.teacherModal);
      }
    });

    // Önizleme Yazdır & Link Kopyala
    el.btnPreviewPrint.addEventListener("click", () => {
      try {
        el.previewFrame.contentWindow.focus();
        el.previewFrame.contentWindow.print();
      } catch (_) {
        showToast("Yazdırmak için dosyayı indirip açabilirsiniz.");
      }
    });

    el.btnPreviewCopyLink.addEventListener("click", () => {
      const url = new URL(window.location.href);
      url.searchParams.set("etkinlik", state.activePreviewId || "");
      const text = url.toString();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast("Etkinlik bağlantısı kopyalandı!"));
      } else {
        showToast("Bağlantı: " + text);
      }
    });

    // Öğretmen Paneli
    el.btnOpenPanel.addEventListener("click", () => {
      closeDotsMenu();
      el.teacherModal.hidden = false;
      document.body.style.overflow = "hidden";
      if (state.panelUnlocked) {
        el.panelLoginView.hidden = true;
        el.panelMainView.hidden = false;
        updateLegacyMigrateBanner();
        renderManageList();
      } else {
        el.panelLoginView.hidden = false;
        el.panelMainView.hidden = true;
        el.pinError.hidden = true;
        el.pinInput.value = "";
        setTimeout(() => el.pinInput.focus(), 50);
      }
    });

    el.pinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submittedPin = el.pinInput.value.trim();
      if (!submittedPin) return;

      el.pinError.hidden = true;
      if (el.btnPinSubmit) {
        el.btnPinSubmit.disabled = true;
        el.btnPinSubmit.textContent = "Kontrol ediliyor...";
      }

      const result = await window.EmelStore.verifyPin(submittedPin);

      if (el.btnPinSubmit) {
        el.btnPinSubmit.disabled = false;
        el.btnPinSubmit.textContent = "Giriş Yap";
      }

      if (result.ok) {
        state.panelUnlocked = true;
        state.teacherPin = submittedPin;
        state.usingDefaultPin = Boolean(result.usingDefaultPin);
        el.pinError.hidden = true;
        el.panelLoginView.hidden = true;
        el.panelMainView.hidden = false;
        updateLegacyMigrateBanner();
        renderManageList();
      } else {
        el.pinError.textContent = result.error || "Hatalı PIN girdiniz, tekrar deneyin.";
        el.pinError.hidden = false;
      }
    });

    if (el.btnMigrateLegacy) {
      el.btnMigrateLegacy.addEventListener("click", async () => {
        const legacyItems = window.EmelStore.getLegacyLocalActivities();
        if (legacyItems.length === 0) {
          updateLegacyMigrateBanner();
          return;
        }

        el.btnMigrateLegacy.disabled = true;
        el.btnMigrateLegacy.textContent = "Aktarılıyor...";
        let migratedCount = 0;
        let failedCount = 0;

        for (const item of legacyItems) {
          const formData = new FormData();
          formData.append("baslik", item.baslik || "Etkinlik");
          formData.append("sinif", String(item.sinif || "1"));
          formData.append("ders", item.ders || "Türkçe");
          formData.append("tur", item.tur || "Çalışma Kağıdı");
          formData.append("aciklama", item.aciklama || item.baslik || "Etkinlik");
          formData.append("kazanim", item.kazanim || "");
          formData.append("sayfaSayisi", String(item.sayfaSayisi || 1));

          if (item.isLocalUpload) {
            const stored = await window.EmelStore.getLegacyBlob(item.id);
            if (stored && stored.blob && stored.blob.size <= window.EmelStore.MAX_UPLOAD_BYTES) {
              formData.append("mode", "file");
              formData.append("file", stored.blob, stored.name || `${item.id}.pdf`);
            } else {
              failedCount++;
              continue;
            }
          } else if (/^https?:\/\//i.test(item.dosyaYolu || "")) {
            formData.append("mode", "link");
            formData.append("externalUrl", item.dosyaYolu);
          } else {
            failedCount++;
            continue;
          }

          const res = await window.EmelStore.createActivity(formData, state.teacherPin);
          if (res.ok) {
            migratedCount++;
            await window.EmelStore.removeLegacyLocalActivity(item.id);
          } else {
            failedCount++;
          }
        }

        el.btnMigrateLegacy.disabled = false;
        el.btnMigrateLegacy.textContent = "Buluta Aktar";
        updateLegacyMigrateBanner();
        refreshAllViews();

        if (migratedCount > 0 && failedCount === 0) {
          showToast(`${migratedCount} etkinlik buluta aktarıldı ve herkese yayınlandı!`);
        } else if (migratedCount > 0) {
          showToast(`${migratedCount} etkinlik aktarıldı, ${failedCount} etkinlik (4 MB üstü veya eksik dosya) aktarılamadı.`);
        } else {
          showToast("Yerel etkinlikler aktarılamadı (dosya boyutu 4 MB üstünde veya tarayıcıda bulunamadı).");
        }
      });
    }

    document.querySelectorAll("[data-panel-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.panelTab;
        document.querySelectorAll("[data-panel-tab]").forEach((t) => t.classList.toggle("active", t === tab));
        document.querySelectorAll("[data-panel-pane]").forEach((p) => {
          p.hidden = p.dataset.panelPane !== target;
        });
        if (target === "manage") renderManageList();
      });
    });

    document.querySelectorAll('input[name="fileSource"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        const isLocal = radio.value === "local";
        el.localFileWrap.hidden = !isLocal;
        el.linkFileWrap.hidden = isLocal;
      });
    });

    el.fFile.addEventListener("change", () => {
      const f = el.fFile.files[0];
      if (f) {
        el.dropzoneText.innerHTML = `<strong>Seçilen Dosya:</strong> ${escapeHtml(f.name)} (${window.EmelStore.formatSize(f.size)})`;
      }
    });

    el.addActivityForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const titleVal = el.fTitle.value.trim();
      if (!titleVal) {
        showToast("Lütfen en üstteki 'Etkinlik Başlığı' alanını doldurun.");
        el.fTitle.focus();
        return;
      }

      const descVal = el.fDesc.value.trim() || titleVal;
      const mode = document.querySelector('input[name="fileSource"]:checked').value;
      const formData = new FormData();
      formData.append("baslik", titleVal);
      formData.append("sinif", el.fGrade.value);
      formData.append("ders", el.fSubject.value);
      formData.append("tur", el.fType.value);
      formData.append("aciklama", descVal);
      formData.append("kazanim", el.fKazanim.value.trim());
      formData.append("sayfaSayisi", String(Number(el.fPages.value) || 1));

      if (mode === "local") {
        const file = el.fFile.files[0];
        if (!file) {
          showToast("Lütfen bilgisayardan bir dosya seçin.");
          return;
        }
        if (file.size > window.EmelStore.MAX_UPLOAD_BYTES) {
          showToast("Dosya 18 MB'tan büyük! Lütfen 'Google Drive / Dış İndirme Bağlantısı' seçeneğini kullanın.");
          return;
        }

        if (file.size > window.EmelStore.SINGLE_UPLOAD_LIMIT) {
          if (el.btnSubmitActivity) {
            el.btnSubmitActivity.disabled = true;
            el.btnSubmitActivity.textContent = "Parçalı Yükleniyor... (%0)";
          }
          const chunkRes = await window.EmelStore.uploadFileInChunks(file, state.teacherPin, (pct) => {
            if (el.btnSubmitActivity) {
              el.btnSubmitActivity.textContent = `Parçalı Yükleniyor... (%${pct})`;
            }
          });
          if (!chunkRes.ok) {
            if (el.btnSubmitActivity) {
              el.btnSubmitActivity.disabled = false;
              el.btnSubmitActivity.textContent = "Etkinliği Buluta Yükle ve Yayınla";
            }
            if (chunkRes.status === 401) {
              state.panelUnlocked = false;
              state.teacherPin = "";
              el.panelLoginView.hidden = false;
              el.panelMainView.hidden = true;
              el.pinError.textContent = chunkRes.error || "Oturum doğrulanamadı, lütfen PIN kodunu tekrar girin.";
              el.pinError.hidden = false;
            }
            showToast(chunkRes.error || "Büyük dosya parçalanırken hata oluştu.");
            return;
          }
          formData.append("mode", "chunked");
          formData.append("uploadId", chunkRes.uploadId);
          formData.append("totalChunks", String(chunkRes.totalChunks));
          formData.append("fileName", file.name);
          formData.append("fileSize", String(file.size));
        } else {
          formData.append("mode", "file");
          formData.append("file", file, file.name);
        }
      } else {
        const urlVal = el.fExternalUrl.value.trim();
        if (!/^https?:\/\/.+/i.test(urlVal)) {
          showToast("Lütfen https:// ile başlayan geçerli bir Google Drive veya indirme bağlantısı girin.");
          el.fExternalUrl.focus();
          return;
        }
        formData.append("mode", "link");
        formData.append("externalUrl", urlVal);
      }

      if (el.btnSubmitActivity) {
        el.btnSubmitActivity.disabled = true;
        el.btnSubmitActivity.textContent = "Buluta Yükleniyor...";
      }

      const result = await window.EmelStore.createActivity(formData, state.teacherPin);

      if (el.btnSubmitActivity) {
        el.btnSubmitActivity.disabled = false;
        el.btnSubmitActivity.textContent = "Etkinliği Buluta Yükle ve Yayınla";
      }

      if (!result.ok) {
        if (result.status === 401) {
          state.panelUnlocked = false;
          state.teacherPin = "";
          el.panelLoginView.hidden = false;
          el.panelMainView.hidden = true;
          el.pinError.textContent = result.error || "Oturum doğrulanamadı, lütfen PIN kodunu tekrar girin.";
          el.pinError.hidden = false;
        }
        showToast(result.error || "Etkinlik yüklenirken bir hata oluştu.");
        return;
      }

      el.addActivityForm.reset();
      syncPanelSubjectOptions(el.fGrade.value);
      el.localFileWrap.hidden = false;
      el.linkFileWrap.hidden = true;
      el.dropzoneText.innerHTML = '<strong>Dosya seçmek için tıklayın</strong> veya buraya sürükleyin<br><small>PDF, Word (.docx), Sunum (.pptx), Görsel veya ZIP — En fazla 18 MB</small>';

      refreshAllViews();
      showToast("Etkinlik buluta yüklendi ve herkese yayınlandı!");
    });

    el.manageList.addEventListener("click", async (e) => {
      const delBtn = e.target.closest("[data-delete-id]");
      if (!delBtn) return;
      const id = delBtn.dataset.deleteId;

      delBtn.disabled = true;
      delBtn.textContent = "Siliniyor...";

      const result = await window.EmelStore.deleteActivity(id, state.teacherPin);

      if (!result.ok) {
        delBtn.disabled = false;
        delBtn.textContent = "Sil";
        if (result.status === 401) {
          state.panelUnlocked = false;
          state.teacherPin = "";
          el.panelLoginView.hidden = false;
          el.panelMainView.hidden = true;
          el.pinError.textContent = result.error || "Yetkisiz işlem, lütfen tekrar giriş yapın.";
          el.pinError.hidden = false;
        }
        showToast(result.error || "Silme işlemi sırasında hata oluştu.");
        return;
      }

      refreshAllViews();
      showToast("Etkinlik siteden kalıcı olarak silindi.");
    });

    el.btnExportData.addEventListener("click", () => {
      window.EmelStore.exportActivitiesFile();
      showToast("Güncel etkinlikler yedeği indirildi!");
    });

    // Öğretmen Panelinde Sınıf / Bölüm değişince Sekme listesini uyumlu hale getir
    if (el.fGrade && el.fSubject) {
      el.fGrade.addEventListener("change", () => {
        syncPanelSubjectOptions(el.fGrade.value);
      });
      syncPanelSubjectOptions(el.fGrade.value);
    }

    // En Alt Site Beğeni Butonu
    if (el.btnSiteLike) {
      el.btnSiteLike.addEventListener("click", handleSiteLikeToggle);
    }
  }

  function syncPanelSubjectOptions(gradeKey) {
    if (!el.fSubject) return;
    const info = getCategoryInfo(gradeKey);
    const tabs = Array.isArray(info.sekmeler) && info.sekmeler.length > 0 ? info.sekmeler : ["Genel"];
    const prev = el.fSubject.value;
    el.fSubject.innerHTML = tabs
      .map((tab) => `<option value="${escapeHtml(tab)}">${escapeHtml(tab)}</option>`)
      .join("");
    if (tabs.includes(prev)) {
      el.fSubject.value = prev;
    }
    if (el.fSubjectLabel) {
      el.fSubjectLabel.textContent = info.sekmeTipi === "sinif" ? "Sınıf Sekmesi *" : "Ders / Sekme *";
    }
  }

  // En Alt Site İstatistikleri (Beğeni, Tıklanma, Ziyaretçi)
  let siteStats = { likes: 0, clicks: 0, visitors: 0 };
  let siteLikeBusy = false;

  function loadLocalSiteStats() {
    try {
      const parsed = JSON.parse(localStorage.getItem(LOCAL_STATS_KEY) || "{}");
      return {
        likes: Math.max(0, Number(parsed.likes) || 0),
        clicks: Math.max(0, Number(parsed.clicks) || 0),
        visitors: Math.max(0, Number(parsed.visitors) || 0)
      };
    } catch (_) {
      return { likes: 0, clicks: 0, visitors: 0 };
    }
  }

  function saveLocalSiteStats(stats) {
    try {
      localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(stats));
    } catch (_) {
      // ignore
    }
  }

  function isSiteLiked() {
    try {
      return localStorage.getItem(LIKED_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function renderSiteEngagement() {
    const liked = isSiteLiked();
    if (el.statSiteLikes) el.statSiteLikes.textContent = siteStats.likes.toLocaleString("tr-TR");
    if (el.statSiteClicks) el.statSiteClicks.textContent = siteStats.clicks.toLocaleString("tr-TR");
    if (el.statSiteVisitors) el.statSiteVisitors.textContent = siteStats.visitors.toLocaleString("tr-TR");
    if (el.btnSiteLike) {
      el.btnSiteLike.classList.toggle("liked", liked);
      el.btnSiteLike.setAttribute("aria-pressed", liked ? "true" : "false");
    }
    if (el.siteLikeLabel) {
      el.siteLikeLabel.textContent = liked ? "Beğendiniz ❤️" : "Beğeni • Beğen";
    }
  }

  async function initSiteEngagement() {
    siteStats = loadLocalSiteStats();
    let isNewVisitor = false;
    try {
      if (!localStorage.getItem(VISITED_KEY)) {
        isNewVisitor = true;
        localStorage.setItem(VISITED_KEY, "1");
      }
    } catch (_) {
      // ignore
    }

    // Yerel ön güncelleme
    siteStats.clicks += 1;
    if (isNewVisitor) siteStats.visitors += 1;
    saveLocalSiteStats(siteStats);
    renderSiteEngagement();

    if (window.EmelStore && typeof window.EmelStore.recordSiteStat === "function") {
      const res = await window.EmelStore.recordSiteStat("visit", { isNewVisitor });
      if (res && res.ok) {
        siteStats = { likes: res.likes, clicks: res.clicks, visitors: res.visitors };
        saveLocalSiteStats(siteStats);
        renderSiteEngagement();
      }
    }
  }

  function trackSiteClick() {
    siteStats.clicks += 1;
    saveLocalSiteStats(siteStats);
    renderSiteEngagement();

    if (window.EmelStore && typeof window.EmelStore.recordSiteStat === "function") {
      window.EmelStore.recordSiteStat("click").then((res) => {
        if (res && res.ok) {
          siteStats = { likes: res.likes, clicks: res.clicks, visitors: res.visitors };
          saveLocalSiteStats(siteStats);
          renderSiteEngagement();
        }
      });
    }
  }

  async function handleSiteLikeToggle() {
    if (siteLikeBusy) return;
    siteLikeBusy = true;

    const currentlyLiked = isSiteLiked();
    const nextLiked = !currentlyLiked;
    const action = nextLiked ? "like" : "unlike";

    try {
      localStorage.setItem(LIKED_KEY, nextLiked ? "1" : "0");
    } catch (_) {
      // ignore
    }

    siteStats.likes = Math.max(0, siteStats.likes + (nextLiked ? 1 : -1));
    saveLocalSiteStats(siteStats);
    renderSiteEngagement();
    showToast(nextLiked ? "Beğeniniz için teşekkürler! ❤️" : "Beğeniniz geri alındı.");

    if (window.EmelStore && typeof window.EmelStore.recordSiteStat === "function") {
      const res = await window.EmelStore.recordSiteStat(action);
      if (res && res.ok) {
        siteStats = { likes: res.likes, clicks: res.clicks, visitors: res.visitors };
        saveLocalSiteStats(siteStats);
        renderSiteEngagement();
      }
    }

    siteLikeBusy = false;
  }

  async function init() {
    const cfg = window.EMEL_OGRETMEN_CONFIG || {};
    if (cfg.hakkimda) {
      el.aboutText.textContent = cfg.hakkimda;
    }

    updateStats();
    renderLatestTicker();
    initEvents();
    highlightActiveMenuItem();

    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get("etkinlik");
    const sinifParam = params.get("sinif");
    if (sinifParam && ALL_CATEGORIES.includes(sinifParam)) {
      openClassSubjectsView(sinifParam);
    }

    // En alt beğeni, tıklanma ve ziyaretçi sayaçlarını başlat
    initSiteEngagement();

    // Buluttaki (Netlify Blobs) tüm etkinlikleri ve silinenleri yükle
    const cloudRes = await window.EmelStore.loadCloudData();
    if (cloudRes.ok) {
      refreshAllViews();
    } else if (el.cloudStatusText) {
      el.cloudStatusText.textContent =
        "Bulut sunucusuna şu an ulaşılamıyor (siteyi yerel dosya olarak açtıysanız bu normaldir). Canlı Netlify adresinde otomatik çalışır.";
    }

    if (sharedId) {
      openPreviewModal(sharedId);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
