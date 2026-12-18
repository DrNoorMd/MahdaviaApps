(function () {
  const DATA = window.DAR_UL_MAARIF_DATA;
  const I18N = window.APP_I18N || {};
  if (!DATA) return;

  // Flatten articles for navigation & lookup
  const flatArticles = [];
  const articleById = {};
  const articleByNum = {};

  DATA.parts.forEach((part) => {
    part.articles.forEach((art) => {
      const entry = { part, art };
      flatArticles.push(entry);
      articleById[art.id] = entry;
      if (art.num) articleByNum[art.num] = entry;
    });
  });

  // Persistent App State
  let currentLang = localStorage.getItem("dum_lang") || "ur";
  let currentView = "homeView";
  let viewHistory = ["homeView"];
  let currentArticleId = articleByNum["1"]?.art.id || flatArticles[0]?.art.id || null;
  let readerMode = "mufassal"; // mufassal | mukhtasar | matn
  let badgeFilter = "all";
  let changeFilter = "all";
  let showTashkeel = true;
  let fontSize = parseInt(localStorage.getItem("dum_app_fontsize") || "21", 10);
  let theme = localStorage.getItem("dum_app_theme") || "light";
  let bookmarks = JSON.parse(localStorage.getItem("dum_app_bookmarks") || "[]");

  // DOM References
  const sideDrawer = document.getElementById("sideDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const backBtn = document.getElementById("backBtn");
  const topbarTitle = document.getElementById("topbarTitle");
  const bookmarkTopBtn = document.getElementById("bookmarkTopBtn");
  const bookmarkTopIcon = document.getElementById("bookmarkTopIcon");
  const langSelectTop = document.getElementById("langSelectTop");
  const toastEl = document.getElementById("toast");

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || (I18N["ur"] && I18N["ur"][key]) || key;
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.remove("show"), 2300);
  }

  function normalizeText(str) {
    return (str || "")
      .replace(/[ً-ٰٟۖ-ۭ]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/[ىيئ]/g, "ی")
      .replace(/ك/g, "ک")
      .replace(/[ةۀ]/g, "ہ")
      .replace(/ؤ/g, "و")
      .toLowerCase();
  }

  function stripDiacritics(html) {
    return html.replace(/[ً-ٰٟۖ-ۭ]/g, "");
  }

  // Apply Language & RTL/LTR Direction
  function applyLanguage(lang) {
    if (!I18N[lang]) lang = "ur";
    currentLang = lang;
    localStorage.setItem("dum_lang", lang);

    const dict = I18N[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = dict.dir || "rtl";
    document.body.className = "lang-" + lang;
    langSelectTop.value = lang;

    document.querySelectorAll("#drawerLangPills .lang-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const k = el.getAttribute("data-i18n-placeholder");
      if (dict[k]) el.setAttribute("placeholder", dict[k]);
    });

    updateTopbarTitle();
    renderHome();
    if (currentView === "treeView") renderTree();
    if (currentView === "readerView") renderArticle(currentArticleId, false);
    if (currentView === "changesView") renderChanges();
    if (currentView === "sourcesView") renderSources();
    if (currentView === "favView") renderFavorites();
  }

  function applyThemeAndFont() {
    document.documentElement.style.setProperty("--reader-font-size", fontSize + "px");
    document.body.setAttribute("data-theme", theme);
    document.getElementById("drawerBmBadge").textContent = bookmarks.length;
    document.getElementById("homeFavCount").textContent = bookmarks.length;
  }

  function updateTopbarTitle() {
    if (currentView === "homeView") {
      topbarTitle.textContent = t("app_name");
      backBtn.classList.add("hidden");
      bookmarkTopBtn.classList.add("hidden");
    } else {
      backBtn.classList.remove("hidden");
      if (currentView === "readerView") {
        topbarTitle.textContent = t("aqeedah_edition").split("•")[0].trim();
        bookmarkTopBtn.classList.remove("hidden");
        const isBm = bookmarks.includes(currentArticleId);
        bookmarkTopIcon.src = isBm ? "assets/icon_bookmark.svg" : "assets/icon_bookmark_o.svg";
      } else {
        bookmarkTopBtn.classList.add("hidden");
        const titleMap = {
          treeView: t("nav_browse"),
          searchView: t("nav_search"),
          changesView: t("nav_changes"),
          sourcesView: t("nav_sources"),
          favView: t("nav_fav"),
          aboutView: t("nav_about"),
        };
        topbarTitle.textContent = titleMap[currentView] || t("app_name");
      }
    }
  }

  function navigateTo(viewId, pushHistory = true) {
    if (pushHistory && currentView !== viewId) {
      viewHistory.push(viewId);
    }
    currentView = viewId;
    document.querySelectorAll(".page-view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === viewId);
    });
    document.querySelectorAll(".drawer-item").forEach((item) => {
      item.classList.toggle("active", item.dataset.view === viewId);
    });

    if (viewId === "treeView") renderTree();
    if (viewId === "changesView") renderChanges();
    if (viewId === "sourcesView") renderSources();
    if (viewId === "favView") renderFavorites();

    updateTopbarTitle();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    if (viewHistory.length > 1) {
      viewHistory.pop();
      const prev = viewHistory[viewHistory.length - 1];
      navigateTo(prev, false);
    } else {
      navigateTo("homeView", false);
    }
  }

  // Drawer Controls
  function openDrawer() {
    sideDrawer.classList.add("open");
    drawerBackdrop.classList.add("open");
  }
  function closeDrawer() {
    sideDrawer.classList.remove("open");
    drawerBackdrop.classList.remove("open");
  }

  // Render Home Screen
  function renderHome() {
    document.getElementById("statParts").textContent = DATA.meta.total_parts;
    document.getElementById("statArticles").textContent = DATA.meta.total_articles;
    document.getElementById("statChanges").textContent = DATA.meta.total_changes;
    document.getElementById("homeFavCount").textContent = bookmarks.length;

    const listEl = document.getElementById("homePartsList");
    listEl.innerHTML = DATA.parts
      .map(
        (part) => `
      <button class="hp-part-row" data-part-id="${part.id}">
        <span class="hp-part-row-title">${part.title}</span>
        <span class="hp-part-row-count">${part.articles.length}</span>
      </button>
    `
      )
      .join("");

    listEl.querySelectorAll(".hp-part-row").forEach((btn) => {
      btn.onclick = () => {
        const part = DATA.parts.find((p) => p.id === btn.dataset.partId);
        if (part && part.articles.length > 0) {
          openArticle(part.articles[0].id);
        }
      };
    });
  }

  // Render Tree Browser (الموسوعة العقدية Tree Structure)
  function renderTree() {
    const container = document.getElementById("treeContainer");
    container.innerHTML = "";

    DATA.parts.forEach((part, idx) => {
      const filteredArts = part.articles.filter(
        (a) => badgeFilter === "all" || a.badge === badgeFilter
      );
      if (filteredArts.length === 0) return;

      const node = document.createElement("div");
      const hasCurrent = filteredArts.some((a) => a.id === currentArticleId);
      node.className = "tree-node" + (hasCurrent || idx === 0 ? " open" : "");

      const folderBtn = document.createElement("button");
      folderBtn.className = "tree-folder-btn";
      folderBtn.innerHTML = `
        <span class="folder-left">
          <img class="folder-ico" src="assets/${node.classList.contains("open") ? "openFolder.svg" : "closeFolder.svg"}" alt="" />
          <span>${part.title}</span>
        </span>
        <span class="hp-part-row-count">${filteredArts.length}</span>
      `;
      folderBtn.onclick = () => {
        node.classList.toggle("open");
        const ico = folderBtn.querySelector(".folder-ico");
        ico.src = node.classList.contains("open") ? "assets/openFolder.svg" : "assets/closeFolder.svg";
      };

      const childrenDiv = document.createElement("div");
      childrenDiv.className = "tree-children";

      filteredArts.forEach((art) => {
        const leafBtn = document.createElement("button");
        leafBtn.className = "tree-leaf-btn";
        const badgeHtml = art.badge
          ? `<span class="status-badge badge-${art.badge}">${art.badge}</span>`
          : "";
        leafBtn.innerHTML = `<span>${art.title}</span>${badgeHtml}`;
        leafBtn.onclick = () => openArticle(art.id);
        childrenDiv.appendChild(leafBtn);
      });

      node.appendChild(folderBtn);
      node.appendChild(childrenDiv);
      container.appendChild(node);
    });
  }

  // Reader Mode Filter
  function isSubsectionVisible(kind) {
    if (readerMode === "mufassal") return true;
    if (readerMode === "mukhtasar") {
      return ["tarjuma", "taqreer", "tanbih", "subitem"].includes(kind);
    }
    if (readerMode === "matn") {
      return ["tarjuma", "subitem"].includes(kind);
    }
    return true;
  }

  // Open & Render Article
  function openArticle(artId) {
    currentArticleId = artId;
    navigateTo("readerView", true);
    renderArticle(artId);
  }

  function renderArticle(artId) {
    const entry = articleById[artId];
    if (!entry) return;
    const { part, art } = entry;
    updateTopbarTitle();

    let html = "";

    // Show subtle multilingual notice if user selected non-Arabic/Urdu UI language
    const noticeText = t("lang_notice");
    if (noticeText) {
      html += `<div class="lang-notice-banner">${noticeText}</div>`;
    }

    html += `<div class="article-part-crumb">${part.title}</div>`;
    const badgeHtml = art.badge
      ? ` <span class="status-badge badge-${art.badge}">${art.badge}</span>`
      : "";
    html += `<h2 class="article-main-heading">${art.title}${badgeHtml}</h2>`;

    if (part.intro_html && part.articles[0].id === art.id) {
      html += `<div class="part-intro">${part.intro_html}</div>`;
    }
    if (art.lead_html) {
      html += `<div class="article-lead">${art.lead_html}</div>`;
    }

    art.subsections
      .filter((s) => isSubsectionVisible(s.kind))
      .forEach((sub) => {
        html += `
          <div class="section-block sec-${sub.kind}">
            <h3>${sub.title}</h3>
            ${sub.html}
          </div>
        `;
      });

    if (!showTashkeel) {
      html = stripDiacritics(html);
    }

    const wrap = document.getElementById("articleBodyWrap");
    wrap.innerHTML = html;

    // Update Floating Prev/Next Buttons
    const idx = flatArticles.findIndex((x) => x.art.id === art.id);
    const prevBtn = document.getElementById("prevArticleBtn");
    const nextBtn = document.getElementById("nextArticleBtn");
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= flatArticles.length - 1;
    prevBtn.onclick = () => {
      if (idx > 0) openArticle(flatArticles[idx - 1].art.id);
    };
    nextBtn.onclick = () => {
      if (idx < flatArticles.length - 1) openArticle(flatArticles[idx + 1].art.id);
    };
  }

  // Advanced Search
  function executeAdvancedSearch() {
    const rawQuery = document.getElementById("advSearchInput").value.trim();
    const inTitle = document.getElementById("chkInTitle").checked;
    const inBody = document.getElementById("chkInBody").checked;
    const matchType = document.getElementById("searchMatchType").value;
    const excludeRaw = document.getElementById("excludeWordsInput").value.trim();

    const listEl = document.getElementById("searchResultsList");
    const countEl = document.getElementById("searchResultsCount");

    if (!rawQuery) {
      countEl.textContent = "0";
      listEl.innerHTML = "";
      return;
    }

    const normQuery = normalizeText(rawQuery);
    const tokens = normQuery.split(/\s+/).filter(Boolean);
    const excludeTokens = excludeRaw ? normalizeText(excludeRaw).split(/\s+/).filter(Boolean) : [];

    const hits = [];
    flatArticles.forEach(({ part, art }) => {
      const targetStr = normalizeText(
        (inTitle ? art.title + " " + part.title + " " : "") +
        (inBody ? art.search_text : "")
      );

      if (excludeTokens.some((ex) => targetStr.includes(ex))) return;

      let matched = false;
      if (matchType === "exact") {
        matched = targetStr.includes(normQuery);
      } else if (matchType === "any") {
        matched = tokens.some((tok) => targetStr.includes(tok));
      } else {
        matched = tokens.every((tok) => targetStr.includes(tok));
      }

      if (matched) {
        const idx = targetStr.indexOf(tokens[0]);
        const start = Math.max(0, idx - 70);
        const end = Math.min(art.search_text.length, idx + rawQuery.length + 130);
        let snippet = art.search_text.slice(start, end);
        const esc = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        snippet = snippet.replace(new RegExp(esc, "gi"), (m) => `<mark>${m}</mark>`);
        hits.push({ part, art, snippet });
      }
    });

    countEl.textContent = `${hits.length} / ${DATA.meta.total_articles}`;
    if (hits.length === 0) {
      listEl.innerHTML = `<div class="section-card">${t("no_results")}</div>`;
      return;
    }

    listEl.innerHTML = hits
      .slice(0, 60)
      .map(
        (h) => `
      <div class="result-item" data-art-id="${h.art.id}">
        <div class="article-part-crumb">${h.part.title}</div>
        <h4>${h.art.title} ${h.art.badge ? `<span class="status-badge badge-${h.art.badge}">${h.art.badge}</span>` : ""}</h4>
        <p>... ${h.snippet} ...</p>
      </div>
    `
      )
      .join("");

    listEl.querySelectorAll(".result-item").forEach((el) => {
      el.onclick = () => openArticle(el.dataset.artId);
    });
  }

  // Render Al-Aqaid Al-Mukhalifa Table
  function renderChanges() {
    const rows = DATA.changes.filter(
      (r) => changeFilter === "all" || r.badge === changeFilter
    );
    const bodyRows = rows
      .map((r) => {
        const m = r.num.match(/^([۰-۹٠-٩0-9]+)/);
        const normNum = m
          ? m[1].replace(/[۰-۹٠-٩]/g, (d) => "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(d) % 10)
          : "";
        const target = articleByNum[normNum];
        const numCell = target
          ? `<span class="jump-link" data-jump="${target.art.id}">${r.num}</span>`
          : r.num;
        return `
        <tr>
          <td>${numCell}</td>
          <td dir="rtl" lang="ar" class="arabic-quote">${r.nasafi}</td>
          <td><span class="status-badge badge-${r.badge}">${r.hukm}</span></td>
          <td>${r.wajh}</td>
          <td>${r.aqeeda}</td>
          <td>${r.sources}</td>
        </tr>
      `;
      })
      .join("");

    const container = document.getElementById("changesTableContainer");
    container.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>متنِ نسفیؒ</th>
            <th>حکم</th>
            <th>وجہِ فرق</th>
            <th>مہدوی عقیدہ</th>
            <th>مآخذ</th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    `;
    container.querySelectorAll(".jump-link").forEach((el) => {
      el.onclick = () => openArticle(el.dataset.jump);
    });
  }

  // Render Sources
  function renderSources() {
    const container = document.getElementById("sourcesListContainer");
    container.innerHTML = DATA.sources
      .map(
        (g) => `
      <div style="margin-bottom:16px;">
        <h3 style="color:var(--ion-color-primary);margin-bottom:6px;">${g.file}</h3>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>الکتاب</th>
                <th>المسار</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              ${g.rows
                .map(
                  (r) => `
                <tr>
                  <td><strong>${r.book}</strong></td>
                  <td><code dir="ltr">${r.path}</code></td>
                  <td>${r.status}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `
      )
      .join("");
  }

  // Render Favorites
  function renderFavorites() {
    const container = document.getElementById("favListContainer");
    if (bookmarks.length === 0) {
      container.innerHTML = `<div class="section-card">${t("no_favs")}</div>`;
      return;
    }
    container.innerHTML = bookmarks
      .map((id) => {
        const entry = articleById[id];
        if (!entry) return "";
        return `
        <div class="result-item" data-art-id="${entry.art.id}">
          <div class="article-part-crumb">${entry.part.title}</div>
          <h4>${entry.art.title}</h4>
        </div>
      `;
      })
      .join("");

    container.querySelectorAll(".result-item").forEach((el) => {
      el.onclick = () => openArticle(el.dataset.artId);
    });
  }

  // Event Wiring
  document.getElementById("openDrawerBtn").onclick = openDrawer;
  document.getElementById("closeDrawerBtn").onclick = closeDrawer;
  drawerBackdrop.onclick = closeDrawer;
  backBtn.onclick = goBack;

  langSelectTop.onchange = (e) => applyLanguage(e.target.value);
  document.querySelectorAll("#drawerLangPills .lang-pill").forEach((btn) => {
    btn.onclick = () => {
      applyLanguage(btn.dataset.lang);
      closeDrawer();
    };
  });

  document.querySelectorAll(".drawer-item").forEach((btn) => {
    btn.onclick = () => {
      closeDrawer();
      navigateTo(btn.dataset.view, true);
    };
  });

  // Home Tiles & Quick Actions
  document.querySelectorAll("[data-action]").forEach((btn) => {
    btn.onclick = () => {
      const act = btn.dataset.action;
      if (act === "browse") navigateTo("treeView", true);
      if (act === "search") navigateTo("searchView", true);
      if (act === "start_dafa1") openArticle(articleByNum["1"]?.art.id || flatArticles[0].art.id);
      if (act === "changes") navigateTo("changesView", true);
      if (act === "sources") navigateTo("sourcesView", true);
      if (act === "fav") navigateTo("favView", true);
    };
  });

  document.getElementById("homeSearchForm").onsubmit = (e) => {
    e.preventDefault();
    const q = document.getElementById("homeSearchInput").value.trim();
    document.getElementById("advSearchInput").value = q;
    navigateTo("searchView", true);
    executeAdvancedSearch();
  };

  document.getElementById("homeAdvSearchBtn").onclick = () => {
    const q = document.getElementById("homeSearchInput").value.trim();
    document.getElementById("advSearchInput").value = q;
    navigateTo("searchView", true);
    if (q) executeAdvancedSearch();
  };

  // Tree Controls
  document.getElementById("openAllTreeBtn").onclick = () => {
    document.querySelectorAll("#treeContainer .tree-node").forEach((n) => {
      n.classList.add("open");
      const ico = n.querySelector(".folder-ico");
      if (ico) ico.src = "assets/openFolder.svg";
    });
  };
  document.getElementById("closeAllTreeBtn").onclick = () => {
    document.querySelectorAll("#treeContainer .tree-node").forEach((n) => {
      n.classList.remove("open");
      const ico = n.querySelector(".folder-ico");
      if (ico) ico.src = "assets/closeFolder.svg";
    });
  };

  document.querySelectorAll("#treeBadgeFilters .filter-chip").forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll("#treeBadgeFilters .filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      badgeFilter = chip.dataset.badge;
      renderTree();
    };
  });

  document.querySelectorAll("#changesFilterBar .filter-chip").forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll("#changesFilterBar .filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      changeFilter = chip.dataset.chg;
      renderChanges();
    };
  });

  // Reader Modes & Bottom Toolbar
  document.querySelectorAll(".mode-pill").forEach((pill) => {
    pill.onclick = () => {
      document.querySelectorAll(".mode-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      readerMode = pill.dataset.mode;
      renderArticle(currentArticleId);
    };
  });

  document.getElementById("toolFontPlus").onclick = () => {
    fontSize = Math.min(34, fontSize + 2);
    localStorage.setItem("dum_app_fontsize", fontSize);
    applyThemeAndFont();
  };
  document.getElementById("toolFontReset").onclick = () => {
    fontSize = 21;
    localStorage.setItem("dum_app_fontsize", fontSize);
    applyThemeAndFont();
  };
  document.getElementById("toolFontMinus").onclick = () => {
    fontSize = Math.max(15, fontSize - 2);
    localStorage.setItem("dum_app_fontsize", fontSize);
    applyThemeAndFont();
  };
  document.getElementById("toolTashkeel").onclick = () => {
    showTashkeel = !showTashkeel;
    renderArticle(currentArticleId);
  };
  document.getElementById("toolNight").onclick = () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("dum_app_theme", theme);
    applyThemeAndFont();
  };

  function getArticleShareText() {
    const entry = articleById[currentArticleId];
    if (!entry) return "";
    const tmp = document.createElement("div");
    tmp.innerHTML = entry.art.lead_html;
    return `${entry.art.title}
${tmp.textContent.trim()}

[${DATA.meta.book_title} — ${entry.part.title} | دار المعارف المهدوية]`;
  }

  document.getElementById("toolCopy").onclick = () => {
    const txt = getArticleShareText();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(txt).then(() => showToast(t("toast_copied")));
    }
  };

  document.getElementById("toolShare").onclick = () => {
    const txt = getArticleShareText();
    if (window.plugins && window.plugins.socialsharing) {
      window.plugins.socialsharing.share(txt);
    } else if (navigator.share) {
      navigator.share({ title: t("app_name"), text: txt });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(txt).then(() => showToast(t("toast_copied")));
    }
  };

  document.getElementById("shareAppBtn").onclick = () => {
    const shareMsg = `${t("app_name")} — ${t("aqeedah_edition")}`;
    if (window.plugins && window.plugins.socialsharing) {
      window.plugins.socialsharing.share(shareMsg);
    } else if (navigator.share) {
      navigator.share({ title: t("app_name"), text: shareMsg });
    } else {
      showToast(shareMsg);
    }
  };

  bookmarkTopBtn.onclick = () => {
    if (!currentArticleId) return;
    if (bookmarks.includes(currentArticleId)) {
      bookmarks = bookmarks.filter((id) => id !== currentArticleId);
      showToast(t("toast_bm_removed"));
    } else {
      bookmarks.push(currentArticleId);
      showToast(t("toast_bm_added"));
    }
    localStorage.setItem("dum_app_bookmarks", JSON.stringify(bookmarks));
    applyThemeAndFont();
    updateTopbarTitle();
  };

  // Search Inputs
  document.getElementById("advSearchGoBtn").onclick = executeAdvancedSearch;
  document.getElementById("advSearchInput").addEventListener("input", executeAdvancedSearch);
  document.getElementById("chkInTitle").onchange = executeAdvancedSearch;
  document.getElementById("chkInBody").onchange = executeAdvancedSearch;
  document.getElementById("searchMatchType").onchange = executeAdvancedSearch;
  document.getElementById("excludeWordsInput").addEventListener("input", executeAdvancedSearch);

  // Android Hardware Back Button Support (Cordova)
  document.addEventListener("deviceready", () => {
    document.addEventListener("backbutton", (e) => {
      e.preventDefault();
      if (sideDrawer.classList.contains("open")) {
        closeDrawer();
      } else if (currentView !== "homeView") {
        goBack();
      } else if (navigator.app && navigator.app.exitApp) {
        navigator.app.exitApp();
      }
    }, false);
  }, false);

  // Initial Boot
  applyThemeAndFont();
  applyLanguage(currentLang);
  navigateTo("homeView", false);
})();
