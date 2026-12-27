// network first, so updates show up; the cache covers offline
const put = async (req, res) => { if (res.ok) await (await caches.open('dunk')).put(req, res); };
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
self.addEventListener('message', (e) => e.waitUntil(Promise.all(e.data.map(async (u) => put(u, await fetch(u))))));
self.addEventListener('fetch', (e) => {
	if (e.request.method !== 'GET' || !e.request.url.startsWith(location.origin)) return;
	e.respondWith(fetch(e.request).then((res) => { e.waitUntil(put(e.request, res.clone())); return res; })
		.catch(() => caches.match(e.request, { ignoreSearch: true, ignoreVary: true })));
});
