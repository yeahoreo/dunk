// formats a worker can't open get turned into png here first
export const isHeic = (f) => /\.(heic|heif)$/i.test(f.name) || /image\/hei[cf]/.test(f.type);
export const isSvg = (f) => f.type === 'image/svg+xml';

export async function decode(file) {
	if (isHeic(file)) {
		const { heicTo } = await import('heic-to');
		return heicTo({ blob: file, type: 'image/png' });
	}
	const url = URL.createObjectURL(file);
	try {
		const img = new Image();
		img.src = url;
		await img.decode();
		const c = document.createElement('canvas');
		c.width = img.naturalWidth || 1024;
		c.height = img.naturalHeight || 1024;
		c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
		return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), 'image/png'));
	} finally {
		URL.revokeObjectURL(url);
	}
}

export async function toPdf(blobs) {
	const { PDFDocument } = await import('pdf-lib');
	const pdf = await PDFDocument.create();
	for (const blob of blobs) {
		const img = await createImageBitmap(blob);
		const c = new OffscreenCanvas(img.width, img.height);
		const x = c.getContext('2d');
		x.fillStyle = '#fff';
		x.fillRect(0, 0, c.width, c.height);
		x.drawImage(img, 0, 0);
		const jpg = await pdf.embedJpg(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.92 })).arrayBuffer());
		pdf.addPage([jpg.width, jpg.height]).drawImage(jpg, { x: 0, y: 0, width: jpg.width, height: jpg.height });
		img.close();
	}
	return new Blob([await pdf.save()], { type: 'application/pdf' });
}
