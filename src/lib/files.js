// output names from a pattern like {name}-{n}
export function rename(pattern, file, n, ext) {
	const base = file.name.replace(/\.\w+$/, '');
	const tokens = { name: base, n, date: new Date().toLocaleDateString('en-CA') };
	const out = (pattern || '{name}').replace(/\{(name|n|date)\}/g, (_, k) => tokens[k]).replace(/[\\/:*?"<>|]/g, '-').trim();
	return (out || base) + '.' + ext;
}

// files from a drop, including everything inside dropped folders
export async function dropped(data) {
	// entries have to be read before the first await, or the browser clears them
	const entries = [...data.items].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
	if (!entries.length) return [...data.files];
	const out = [];
	async function walk(e) {
		if (e.isFile) return out.push(await new Promise((ok, no) => e.file(ok, no)));
		const reader = e.createReader();
		// a folder is returned in chunks, so read until it comes back empty
		for (;;) {
			const chunk = await new Promise((ok, no) => reader.readEntries(ok, no));
			if (!chunk.length) break;
			for (const c of chunk) await walk(c);
		}
	}
	for (const e of entries) await walk(e).catch(() => {});
	return out;
}
