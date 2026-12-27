// pdf work: pdf-lib edits pages, pdf.js draws them
const lib = async () => (await import('pdf-lib')).PDFDocument;
const load = async (file) => (await lib()).load(await file.arrayBuffer());
const out = async (doc, name) => ({ name, blob: new Blob([await doc.save()], { type: 'application/pdf' }) });
const base = (f) => f.name.replace(/\.pdf$/i, '');

async function copy(into, from, pages) {
	for (const p of await into.copyPages(from, pages)) into.addPage(p);
}

// "1-3, 5" to page indexes. empty means every page on its own
function ranges(text, count) {
	if (!text.trim()) return Array.from({ length: count }, (_, i) => [i]);
	return text.split(',').map((part) => {
		const [a, b = a] = part.split('-').map((n) => parseInt(n, 10));
		const list = [];
		for (let i = Math.max(1, a); i <= Math.min(count, b); i++) list.push(i - 1);
		if (!list.length) throw new Error(`no pages in "${part.trim()}"`);
		return list;
	});
}

export async function merge(files) {
	const doc = await (await lib()).create();
	for (const f of files) {
		const src = await load(f);
		await copy(doc, src, src.getPageIndices());
	}
	return [await out(doc, 'merged.pdf')];
}

export async function split(file, text) {
	const src = await load(file), results = [];
	for (const pages of ranges(text, src.getPageCount())) {
		const doc = await (await lib()).create();
		await copy(doc, src, pages);
		const label = pages.length > 1 ? `${pages[0] + 1}-${pages.at(-1) + 1}` : pages[0] + 1;
		results.push(await out(doc, `${base(file)}-${label}.pdf`));
	}
	return results;
}

async function draw(file, scale, quality, each) {
	const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
	pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).href;
	const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
	const doc = await task.promise;
	for (let n = 1; n <= doc.numPages; n++) {
		const page = await doc.getPage(n), size = page.getViewport({ scale: 1 });
		const viewport = page.getViewport({ scale: Math.min(scale, 4000 / Math.max(size.width, size.height)) });
		const canvas = document.createElement('canvas');
		canvas.width = viewport.width;
		canvas.height = viewport.height;
		await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
		const blob = await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('page too large'))), 'image/jpeg', quality));
		await each(blob, n, size);
		canvas.width = 0; // frees memory straight away on ios
	}
	await task.destroy();
}

export async function toImages(file, level) {
	const results = [];
	await draw(file, [1, 2, 3][level], 0.9, (blob, n) => results.push({ name: `${base(file)}-${n}.jpg`, blob }));
	return results;
}

// redraws each page as a jpg, so text stops being selectable
export async function compress(file, level) {
	const doc = await (await lib()).create();
	await draw(file, [1, 1.5, 2][level], [0.5, 0.65, 0.8][level], async (blob, n, size) => {
		const img = await doc.embedJpg(await blob.arrayBuffer());
		doc.addPage([size.width, size.height]).drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
	});
	const made = await out(doc, `${base(file)}-small.pdf`);
	return [made.blob.size < file.size ? made : { name: file.name, blob: file, same: true }];
}
