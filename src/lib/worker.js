import { orient } from './orient.js';

onmessage = async ({ data: { id, file, type, q, max, fill, small, edit, mark, pos } }) => {
	try {
		let img = await createImageBitmap(file);
		if (edit) {
			const o = orient(img, edit), k = edit.crop ?? { x: 0, y: 0, w: 1, h: 1 };
			img.close();
			img = await createImageBitmap(o, Math.round(k.x * o.width), Math.round(k.y * o.height), Math.max(1, Math.round(k.w * o.width)), Math.max(1, Math.round(k.h * o.height)));
		}
		// phones cap canvas area at about 16.7 megapixels
		const s = Math.min(1, max ? max / Math.max(img.width, img.height) : 1, Math.sqrt(16e6 / (img.width * img.height)));
		const c = new OffscreenCanvas(Math.round(img.width * s) || 1, Math.round(img.height * s) || 1);
		const x = c.getContext('2d');
		if (type === 'image/jpeg') { x.fillStyle = fill; x.fillRect(0, 0, c.width, c.height); }
		x.imageSmoothingQuality = 'high';
		x.drawImage(img, 0, 0, c.width, c.height);
		img.close();
		if (mark) {
			const px = Math.max(12, Math.round(c.width / 28));
			x.font = `500 ${px}px sans-serif`;
			x.textAlign = pos;
			x.fillStyle = 'rgba(255,255,255,.85)';
			x.shadowColor = 'rgba(0,0,0,.6)';
			x.shadowBlur = px / 5;
			x.fillText(mark, { left: px, center: c.width / 2, right: c.width - px }[pos], c.height - px, c.width - px * 2);
		}
		let blob;
		if (small && type === 'image/png') { // fewer colours is what actually shrinks a png
			const { default: UPNG } = await import('upng-js');
			const px = x.getImageData(0, 0, c.width, c.height).data;
			blob = new Blob([UPNG.encode([px.buffer], c.width, c.height, q >= 100 ? 0 : Math.round(16 + q * 2.4))], { type });
		} else blob = await c.convertToBlob({ type, quality: q / 100 });
		if (blob.type !== type) { // no canvas avif export, and no webp in safari
			const { encode } = type === 'image/avif' ? await import('@jsquash/avif') : await import('@jsquash/webp');
			blob = new Blob([await encode(x.getImageData(0, 0, c.width, c.height), { quality: q })], { type });
		}
		if (small && !max && !edit && !mark && blob.size >= file.size) blob = file;
		postMessage({ id, blob });
	} catch {
		postMessage({ id, error: true });
	}
};
