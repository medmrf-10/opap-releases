(() => {
  const REPO_API = 'https://api.github.com/repos/medmrf-10/opap-releases/releases?per_page=100';
  const CACHE_KEY = 'opap_store_latest_cache_v6';

  const APP_CATALOG = {
    musicop: {
      order: 1,
      title: 'مشغّل الصوتيات',
      icon: 'icons/musicop.svg',
      accent: '#10b981',
      glow: 'rgba(16, 185, 129, 0.34)'
    },
    videoop: {
      order: 2,
      title: 'مشغّل الفيديو',
      icon: 'icons/videoop.svg',
      accent: '#3b82f6',
      glow: 'rgba(59, 130, 246, 0.34)'
    },
    galleryop: {
      order: 3,
      title: 'معرض الصور',
      icon: 'icons/galleryop.svg',
      accent: '#a855f7',
      glow: 'rgba(168, 85, 247, 0.34)'
    },
    pdfop: {
      order: 4,
      title: 'قارئ PDF',
      icon: 'icons/pdfop.svg',
      accent: '#f43f5e',
      glow: 'rgba(244, 63, 94, 0.34)'
    },
    markop: {
      order: 5,
      title: 'قارئ النصوص',
      icon: 'icons/markop.svg',
      accent: '#06b6d4',
      glow: 'rgba(6, 182, 212, 0.34)'
    },
    fileop: {
      order: 6,
      title: 'الملفات',
      icon: 'icons/fileop.svg',
      accent: '#f59e0b',
      glow: 'rgba(245, 158, 11, 0.34)'
    },
    agentop: {
      order: 7,
      title: 'الوكيل',
      icon: 'icons/agentop.svg',
      accent: '#7c3aed',
      glow: 'rgba(124, 58, 237, 0.32)'
    },
    cutop: {
      order: 8,
      title: 'مونتاج',
      icon: 'icons/cutop.svg',
      accent: '#e11d48',
      glow: 'rgba(225, 29, 72, 0.32)'
    },
    dailyop: {
      order: 9,
      title: 'يومياتي',
      icon: 'icons/dailyop.svg',
      accent: '#0d9488',
      glow: 'rgba(13, 148, 136, 0.34)'
    },
    translatop: {
      order: 10,
      title: 'المترجم',
      icon: 'icons/translatop.svg',
      accent: '#0284c7',
      glow: 'rgba(2, 132, 199, 0.34)'
    },
    alarmop: {
      order: 11,
      title: 'المنبّه',
      icon: 'icons/alarmop.svg',
      accent: '#ea580c',
      glow: 'rgba(234, 88, 12, 0.34)'
    },
    systemop: {
      order: 12,
      title: 'أدوات النظام',
      icon: 'icons/systemop.svg',
      accent: '#4f46e5',
      glow: 'rgba(79, 70, 229, 0.34)'
    },
    cleanop: {
      order: 13,
      title: 'منظّف التطبيقات',
      icon: 'icons/cleanop.svg',
      accent: '#059669',
      glow: 'rgba(5, 150, 105, 0.34)'
    },
    calendarop: {
      order: 14,
      title: 'التقويم',
      icon: 'icons/calendarop.svg',
      accent: '#0f766e',
      glow: 'rgba(15, 118, 110, 0.34)'
    }
  };

  let is32BitDevice = /armv7|armv8l|armeabi|i686|x86$/i.test(
    `${navigator.platform || ''} ${navigator.userAgent || ''}`
  );
  let lastCatalog = null;
  let lastRenderedSignature = '';
  const activeDownloadLocks = new Map();

  if (navigator.userAgentData?.getHighEntropyValues) {
    navigator.userAgentData
      .getHighEntropyValues(['architecture', 'bitness'])
      .then((ua) => {
        if (ua.bitness === '32' && !is32BitDevice) {
          is32BitDevice = true;
          if (lastCatalog) renderApps(lastCatalog);
        }
      })
      .catch(() => {});
  }

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  // Theme initialization (Obsidian Dark default)
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('opap_theme');
  const setTheme = (mode) => {
    root.setAttribute('data-theme', mode);
    localStorage.setItem('opap_theme', mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#000000' : '#f1f5f4');
    if (themeBtn) {
      const label = mode === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن';
      themeBtn.setAttribute('aria-label', label);
      themeBtn.setAttribute('title', label);
    }
  };
  setTheme(savedTheme || 'dark');

  themeBtn?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next);
  });

  // Toast helper
  let toastTimer = null;
  const showToast = (msg, duration = 3000) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  };

  // Share Store button
  document.getElementById('share-store')?.addEventListener('click', async () => {
    const shareData = {
      title: 'متجر opap',
      text: 'حمّل تطبيقات منظومة opap الـ 14 لأندرويد:',
      url: 'https://medmrf-10.github.io/opap-releases/'
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText('https://medmrf-10.github.io/opap-releases/');
      showToast('تم نسخ رابط المتجر للمشاركة');
    } catch (_) {
      showToast('https://medmrf-10.github.io/opap-releases/');
    }
  });

  // WebAPK Native Install Flow
  const installSheet = document.getElementById('install-sheet');
  const installGuide = document.getElementById('install-guide');
  const headerInstallBtn = document.getElementById('header-install-btn');
  const sheetInstallBtn = document.getElementById('sheet-install-btn');
  const sheetDismissBtn = document.getElementById('sheet-dismiss-btn');

  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  let pendingUserInstallClick = false;

  const openInstallSheet = () => {
    if (isStandalone() || !installSheet) return;
    installSheet.classList.add('visible');
    if (headerInstallBtn) headerInstallBtn.classList.remove('hidden');
  };

  const closeInstallSheet = (rememberDismiss = false) => {
    if (!installSheet) return;
    installSheet.classList.remove('visible');
    if (rememberDismiss) sessionStorage.setItem('opap_install_dismissed', '1');
  };

  const fireNativeWebApkInstall = async () => {
    const promptEvent = window.__opapDeferredPrompt;
    if (!promptEvent) return false;
    window.__opapDeferredPrompt = null;
    pendingUserInstallClick = false;
    if (installGuide) installGuide.classList.remove('open');

    promptEvent.prompt();
    try {
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') {
        showToast('جارٍ تثبيت متجر opap على هاتفك…');
        closeInstallSheet(true);
        if (headerInstallBtn) headerInstallBtn.classList.add('hidden');
      }
    } catch (_) {}
    return true;
  };

  const onInstallReady = () => {
    if (isStandalone()) return;
    if (headerInstallBtn) headerInstallBtn.classList.remove('hidden');
    if (sheetInstallBtn) sheetInstallBtn.textContent = 'تثبيت المتجر الآن';
    if (installGuide) installGuide.classList.remove('open');
    if (pendingUserInstallClick) fireNativeWebApkInstall();
  };

  window.addEventListener('opap-install-ready', onInstallReady);
  if (window.__opapDeferredPrompt) onInstallReady();

  const triggerInstallFlow = async () => {
    if (await fireNativeWebApkInstall()) return;
    if (isIOS()) {
      if (installGuide) {
        installGuide.innerHTML = 'على iPhone/iPad: اضغط زر <strong>المشاركة</strong> أسفل Safari ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.';
        installGuide.classList.add('open');
        openInstallSheet();
      }
      return;
    }
    pendingUserInstallClick = true;
    showToast('جارٍ تجهيز التثبيت…', 1800);
    setTimeout(() => {
      if (!pendingUserInstallClick) return;
      pendingUserInstallClick = false;
      if (sheetInstallBtn) sheetInstallBtn.textContent = 'حسناً';
      if (installGuide) {
        installGuide.innerHTML =
          'اضغط قائمة <strong>المتصفح (⋮)</strong> في الأعلى ثم اختر <strong>تثبيت التطبيق (Install app)</strong> ليُثبّت المتجر بأيقونته المستقلة على شاشتك.';
        installGuide.classList.add('open');
        openInstallSheet();
      }
    }, 1400);
  };

  window.addEventListener('appinstalled', () => {
    window.__opapDeferredPrompt = null;
    pendingUserInstallClick = false;
    closeInstallSheet(true);
    if (headerInstallBtn) headerInstallBtn.classList.add('hidden');
    showToast('تم تثبيت متجر opap بنجاح!');
  });

  headerInstallBtn?.addEventListener('click', triggerInstallFlow);
  sheetInstallBtn?.addEventListener('click', () => {
    if (window.__opapDeferredPrompt) fireNativeWebApkInstall();
    else closeInstallSheet(true);
  });
  sheetDismissBtn?.addEventListener('click', () => closeInstallSheet(true));

  if (!isStandalone()) {
    setTimeout(() => {
      if (!isStandalone() && headerInstallBtn) headerInstallBtn.classList.remove('hidden');
    }, 900);
  }

  // Utilities
  const escapeHtml = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const formatMB = (bytes) => {
    if (!bytes || bytes <= 0) return '';
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const compareSemVer = (a, b) => {
    const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  };

  const extractShaMap = (body) => {
    const map = {};
    if (!body) return map;
    const re = /([a-fA-F0-9]{64}).*?([A-Za-z0-9._-]+\.(?:apk|opap-patch))|([A-Za-z0-9._-]+\.(?:apk|opap-patch)).*?([a-fA-F0-9]{64})/;
    for (const line of String(body).split('\n')) {
      const m = line.match(re);
      if (m) {
        if (m[1] && m[2]) map[m[2]] = m[1].toLowerCase();
        else if (m[3] && m[4]) map[m[3]] = m[4].toLowerCase();
      }
    }
    return map;
  };

  const extractWhatsNew = (body) => {
    if (!body) return [];
    const out = [];
    for (const rawLine of String(body).split('\n')) {
      const s = rawLine.trim();
      if (s.startsWith('- ') || s.startsWith('* ') || s.startsWith('• ')) {
        const clean = s.slice(2).replace(/\*\*|`/g, '').trim();
        if (!clean || /sha|\.apk|\.opap-patch/i.test(clean)) continue;
        out.push(clean.slice(0, 150));
        if (out.length >= 4) break;
      }
    }
    return out;
  };

  const parseGitHubReleases = (releases) => {
    const apps = {};
    for (const rel of releases) {
      if (!rel || rel.draft) continue;
      const tag = rel.tag_name || '';
      const match = tag.match(/^([a-z0-9_-]+)-v([0-9]+\.[0-9]+\.[0-9]+.*)$/i);
      if (!match) continue;
      const appKey = match[1].toLowerCase();
      if (!APP_CATALOG[appKey]) continue;
      const version = match[2];
      const prev = apps[appKey];
      if (!prev || compareSemVer(version, prev.version) > 0) {
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const shaMap = extractShaMap(rel.body);
        const pick = (pred) => {
          const a = assets.find((x) => pred(x.name || ''));
          return a
            ? { name: a.name, url: a.browser_download_url, size: a.size || 0, sha256: shaMap[a.name] || '' }
            : null;
        };
        const arm64 = pick((n) => /arm64.*\.apk$/i.test(n));
        const universal = pick((n) => /universal.*\.apk$/i.test(n));
        const deltaArm64 = pick((n) => /arm64.*\.opap-patch$/i.test(n));
        const savings =
          arm64 && deltaArm64 && arm64.size > 0 && deltaArm64.size > 0
            ? Math.round((1 - deltaArm64.size / arm64.size) * 100)
            : null;
        apps[appKey] = {
          version,
          tag,
          publishedAt: rel.published_at || '',
          arm64,
          universal,
          deltaArm64,
          deltaSavingsPct: savings,
          whatsNew: extractWhatsNew(rel.body)
        };
      }
    }
    return apps;
  };

  const mergeCatalogs = (base, incoming) => {
    const merged = { ...(base || {}) };
    for (const [k, v] of Object.entries(incoming || {})) {
      if (!APP_CATALOG[k] || !v) continue;
      const cur = merged[k];
      if (!cur || compareSemVer(v.version, cur.version) > 0) {
        merged[k] = v;
      } else if (compareSemVer(v.version, cur.version) === 0) {
        merged[k] = {
          ...cur,
          whatsNew: (v.whatsNew && v.whatsNew.length) ? v.whatsNew : cur.whatsNew,
          arm64: v.arm64 || cur.arm64,
          universal: v.universal || cur.universal,
          deltaArm64: v.deltaArm64 || cur.deltaArm64,
          deltaSavingsPct: v.deltaSavingsPct ?? cur.deltaSavingsPct
        };
      }
    }
    return merged;
  };

  const renderApps = (appsByKey) => {
    lastCatalog = appsByKey;
    const grid = document.getElementById('apps-grid');
    const metaEl = document.getElementById('catalog-meta');
    if (!grid) return;

    const keys = Object.keys(APP_CATALOG).sort((a, b) => APP_CATALOG[a].order - APP_CATALOG[b].order);
    const items = keys.map((key) => {
      const meta = APP_CATALOG[key];
      const rel = appsByKey[key] || null;
      const chosen = rel
        ? (is32BitDevice ? rel.universal || rel.arm64 : rel.arm64 || rel.universal)
        : null;
      return { key, meta, rel, chosen };
    });

    const sig = JSON.stringify(
      items.map((x) => [x.key, x.rel?.version || null, x.chosen?.url || null, x.rel?.deltaSavingsPct || null])
    );
    if (sig === lastRenderedSignature && grid.querySelector('.app-card')) return;
    lastRenderedSignature = sig;

    if (metaEl) {
      const readyCount = items.filter((x) => x.chosen).length;
      metaEl.textContent = `${readyCount} / ${items.length} جاهز (${is32BitDevice ? 'universal' : 'arm64-v8a'})`;
    }

    grid.innerHTML = '';

    for (const { key, meta, rel, chosen } of items) {
      const card = document.createElement('article');
      card.className = chosen ? 'app-card' : 'app-card card-coming-soon';
      card.id = `card-${key}`;
      card.style.setProperty('--icon-glow', meta.glow);
      card.style.setProperty('--card-accent', meta.accent);

      if (!chosen) {
        card.innerHTML = `
          <span class="app-icon-shell">
            <img class="app-icon" src="${meta.icon}" alt="" width="72" height="72" decoding="async" />
          </span>
          <h2 class="app-name">${escapeHtml(meta.title)}</h2>
        `;
        grid.appendChild(card);
        continue;
      }

      const sizeLabel = formatMB(chosen.size);
      const deltaBadge =
        rel.deltaSavingsPct != null && rel.deltaSavingsPct > 0
          ? `<span class="badge-delta">⚡ دلتا -${rel.deltaSavingsPct}%</span>`
          : '';
      const sha = chosen.sha256 || '';
      const whatsNewHtml = (rel.whatsNew && rel.whatsNew.length)
        ? `<ul class="whats-new-list">${rel.whatsNew.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`
        : '';
      const shaHtml = sha
        ? `<div class="sha-row"><code class="sha-code" title="${escapeHtml(sha)}">SHA-256: ${escapeHtml(sha.slice(0, 16))}…</code><button class="btn-copy-sha" type="button" data-sha="${escapeHtml(sha)}">نسخ</button></div>`
        : '';

      card.innerHTML = `
        <div class="card-head">
          <span class="app-icon-shell">
            <img class="app-icon" src="${meta.icon}" alt="" width="72" height="72" decoding="async" />
          </span>
          <div>
            <h2 class="app-name">${escapeHtml(meta.title)}</h2>
            <div class="badges-row">
              <span class="badge-ver">v${escapeHtml(rel.version)}</span>
              ${sizeLabel ? `<span class="badge-size">${escapeHtml(sizeLabel)}</span>` : ''}
              ${deltaBadge}
            </div>
          </div>
        </div>
        <a id="download-${key}" class="btn-download" href="${escapeHtml(chosen.url)}" download aria-label="تنزيل ${escapeHtml(meta.title)} الإصدار ${escapeHtml(rel.version)}">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><rect x="4" y="18" width="16" height="3" rx="1"/></svg>
          <span>تنزيل APK</span>
        </a>
        ${(whatsNewHtml || shaHtml) ? `
          <details class="card-details">
            <summary>
              <span>ما الجديد والتحقق</span>
              <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </summary>
            ${whatsNewHtml}
            ${shaHtml}
          </details>
        ` : ''}
      `;

      const link = card.querySelector(`#download-${key}`);
      link?.addEventListener('click', (e) => {
        if (navigator.onLine === false) {
          e.preventDefault();
          showToast('لا يوجد اتصال بالإنترنت حالياً — اتصل بالشبكة للتنزيل');
          return;
        }
        const now = Date.now();
        const lockedUntil = activeDownloadLocks.get(key) || 0;
        if (now < lockedUntil) {
          e.preventDefault();
          showToast(`تنزيل «${meta.title}» جارٍ بالفعل…`);
          return;
        }
        activeDownloadLocks.set(key, now + 2200);
        card.classList.add('is-downloading');
        setTimeout(() => card.classList.remove('is-downloading'), 2400);
        showToast(`بدأ تنزيل «${meta.title} v${rel.version}»`, 3200);
      });

      const copyBtn = card.querySelector('.btn-copy-sha');
      copyBtn?.addEventListener('click', async () => {
        const hash = copyBtn.getAttribute('data-sha') || '';
        if (!hash) return;
        try {
          await navigator.clipboard.writeText(hash);
          showToast(`تم نسخ SHA-256 لـ ${meta.title}`);
        } catch (_) {
          showToast(hash.slice(0, 24));
        }
      });

      grid.appendChild(card);
    }
  };

  const loadCatalog = async () => {
    let state = {};

    // 0. Instant localStorage cache
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && typeof cached === 'object') {
        state = mergeCatalogs(state, cached);
        if (Object.keys(state).length) renderApps(state);
      }
    } catch (_) {}

    const commit = (incoming) => {
      state = mergeCatalogs(state, incoming);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(state));
      } catch (_) {}
      renderApps(state);
    };

    // 1. Primary ultra-fast compact index: docs/latest.json (~2.5 KB gzipped)
    let latestOk = false;
    try {
      const res = await fetch(`./latest.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const payload = await res.json();
        if (payload && payload.apps) {
          commit(payload.apps);
          latestOk = true;
        }
      }
    } catch (_) {}

    // 2. Fallback static releases.json only if latest.json failed
    if (!latestOk) {
      try {
        const res = await fetch(`./releases.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          commit(parseGitHubReleases(await res.json()));
        }
      } catch (_) {}
    }

    // 3. Background live check against GitHub Releases API for zero-delay new releases
    try {
      const res = await fetch(REPO_API, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (res.ok) {
        commit(parseGitHubReleases(await res.json()));
      }
    } catch (_) {
      if (!Object.keys(state).length) renderApps({});
    }
  };

  loadCatalog();
})();
