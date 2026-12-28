(() => {
  const CACHE_KEY = 'opap_store_catalog_v25';
  const SHA64_RE = /^[0-9a-f]{64}$/i;
  const STOREOP_META = {
    key: 'storeop',
    title: 'متجر opap الأصلي (storeop)',
    desc: 'تطبيق Views نقي (~1 MB · 0 .so) لتحديث الكل مع رقع OPAPDL15 ومزامنة OpapLinkHub لهاتف PKC110.',
    icon: 'icons/store.svg',
    accent: '#10b981'
  };
  const APP_ROWS = [
    ['musicop', 'مشغّل الصوتيات', '#10b981'],
    ['videoop', 'مشغّل الفيديو', '#3b82f6'],
    ['galleryop', 'معرض الصور', '#a855f7'],
    ['pdfop', 'قارئ PDF', '#f43f5e'],
    ['markop', 'قارئ النصوص', '#06b6d4'],
    ['fileop', 'الملفات', '#f59e0b'],
    ['agentop', 'الوكيل', '#7c3aed'],
    ['cutop', 'مونتاج', '#e11d48'],
    ['dailyop', 'يومياتي', '#0d9488'],
    ['translatop', 'المترجم', '#0284c7'],
    ['alarmop', 'المنبّه', '#ea580c'],
    ['systemop', 'أدوات النظام', '#4f46e5'],
    ['cleanop', 'منظّف التطبيقات', '#059669'],
    ['calendarop', 'التقويم', '#0f766e'],
    ['darsop', 'إلقاء', '#d8a35d'],
    ['aluop', 'ورشة الألمنيوم', '#5b9bd5'],
    ['warch', 'ورش', '#14b88a']
  ];
  const APP_CATALOG = Object.fromEntries(
    APP_ROWS.map(([k, title, accent], i) => [k, { order: i + 1, title, icon: `icons/${k}.svg`, accent }])
  );
  const VALID_KEYS = new Set(['storeop', ...Object.keys(APP_CATALOG)]);

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmtMB = (b) => (b && b > 0 ? `${(b / 1048576).toFixed(1)} MB` : '');
  const normAsset = (a) => {
    if (!a || typeof a !== 'object') return null;
    const url = String(a.u || a.url || '').trim();
    const sha = String(a.sha || a.sha256 || '').trim().toLowerCase();
    if (!url.startsWith('https://') || !SHA64_RE.test(sha)) return null;
    return { name: String(a.n || a.name || ''), url, size: Number(a.s ?? a.size) || 0, sha256: sha };
  };
  const normalizeCatalog = (payload) => {
    const out = {};
    const src = payload && typeof payload === 'object' ? (payload.apps || payload) : {};
    for (const [rk, v] of Object.entries(src)) {
      const k = rk.toLowerCase();
      if (!VALID_KEYS.has(k) || !v || typeof v !== 'object') continue;
      const arm64 = normAsset(v.arm64);
      const universal = normAsset(v.uni || v.universal);
      if (!arm64 && !universal) continue;
      const deltas = Array.isArray(v.deltas)
        ? v.deltas.map((d) => { const n = normAsset(d); return n ? { ...n, from: d.from || '', fmt: d.fmt || 'OPAPDLT1' } : null; }).filter(Boolean)
        : (v.deltaArm64 ? [normAsset(v.deltaArm64)].filter(Boolean) : []);
      const pd = deltas[0] || null;
      const savings = arm64 && pd && arm64.size > 0 && pd.size > 0
        ? Math.round((1 - pd.size / arm64.size) * 100) : (v.deltaSavingsPct ?? null);
      out[k] = {
        version: String(v.ver || v.version || ''),
        tag: String(v.tag || ''),
        publishedAt: String(v.pub || v.publishedAt || ''),
        arm64, universal, deltas, deltaSavingsPct: savings,
        whatsNew: (Array.isArray(v.wn) ? v.wn : (Array.isArray(v.whatsNew) ? v.whatsNew : [])).slice(0, 4)
      };
    }
    return out;
  };

  if (typeof globalThis !== 'undefined') globalThis.__opapPortal = { APP_CATALOG, STOREOP_META, VALID_KEYS, normalizeCatalog, fmtMB, esc };
  if (typeof document === 'undefined') return;

  const is32 = /armv7|armv8l|armeabi|i686|x86$/i.test(`${navigator.platform || ''} ${navigator.userAgent || ''}`);
  const isPwa = () => (matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const root = document.documentElement;
  const setTheme = (m) => {
    root.setAttribute('data-theme', m);
    try { localStorage.setItem('opap_theme', m); } catch (_) {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', m === 'dark' ? '#000000' : '#f1f5f4');
  };
  setTheme((() => { try { return localStorage.getItem('opap_theme'); } catch (_) { return null; } })() || 'dark');
  document.getElementById('theme-toggle')?.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  let toastT = null;
  const toast = (m, ms = 2600) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = m; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms);
  };

  document.getElementById('share-store')?.addEventListener('click', async () => {
    const url = 'https://medmrf-10.github.io/opap-releases/';
    if (navigator.share) { try { await navigator.share({ title: 'متجر opap', url }); return; } catch (_) {} }
    try { await navigator.clipboard.writeText(url); toast('تم نسخ رابط المتجر'); } catch (_) { toast(url); }
  });

  const sheet = document.getElementById('install-sheet');
  const guide = document.getElementById('install-guide');
  const hBtn = document.getElementById('header-install-btn');
  const triggerInstall = async () => {
    const ev = window.__opapDeferredPrompt;
    if (ev) {
      window.__opapDeferredPrompt = null; ev.prompt();
      try { if ((await ev.userChoice)?.outcome === 'accepted') { sheet?.classList.remove('visible'); hBtn?.classList.add('hidden'); toast('جارٍ التثبيت…'); } } catch (_) {}
      return;
    }
    if (guide) { guide.innerHTML = 'افتح قائمة <strong>المتصفح (⋮)</strong> ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong>، أو نزّل <strong>storeop</strong> أعلاه.'; guide.classList.add('open'); }
    sheet?.classList.add('visible');
  };
  addEventListener('opap-install-ready', () => { if (!isPwa()) hBtn?.classList.remove('hidden'); });
  addEventListener('appinstalled', () => { sheet?.classList.remove('visible'); hBtn?.classList.add('hidden'); toast('تم التثبيت!'); });
  hBtn?.addEventListener('click', triggerInstall);
  document.getElementById('sheet-install-btn')?.addEventListener('click', triggerInstall);
  document.getElementById('sheet-dismiss-btn')?.addEventListener('click', () => sheet?.classList.remove('visible'));
  if (!isPwa()) setTimeout(() => { if (!isPwa()) hBtn?.classList.remove('hidden'); }, 800);

  const wireCopy = (el) => el.querySelectorAll('.btn-copy').forEach((b) => b.addEventListener('click', async () => {
    const s = b.getAttribute('data-sha') || '';
    if (!s) return;
    try { await navigator.clipboard.writeText(s); toast('تم نسخ SHA-256'); } catch (_) { toast(s.slice(0, 24)); }
  }));

  const renderHero = (rel) => {
    const el = document.getElementById('storeop-hero');
    if (!el) return;
    const ch = rel ? (rel.arm64 || rel.universal) : null;
    const act = ch ? `<a class="btn-dl btn-hero" href="${esc(ch.url)}" download>تنزيل storeop v${esc(rel.version)} (${esc(fmtMB(ch.size) || '~1 MB')})</a>` : `<span class="badge badge-delta">storeop v0.1.0 · ~1 MB Views</span>`;
    const sha = ch ? `<div class="sha-row"><code class="sha-code">SHA-256: ${esc(ch.sha256.slice(0, 18))}…</code><button class="btn-copy" type="button" data-sha="${esc(ch.sha256)}">نسخ</button></div>` : '';
    el.innerHTML = `<div class="hero-store-head"><img class="hero-store-icon" src="${STOREOP_META.icon}" alt="storeop" width="52" height="52"><div><h2 class="hero-store-title">${esc(STOREOP_META.title)}</h2><p class="hero-store-desc">${esc(STOREOP_META.desc)}</p></div></div><div class="hero-store-foot"><div class="badges-row"><span class="badge badge-ver">0 .so · Obsidian #000</span><span class="badge badge-delta">OpapLinkHub · تحديث الكل</span></div>${act}</div>${sha}`;
    wireCopy(el);
  };

  const renderApps = (apps) => {
    renderHero(apps.storeop || null);
    const grid = document.getElementById('apps-grid');
    const metaEl = document.getElementById('catalog-meta');
    if (!grid) return;
    const items = Object.keys(APP_CATALOG).sort((a, b) => APP_CATALOG[a].order - APP_CATALOG[b].order).map((k) => {
      const rel = apps[k] || null;
      return { k, m: APP_CATALOG[k], rel, ch: rel ? (is32 ? rel.universal || rel.arm64 : rel.arm64 || rel.universal) : null };
    });
    if (metaEl) metaEl.textContent = `${items.filter((x) => x.ch).length} / ${items.length} جاهز (${is32 ? 'universal' : 'arm64-v8a'})`;
    grid.innerHTML = '';
    for (const { m, rel, ch } of items) {
      const card = document.createElement('article');
      card.className = ch ? 'app-card' : 'app-card card-soon';
      card.style.setProperty('--cacc', m.accent);
      if (!ch) {
        card.innerHTML = `<span class="app-icon-shell"><img class="app-icon" src="${m.icon}" alt="" width="64" height="64"></span><h2 class="app-name">${esc(m.title)}</h2>`;
        grid.appendChild(card); continue;
      }
      const sz = fmtMB(ch.size);
      const dl = rel.deltaSavingsPct > 0 ? `<span class="badge badge-delta">⚡ دلتا -${rel.deltaSavingsPct}%</span>` : '';
      const wn = rel.whatsNew.length ? `<ul class="whats-new">${rel.whatsNew.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '';
      card.innerHTML = `<div class="card-head"><span class="app-icon-shell"><img class="app-icon" src="${m.icon}" alt="" width="64" height="64" decoding="async"></span><div><h2 class="app-name">${esc(m.title)}</h2><div class="badges-row"><span class="badge badge-ver">v${esc(rel.version)}</span>${sz ? `<span class="badge">${esc(sz)}</span>` : ''}${dl}</div></div></div><a class="btn-dl" href="${esc(ch.url)}" download>تنزيل APK</a><details class="card-details"><summary><span>ما الجديد والتحقق</span><span>▾</span></summary>${wn}<div class="sha-row"><code class="sha-code" title="${esc(ch.sha256)}">SHA-256: ${esc(ch.sha256.slice(0, 16))}…</code><button class="btn-copy" type="button" data-sha="${esc(ch.sha256)}">نسخ</button></div></details>`;
      card.querySelector('.btn-dl')?.addEventListener('click', (e) => {
        if (navigator.onLine === false) { e.preventDefault(); toast('لا يوجد اتصال بالإنترنت'); }
        else toast(`بدأ تنزيل «${m.title} v${rel.version}»`);
      });
      wireCopy(card); grid.appendChild(card);
    }
  };

  (async () => {
    let st = {};
    try { const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); if (c && Object.keys(c).length) { st = c; renderApps(st); } } catch (_) {}
    for (const url of ['./v2/catalog.json', './latest.json']) {
      try {
        const r = await fetch(url);
        if (r.ok) {
          const p = normalizeCatalog(await r.json());
          if (Object.keys(p).length) { st = p; try { localStorage.setItem(CACHE_KEY, JSON.stringify(st)); } catch (_) {} renderApps(st); return; }
        }
      } catch (_) {}
    }
    if (!Object.keys(st).length) renderApps({});
  })();
})();
