import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DOCS = path.join(ROOT, "docs");

test("Web portal core bundle (index.html + styles.css + app.js + sw.js) is <= 23 KB raw and zero-CDN", () => {
  const files = ["index.html", "styles.css", "app.js", "sw.js"];
  let totalBytes = 0;
  for (const fn of files) {
    const raw = fs.readFileSync(path.join(DOCS, fn), "utf8");
    const size = Buffer.byteLength(raw, "utf8");
    totalBytes += size;
    // Zero Google Fonts / external CDN / filesop ghost / ADHD / ?t=Date.now() leaks
    assert.doesNotMatch(raw, /fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs/i, `External CDN found in ${fn}`);
    assert.doesNotMatch(raw, /\bfilesop\b/i, `Ghost app filesop found in ${fn}`);
    assert.doesNotMatch(raw, /\bADHD\b/i, `Banned ADHD term found in ${fn}`);
    assert.doesNotMatch(raw, /\?t=\$\{Date\.now\(\)\}/, `Query-string cache-bust leak in ${fn}`);
  }
  assert.ok(
    totalBytes <= 23 * 1024,
    `Portal core bundle exceeded 23 KB budget: ${totalBytes} bytes (max ${23 * 1024})`
  );
});

test("docs/latest.json and docs/v2/catalog.json have zero empty sha256 and zero filesop ghost", () => {
  const shaRe = /^[0-9a-f]{64}$/;
  const latest = JSON.parse(fs.readFileSync(path.join(DOCS, "latest.json"), "utf8"));
  const v2 = JSON.parse(fs.readFileSync(path.join(DOCS, "v2/catalog.json"), "utf8"));

  assert.equal(v2.v, 2);
  assert.ok(!("filesop" in latest.apps));
  assert.ok(!("filesop" in v2.apps));
  assert.equal(Object.keys(v2.apps).length, 18);
  assert.ok("storeop" in v2.apps);
  assert.ok("darsop" in v2.apps);
  assert.ok("aluop" in v2.apps);
  assert.ok("warch" in v2.apps);

  for (const [appKey, entry] of Object.entries(latest.apps)) {
    for (const slot of ["arm64", "universal", "deltaArm64"]) {
      if (entry[slot]) {
        assert.match(entry[slot].sha256, shaRe, `Empty/invalid sha256 on latest.json ${appKey}.${slot}`);
      }
    }
  }
  for (const [appKey, entry] of Object.entries(v2.apps)) {
    assert.match(entry.arm64.sha, shaRe, `Empty/invalid sha on v2/catalog.json ${appKey}.arm64`);
    for (const d of entry.deltas || []) {
      assert.match(d.sha, shaRe, `Empty/invalid delta sha on v2/catalog.json ${appKey}`);
    }
  }
  assert.ok(!fs.existsSync(path.join(ROOT, "staging")), "Obsolete staging/ directory must be deleted");
  const cleanupScript = fs.readFileSync(path.join(ROOT, "scripts/cleanup-git-free.sh"), "utf8");
  assert.match(cleanupScript, /--paginate\s+--slurp/);
  assert.doesNotMatch(cleanupScript, /opap-v3-wt/);
});

test("app.js normalizes v2/catalog.json & latest.json, includes storeop + 17 apps, strips filesop & empty sha256", () => {
  const code = fs.readFileSync(path.join(DOCS, "app.js"), "utf8");
  const sandbox = { globalThis: {} };
  vm.runInNewContext(code, sandbox);
  const api = sandbox.globalThis.__opapPortal;
  assert.ok(api, "__opapPortal helpers should be exported");
  assert.equal(Object.keys(api.APP_CATALOG).length, 17);
  assert.ok(api.VALID_KEYS.has("storeop"));
  assert.ok(api.VALID_KEYS.has("darsop"));
  assert.ok(api.VALID_KEYS.has("aluop"));
  assert.ok(api.VALID_KEYS.has("warch"));
  assert.ok(!api.VALID_KEYS.has("filesop"));

  const sha = "a".repeat(64);
  const parsed = api.normalizeCatalog({
    v: 2,
    apps: {
      filesop: { ver: "0.1.0", arm64: { n: "f.apk", u: "https://x/f.apk", s: 100, sha } },
      storeop: { ver: "0.1.0", arm64: { n: "s.apk", u: "https://x/s.apk", s: 1048576, sha } },
      cutop: { ver: "0.1.0", arm64: { n: "c.apk", u: "https://x/c.apk", s: 100, sha: "" } },
      musicop: {
        ver: "0.7.0",
        arm64: { n: "m.apk", u: "https://x/m.apk", s: 10000000, sha },
        deltas: [{ from: "0.6.5", n: "m.opap-patch", u: "https://x/m.opap-patch", s: 2500000, sha, fmt: "OPAPDL15" }],
      },
    },
  });

  assert.equal(parsed.filesop, undefined);
  assert.equal(parsed.cutop, undefined); // Fail-closed on empty sha256
  assert.equal(parsed.storeop.version, "0.1.0");
  assert.equal(parsed.musicop.deltaSavingsPct, 75);
});

test("sw.js strips ?t=Date.now() query strings, deduplicates CacheStorage, and serves 100% offline via ignoreSearch", async () => {
  const swCode = fs.readFileSync(path.join(DOCS, "sw.js"), "utf8");
  assert.match(swCode, /ignoreSearch:\s*true/);
  assert.doesNotMatch(swCode, /releases\.json/);

  const cacheMap = new Map();
  let matchCalls = [];
  const fakeCache = {
    async addAll(urls) {
      for (const u of urls) {
        const abs = new URL(u, "https://medmrf-10.github.io/opap-releases/").toString();
        cacheMap.set(abs, new Response(`precached:${abs}`, { status: 200 }));
      }
    },
    async put(req, res) {
      const key = typeof req === "string"
        ? new URL(req, "https://medmrf-10.github.io/opap-releases/").toString()
        : req.url;
      cacheMap.set(key, res);
    },
  };

  const listeners = {};
  let networkOnline = true;
  const sandbox = {
    URL,
    Request,
    Response,
    caches: {
      async open() { return fakeCache; },
      async keys() { return ["opap-store-v19", "opap-store-v20"]; },
      async delete() { return true; },
      async match(req, opts) {
        matchCalls.push({ req, opts });
        const rawUrl = typeof req === "string"
          ? new URL(req, "https://medmrf-10.github.io/opap-releases/").toString()
          : req.url;
        if (opts && opts.ignoreSearch) {
          const u = new URL(rawUrl);
          u.search = "";
          return cacheMap.get(u.toString()) || undefined;
        }
        return cacheMap.get(rawUrl) || undefined;
      },
    },
    fetch: async (req) => {
      if (!networkOnline) throw new Error("offline");
      return new Response(`live:${req.url}`, { status: 200 });
    },
    self: {
      location: { origin: "https://medmrf-10.github.io" },
      skipWaiting() {},
      clients: { claim: async () => {} },
      addEventListener(type, fn) { listeners[type] = fn; },
    },
  };

  vm.runInNewContext(swCode, sandbox);

  // Trigger install
  let installPromise = null;
  listeners.install({ waitUntil(p) { installPromise = p; } });
  await installPromise;
  const initialCacheSize = cacheMap.size;

  // Simulate 5 online visits with ?t=Date.now() query strings — MUST NOT leak duplicate cache keys!
  for (let i = 0; i < 5; i++) {
    let respPromise = null;
    listeners.fetch({
      request: new Request(`https://medmrf-10.github.io/opap-releases/v2/catalog.json?t=${1700000000000 + i}`),
      respondWith(p) { respPromise = p; },
    });
    const res = await respPromise;
    assert.equal(res.status, 200);
  }
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(cacheMap.size, initialCacheSize, "CacheStorage must NOT grow across repeated ?t=Date.now() visits!");

  // Simulate OFFLINE visit with a brand-new ?t=999999 query string — MUST serve cached response via { ignoreSearch: true }!
  networkOnline = false;
  let offlinePromise = null;
  listeners.fetch({
    request: new Request("https://medmrf-10.github.io/opap-releases/v2/catalog.json?t=999999999"),
    respondWith(p) { offlinePromise = p; },
  });
  const offlineRes = await offlinePromise;
  assert.ok(offlineRes, "Offline fetch with query string must hit cached v2/catalog.json");
  assert.equal(offlineRes.status, 200);
  assert.ok(matchCalls.some((c) => c.opts && c.opts.ignoreSearch === true));
});
