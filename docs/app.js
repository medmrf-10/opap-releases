(() => {
  const REPO_API = 'https://api.github.com/repos/medmrf-10/opap-releases/releases?per_page=100';
  const CACHE_KEY = 'opap_store_releases_cache_v3';

  const APP_CATALOG = {
    musicop: {
      order: 1,
      title: 'مشغّل الصوتيات',
      icon: 'icons/musicop.svg',
      glow: 'rgba(13, 148, 136, 0.30)'
    },
    videoop: {
      order: 2,
      title: 'مشغّل الفيديو',
      icon: 'icons/videoop.svg',
      glow: 'rgba(37, 99, 235, 0.28)'
    },
    galleryop: {
      order: 3,
      title: 'معرض الصور',
      icon: 'icons/galleryop.svg',
      glow: 'rgba(2, 132, 199, 0.28)'
    },
    pdfop: {
      order: 4,
      title: 'قارئ PDF',
      icon: 'icons/pdfop.svg',
      glow: 'rgba(225, 29, 72, 0.28)'
    },
    markop: {
      order: 5,
      title: 'قارئ النصوص',
      icon: 'icons/markop.svg',
      glow: 'rgba(234, 88, 12, 0.28)'
    },
    fileop: {
      order: 6,
      title: 'الملفات',
      icon: 'icons/fileop.svg',
      glow: 'rgba(37, 99, 235, 0.30)'
    },
    agentop: {
      order: 7,
      title: 'الوكيل',
      icon: 'icons/agentop.svg',
      glow: 'rgba(124, 58, 237, 0.30)'
    },
    cutop: {
      order: 8,
      title: 'مونتاج',
      icon: 'icons/cutop.svg',
      glow: 'rgba(225, 29, 72, 0.30)'
    }
  };

  let is32BitDevice = /armv7|armv8l|armeabi|i686|x86$/i.test(
    `${navigator.platform || ''} ${navigator.userAgent || ''}`
  );
  let lastParsedReleases = null;
  let lastRenderedSignature = '';
  const activeDownloadLocks = new Map();

  if (navigator.userAgentData?.getHighEntropyValues) {
    navigator.userAgentData
      .getHighEntropyValues(['architecture', 'bitness'])
      .then((ua) => {
        if (ua.bitness === '32' && !is32BitDevice) {
          is32BitDevice = true;
          if (lastParsedReleases) renderApps(lastParsedReleases);
        }
      })
      .catch(() => {});
  }

  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  // Theme initialization with accessible label sync
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('opap_theme');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const setTheme = (mode) => {
    root.setAttribute('data-theme', mode);
    localStorage.setItem('opap_theme', mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#090f12' : '#edf2f1');
    if (themeBtn) {
      const label = mode === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن';
      themeBtn.setAttribute('aria-label', label);
      themeBtn.setAttribute('title', label);
    }
  };
  setTheme(savedTheme || (systemDark ? 'dark' : 'light'));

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

    if (pendingUserInstallClick) {
      fireNativeWebApkInstall();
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
    if (window.__opapDeferredPrompt) {
      fireNativeWebApkInstall();
    } else {
      closeInstallSheet(true);
    }
  });
  sheetDismissBtn?.addEventListener('click', () => closeInstallSheet(true));

  if (!isStandalone()) {
    setTimeout(() => {
      if (!isStandalone() && headerInstallBtn) {
        headerInstallBtn.classList.remove('hidden');
      }
    }, 900);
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

    const resolvedItems = allKeys.map((key) => {
      const meta = APP_CATALOG[key] || {
        title: key,
        icon: 'icons/icon-192.png',
        glow: 'rgba(13, 148, 136, 0.25)'
      };
      const rel = latestByApp[key];
      const chosenApk = rel
        ? (is32BitDevice
            ? rel.universalApk || rel.arm64Apk || rel.fallbackApk
            : rel.arm64Apk || rel.universalApk || rel.fallbackApk)
        : null;
      return { key, meta, rel, chosenApk };
    });

    const signature = JSON.stringify(
      resolvedItems.map((item) => [item.key, item.chosenApk?.browser_download_url || null, item.rel?.version || null])
    );

    // Zero-flicker guard: skip redundant DOM rebuilds when localStorage -> releases.json -> API match
    if (signature === lastRenderedSignature && grid.querySelector('.app-card')) {
      return;
    }

    // In-place link update if cards already exist in the same structure (preserves active taps & icons)
    const canPatchInPlace =
      lastRenderedSignature !== '' &&
      resolvedItems.every((item) => {
        const existing = document.getElementById(`download-${item.key}`);
        return Boolean(existing && item.chosenApk);
      });

    if (canPatchInPlace) {
      for (const { key, meta, rel, chosenApk } of resolvedItems) {
        const existing = document.getElementById(`download-${key}`);
        if (existing && chosenApk) {
          existing.href = chosenApk.browser_download_url;
          existing.setAttribute('aria-label', `تنزيل ${meta.title} (الإصدار ${rel.version})`);
        }
      }
      lastRenderedSignature = signature;
      return;
    }

    lastRenderedSignature = signature;
    grid.innerHTML = '';

    for (const { key, meta, rel, chosenApk } of resolvedItems) {
      if (chosenApk) {
        const card = document.createElement('a');
        card.className = 'app-card app-link';
        card.id = `download-${key}`;
        card.href = chosenApk.browser_download_url;
        card.setAttribute('download', '');
        card.setAttribute('aria-label', `تنزيل ${meta.title} (الإصدار ${rel.version})`);
        card.style.setProperty('--icon-glow', meta.glow);
        card.innerHTML = `
          <span class="app-icon-shell">
            <img class="app-icon" src="${meta.icon}" alt="" width="74" height="74" decoding="async" />
          </span>
          <span class="app-name">${meta.title}</span>
        `;
        card.addEventListener('click', (e) => {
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
          showToast(`بدأ تنزيل «${meta.title}» — افتح الملف بعد اكتماله للتثبيت`, 3400);
        });
        grid.appendChild(card);
      } else {
        const card = document.createElement('div');
        card.className = 'app-card card-coming-soon';
        card.id = `app-${key}`;
        card.innerHTML = `
          <span class="app-icon-shell">
            <img class="app-icon" src="${meta.icon}" alt="" width="74" height="74" decoding="async" />
          </span>
          <span class="app-name">${meta.title}</span>
        `;
        grid.appendChild(card);
      }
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
