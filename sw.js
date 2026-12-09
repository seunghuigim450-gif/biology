// 오프라인 지원: 인터넷이 되는 곳에서 한 번 열어 두면 이후엔 인터넷 없이도 열려요.
// index.html을 고쳐서 다시 올릴 때는 아래 버전 숫자를 올려 주세요. (올리지 않으면 폰에 예전 버전이 남아요)
const V = "panda-bio-v3";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap";

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    // 파일 하나가 없어도 설치가 실패하지 않게 하나씩 저장
    await Promise.all(FILES.map(f => c.add(f).catch(() => {})));
    // 글꼴도 미리 저장 (와이파이 없어도 같은 글꼴로 보이게)
    try {
      const css = await fetch(FONT_CSS);
      const txt = await css.clone().text();
      await c.put(FONT_CSS, css);
      const urls = [...new Set(txt.match(/https:\/\/fonts\.gstatic\.com[^)'"\s]+/g) || [])];
      await Promise.all(urls.map(u => c.add(u).catch(() => {})));
    } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 저장된 것을 먼저 보여 줌 (파일이 커서 매번 다시 받지 않음). 없으면 인터넷에서 받아 저장.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true, ignoreVary: true });
    if (hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      if (e.request.mode === "navigate") {
        return (await c.match("./index.html")) || (await c.match("./")) || Response.error();
      }
      return Response.error();
    }
  }));
});
