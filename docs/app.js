(() => {
  const REPO_API = 'https://api.github.com/repos/medmrf-10/opap-releases/releases?per_page=30';
  const CACHE_KEY = 'opap_store_releases_cache_v1';

  const APP_CATALOG = {
    musicop: {
      order: 1,
      title: 'مشغّل الصوتيات',
      code: 'musicop',
      subtitle: 'تصفح المجلدات الشامل، تقوية الصوت 300%، قص وإشارات مرجعية',
      icon: 'icons/musicop.png',
      features: [
        'تصفح هرمي فوري من وحدة التخزين الداخلية مع إبراز مجلدات الصوت',
        'دمج تقوية الصوت 300% مباشرة في أزرار رفع الصوت الفيزيائية',
        'قص مقاطع، إشارات مرجعية، تعدد القوائم، وتحديثات دلتا خفيفة'
      ]
    },
    videoop: {
      order: 2,
      title: 'مشغّل الفيديو',
      code: 'videoop',
      subtitle: 'مشغّل فيديو سريع بتصميم موحّد مع تقوية 300% وإيماءات احترافية',
      icon: 'icons/videoop.svg',
      features: [
        'توأم بصري لـ musicop بنفس الترتيب وإبراز المجلدات بدون تمرير أفقي',
        'دمج Boost 300% بأزرار الهاتف + تحكم فوري بالسرعة والسطوع وتكرار A-B',
        'إقلاع فوري للفيديو (500ms) وتشغيل بالخلفية وصورة داخل صورة'
      ]
    },
    galleryop: {
      order: 3,
      title: 'معرض الصور',
      code: 'galleryop',
      subtitle: 'معرض صور سريع وخاص — طمس فوري، مشاركة بدون EXIF وتنظيف المكررات',
      icon: 'icons/galleryop.svg',
      features: [
        'تصفح المجلدات الموحد + وضع «صور فقط» افتراضياً مع تبديل فوري',
        'مشاركة آمنة تحذف الموقع وبيانات EXIF تلقائياً + أداة طمس وفسيفساء سريعة',
        'تنظيف المكررات ومقارنة الصور جنباً إلى جنب + مجلد مؤمّن بالبصمة'
      ]
    },
    pdfop: {
      order: 4,
      title: 'قارئ PDF',
      code: 'pdfop',
      subtitle: 'قارئ PDF سريع بمحرك PDFium العربي — وضع النص، التظليل، الملاحظات والوضع الداكن',
      icon: 'icons/pdfop.svg',
      features: [
        'تصفح المجلدات الموحد من وحدة التخزين الداخلية مع عداد ملفات PDF ومعاينة الصفحات',
        'محرك PDFium المُصحّح للعربية + وضع النص المتدفق + تظليل وإشارات مرجعية وتوقيعات',
        'خاص 100% بدون إنترنت أو تتبع + تحديثات دلتا OPAPDLT1 خفيفة'
      ]
    },
    markop: {
      order: 5,
      title: 'قارئ النصوص',
      code: 'markop',
      subtitle: 'قارئ ومحرر Markdown و TXT وقارئ DOCX محلي بالكامل — جداول، معادلات ووضع داكن',
      icon: 'icons/markop.svg',
      features: [
        'تصفح مجلدات وحدة التخزين الداخلية مباشرة لقراءة وتحرير ملفات .md و .txt',
        'قارئ مستندات Word (.docx) مدمج بدون إنترنت مع العناوين والقوائم والجداول',
        'دعم CommonMark و LaTeX و Mermaid + تصدير PDF/HTML + تحديثات OPAPDLT1'
      ]
    },
    filesop: {
      order: 6,
      title: 'مدير الملفات',
      code: 'filesop',
      subtitle: 'مدير ملفات سريع بواجهة 12+1 — عارضات مدمجة، تحليل التخزين والمكررات، أرشيفات وخادم Wi-Fi',
      icon: 'icons/filesop.svg',
      features: [
        'لوحة رئيسية 12+1 + عارضات مدمجة افتراضياً (صور، فيديو، صوت، نصوص، أرشيف) قابلة للتبديل',
        'دعم أرشيفات ZIP/AES-256 و 7Z و TAR.GZ + محلل تخزين حقيقي وكشف المكررات بـ SHA-256',
        'خادم Wi-Fi مدمج (HTTP + FTP) + اتصالات FTP/SFTP/SMB/WebDAV + بحث عربي ذكي'
      ]
    }
  };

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
      title: 'متجر opap — التطبيقات المفتوحة',
      text: 'حمّل تطبيقات opap المفتوحة والسريعة لأندرويد (الصوتيات، الفيديو، معرض الصور، قارئ PDF، قارئ النصوص، مدير الملفات):',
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

  // If Chrome already fired beforeinstallprompt before defer script executed, show immediately!
  if (window.__opapDeferredPrompt) {
    onInstallReady();
  }

  const triggerInstallFlow = async () => {
    if (await fireNativeWebApkInstall()) return;

    // On iOS Safari, WebAPK doesn't exist — show Safari instructions
    if (isIOS()) {
      if (installGuide) {
        installGuide.innerHTML = 'على iPhone/iPad: اضغط زر <strong>المشاركة</strong> أسفل Safari ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.';
        installGuide.classList.add('open');
        openInstallSheet();
      }
      return;
    }

    // On Chrome Android: if SW just registered, wait briefly for beforeinstallprompt to fire,
    // or guide to Chrome's native "تثبيت التطبيق" (Install app) — NEVER "shortcut"!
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

  // If running in browser (not standalone), keep header install button visible after SW settles
  if (!isStandalone()) {
    setTimeout(() => {
      if (!isStandalone() && headerInstallBtn) {
        headerInstallBtn.classList.remove('hidden');
      }
      // On iOS where beforeinstallprompt never fires, still offer sheet on entry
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

  const formatDateAr = (iso) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('ar', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }).format(new Date(iso));
    } catch (_) {
      return iso.slice(0, 10);
    }
  };

  const cleanMarkdown = (body) => {
    if (!body) return '';
    return body
      .replace(/^#+\s*/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .trim();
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
        const deltaPatch = assets.find((a) => /arm64.*\.opap-patch$/i.test(a.name)) ||
          assets.find((a) => /\.opap-patch$/i.test(a.name));

        latestByApp[appKey] = {
          appKey,
          version,
          tag,
          publishedAt: rel.published_at,
          htmlUrl: rel.html_url,
          body: rel.body || '',
          primaryApk: arm64 || universal || anyApk || null,
          universalApk: universal && arm64 ? universal : null,
          deltaPatch
        };
      }
    }
    return latestByApp;
  };

  const escapeHtml = (str) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const renderApps = (latestByApp) => {
    const grid = document.getElementById('apps-grid');
    if (!grid) return;

    const allKeys = Array.from(new Set([...Object.keys(APP_CATALOG), ...Object.keys(latestByApp)]));
    allKeys.sort((a, b) => {
      const oa = APP_CATALOG[a]?.order ?? 99;
      const ob = APP_CATALOG[b]?.order ?? 99;
      return oa - ob || a.localeCompare(b);
    });

    grid.innerHTML = '';
    let publishedCount = 0;

    for (const key of allKeys) {
      const meta = APP_CATALOG[key] || {
        title: key,
        code: key,
        subtitle: 'تطبيق مفتوح المصدر من منظومة opap',
        icon: 'icons/icon-192.png',
        features: ['تحديث تلقائي مباشر من opap-releases']
      };
      const rel = latestByApp[key];
      const card = document.createElement('article');
      card.className = rel ? 'app-card' : 'app-card card-coming-soon';

      if (rel) publishedCount++;

      const featuresHtml = meta.features.map((f) => `<li>${f}</li>`).join('');

      let downloadHtml = '';
      if (rel && rel.primaryApk) {
        const primarySize = formatSize(rel.primaryApk.size);
        const primaryLabel = /arm64/i.test(rel.primaryApk.name)
          ? 'تحميل للهواتف الحديثة (arm64)'
          : 'تحميل التطبيق (APK)';

        const universalPart = rel.universalApk
          ? `<a class="link-secondary" href="${rel.universalApk.browser_download_url}" download>النسخة الشاملة (${formatSize(rel.universalApk.size)})</a>`
          : `<a class="link-secondary" href="${rel.htmlUrl}" target="_blank" rel="noopener">صفحة الإصدار</a>`;

        const deltaPart = rel.deltaPatch
          ? `<div class="delta-note">يدعم التحديث التلقائي الخفيف داخل التطبيق (${formatSize(rel.deltaPatch.size)} دلتا)</div>`
          : '';

        const notesText = cleanMarkdown(rel.body);
        const notesPart = notesText
          ? `<details class="release-details">
               <summary><span>ما الجديد في v${rel.version}</span><span>عرض التفاصيل ▾</span></summary>
               <div class="release-notes">${escapeHtml(notesText)}</div>
               ${deltaPart}
             </details>`
          : deltaPart;

        downloadHtml = `
          <div class="download-stack">
            <a class="btn-primary" href="${rel.primaryApk.browser_download_url}" download>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>${primaryLabel}</span>
              ${primarySize ? `<span class="size-label">${primarySize}</span>` : ''}
            </a>
            <div class="secondary-row">
              <span>${formatDateAr(rel.publishedAt)}</span>
              ${universalPart}
            </div>
          </div>
          ${notesPart}
        `;
      } else {
        downloadHtml = `
          <div class="download-stack">
            <div class="btn-disabled">قيد التحضير والنشر قريباً…</div>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="app-head">
          <img class="app-icon" src="${meta.icon}" alt="${meta.title}" loading="lazy" />
          <div class="app-title-wrap">
            <div class="app-name-row">
              <h2 class="app-name">${meta.title}</h2>
              <span class="version-tag">${rel ? `v${rel.version}` : meta.code}</span>
            </div>
            <p class="app-subtitle">${meta.subtitle}</p>
          </div>
        </div>
        <ul class="app-features">${featuresHtml}</ul>
        ${downloadHtml}
      `;

      grid.appendChild(card);
    }

    const statusEl = document.getElementById('refresh-status');
    if (statusEl) {
      statusEl.textContent = `${publishedCount} تطبيقات متاحة للتنزيل الآن`;
    }
  };

  const loadReleases = async () => {
    const merged = [];
    const mergeAndRender = (list) => {
      if (!Array.isArray(list) || !list.length) return;
      merged.push(...list);
      const parsed = parseReleases(merged);
      localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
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

    // 1. Primary instant source: static releases.json served from GitHub Pages CDN (zero lag, zero rate limit)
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
      if (!merged.length && !cachedRaw) {
        renderApps({});
      }
    }
  };

  loadReleases();
})();
