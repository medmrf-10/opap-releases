(() => {
  const REPO_API = 'https://api.github.com/repos/medmrf-10/opap-releases/releases?per_page=100';
  const CACHE_KEY = 'opap_store_releases_cache_v2';

  const APP_CATALOG = {
    musicop: {
      order: 1,
      title: 'مشغّل الصوتيات',
      icon: 'icons/musicop.png'
    },
    videoop: {
      order: 2,
      title: 'مشغّل الفيديو',
      icon: 'icons/videoop.svg'
    },
    galleryop: {
      order: 3,
      title: 'معرض الصور',
      icon: 'icons/galleryop.svg'
    },
    pdfop: {
      order: 4,
      title: 'قارئ PDF',
      icon: 'icons/pdfop.svg'
    },
    markop: {
      order: 5,
      title: 'قارئ النصوص',
      icon: 'icons/markop.svg'
    },
    filesop: {
      order: 6,
      title: 'مدير الملفات',
      icon: 'icons/filesop.svg'
    }
  };

  let is32BitDevice = /armv7|armv8l|armeabi|i686|x86$/i.test(
    `${navigator.platform || ''} ${navigator.userAgent || ''}`
  );
  let lastParsedReleases = null;

  if (navigator.userAgentData?.getHighEntropyValues) {
    navigator.userAgentData
      .getHighEntropyValues(['architecture', 'bitness'])
      .then((ua) => {
        if (ua.bitness === '32') {
          is32BitDevice = true;
          if (lastParsedReleases) renderApps(lastParsedReleases);
        }
      })
      .catch(() => {});
  }

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  // Theme initialization
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('opap_theme');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const setTheme = (mode) => {
    root.setAttribute('data-theme', mode);
    localStorage.setItem('opap_theme', mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0c1215' : '#0f766e');
  };
  setTheme(savedTheme || (systemDark ? 'dark' : 'light'));

  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next);
  });

  // Toast helper
  let toastTimer = null;
  const showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  };

  // Share Store button
  document.getElementById('share-store')?.addEventListener('click', async () => {
    const shareData = {
      title: 'متجر opap',
      text: 'حمّل تطبيقات opap لأندرويد:',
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

  // True WebAPK Native Install Flow (uses window.__opapDeferredPrompt captured in <head>)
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
        showToast('جارٍ تثبيت تطبيق متجر opap (WebAPK)...');
        closeInstallSheet(true);
        if (headerInstallBtn) headerInstallBtn.classList.add('hidden');
      }
    } catch (_) {}
    return true;
  };

  const onInstallReady = () => {
    if (isStandalone()) return;
    if (headerInstallBtn) headerInstallBtn.classList.remove('hidden');
    if (sheetInstallBtn) sheetInstallBtn.textContent = 'تثبيت التطبيق الآن';
    if (installGuide) installGuide.classList.remove('open');

    if (pendingUserInstallClick) {
      fireNativeWebApkInstall();
      return;
    }

    if (!sessionStorage.getItem('opap_install_dismissed')) {
      openInstallSheet();
    }
  };

  window.addEventListener('opap-install-ready', onInstallReady);

  if (window.__opapDeferredPrompt) {
    onInstallReady();
  }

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
    if (sheetInstallBtn) sheetInstallBtn.textContent = 'جارٍ تجهيز التثبيت…';
    setTimeout(() => {
      if (!pendingUserInstallClick) return;
      pendingUserInstallClick = false;
      if (sheetInstallBtn) sheetInstallBtn.textContent = 'تثبيت التطبيق';
      if (installGuide) {
        installGuide.innerHTML =
          'اضغط قائمة <strong>Chrome (⋮)</strong> في الأعلى ثم اختر <strong>تثبيت التطبيق (Install app)</strong>. إذا كنت قد ثبّت اختصاراً سابقاً، احذفه ثم حدّث الصفحة مرة واحدة ليظهر خيار <strong>تثبيت التطبيق</strong> الكامل بدون شعار المتصفح.';
        installGuide.classList.add('open');
        openInstallSheet();
      }
    }, 1800);
  };

  window.addEventListener('appinstalled', () => {
    window.__opapDeferredPrompt = null;
    pendingUserInstallClick = false;
    closeInstallSheet(true);
    if (headerInstallBtn) headerInstallBtn.classList.add('hidden');
    showToast('تم تثبيت تطبيق متجر opap بنجاح!');
  });

  headerInstallBtn?.addEventListener('click', triggerInstallFlow);
  sheetInstallBtn?.addEventListener('click', triggerInstallFlow);
  sheetDismissBtn?.addEventListener('click', () => closeInstallSheet(true));

  if (!isStandalone()) {
    setTimeout(() => {
      if (!isStandalone() && headerInstallBtn) {
        headerInstallBtn.classList.remove('hidden');
      }
      if (isIOS() && !sessionStorage.getItem('opap_install_dismissed')) {
        openInstallSheet();
      }
    }, 1200);
  }

  // SemVer comparison
  const compareSemVer = (a, b) => {
    const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const diff = (pa[i] || 0) - (pb[i] || 0);
      if (diff !== 0) return diff;
    }
    return 0;
  };

  const formatSize = (bytes) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const parseReleases = (releases) => {
    const latestByApp = {};
    for (const rel of releases) {
      if (rel.draft) continue;
      const tag = rel.tag_name || '';
      const match = tag.match(/^([a-z0-9_-]+)-v([0-9]+\.[0-9]+\.[0-9]+.*)$/i);
      if (!match) continue;
      const appKey = match[1].toLowerCase();
      const version = match[2];

      const prev = latestByApp[appKey];
      if (!prev || compareSemVer(version, prev.version) > 0) {
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const arm64 = assets.find((a) => /arm64.*\.apk$/i.test(a.name));
        const universal = assets.find((a) => /universal.*\.apk$/i.test(a.name));
        const anyApk = assets.find((a) => /\.apk$/i.test(a.name));

        latestByApp[appKey] = {
          appKey,
          version,
          tag,
          arm64Apk: arm64 || null,
          universalApk: universal || null,
          fallbackApk: anyApk || null
        };
      }
    }
    return latestByApp;
  };

  const renderApps = (latestByApp) => {
    lastParsedReleases = latestByApp;
    const grid = document.getElementById('apps-grid');
    if (!grid) return;

    const allKeys = Array.from(new Set([...Object.keys(APP_CATALOG), ...Object.keys(latestByApp)]));
    allKeys.sort((a, b) => {
      const oa = APP_CATALOG[a]?.order ?? 99;
      const ob = APP_CATALOG[b]?.order ?? 99;
      return oa - ob || a.localeCompare(b);
    });

    grid.innerHTML = '';

    for (const key of allKeys) {
      const meta = APP_CATALOG[key] || {
        title: key,
        icon: 'icons/icon-192.png'
      };
      const rel = latestByApp[key];
      const chosenApk = rel
        ? (is32BitDevice
            ? rel.universalApk || rel.arm64Apk || rel.fallbackApk
            : rel.arm64Apk || rel.universalApk || rel.fallbackApk)
        : null;

      const card = document.createElement('article');
      card.className = chosenApk ? 'app-card' : 'app-card card-coming-soon';

      let downloadHtml = '';
      if (rel && chosenApk) {
        const apkSize = formatSize(chosenApk.size);
        downloadHtml = `
          <div class="download-stack">
            <a class="btn-primary" href="${chosenApk.browser_download_url}" download>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>تحميل</span>
              <span class="size-label">v${rel.version}${apkSize ? ` · ${apkSize}` : ''}</span>
            </a>
          </div>
        `;
      } else {
        downloadHtml = `
          <div class="download-stack">
            <div class="btn-disabled">قريباً…</div>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="app-head">
          <img class="app-icon" src="${meta.icon}" alt="${meta.title}" loading="lazy" />
          <h2 class="app-name">${meta.title}</h2>
        </div>
        ${downloadHtml}
      `;

      grid.appendChild(card);
    }
  };

  const loadReleases = async () => {
    const byTag = new Map();
    const mergeAndRender = (list) => {
      if (!Array.isArray(list) || !list.length) return;
      for (const item of list) {
        if (item && item.tag_name) {
          byTag.set(item.tag_name, item);
        }
      }
      const deduped = Array.from(byTag.values());
      const parsed = parseReleases(deduped);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(deduped));
      } catch (_) {}
      renderApps(parsed);
    };

    const cachedRaw = localStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      try {
        const cached = JSON.parse(cachedRaw);
        if (Array.isArray(cached) && cached.length) {
          renderApps(parseReleases(cached));
        }
      } catch (_) {}
    }

    // 1. Primary instant source: static releases.json served from GitHub Pages CDN
    try {
      const localRes = await fetch(`./releases.json?t=${Date.now()}`, { cache: 'no-store' });
      if (localRes.ok) {
        const localData = await localRes.json();
        mergeAndRender(localData);
      }
    } catch (_) {}

    // 2. Secondary live merge: GitHub Releases API for any brand-new release
    try {
      const res = await fetch(REPO_API, {
        headers: { Accept: 'application/vnd.github+json' }
      });
      if (res.ok) {
        const data = await res.json();
        mergeAndRender(data);
      }
    } catch (_) {
      if (!byTag.size && !cachedRaw) {
        renderApps({});
      }
    }
  };

  loadReleases();
})();
