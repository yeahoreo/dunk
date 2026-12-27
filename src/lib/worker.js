onmessage = async ({ data: { id, file, type, q, max, fill, small } }) => {
	try {
		const img = await createImageBitmap(file);
		// phones cap canvas area at about 16.7 megapixels
		const s = Math.min(1, max ? max / Math.max(img.width, img.height) : 1, Math.sqrt(16e6 / (img.width * img.height)));
		const c = new OffscreenCanvas(Math.round(img.width * s) || 1, Math.round(img.height * s) || 1);
		const x = c.getContext('2d');
		if (type === 'image/jpeg') { x.fillStyle = fill; x.fillRect(0, 0, c.width, c.height); }
		x.imageSmoothingQuality = 'high';
		x.drawImage(img, 0, 0, c.width, c.height);
		img.close();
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
		if (small && !max && blob.size >= file.size) blob = file;
		postMessage({ id, blob });
	} catch {
		postMessage({ id, error: true });
	}
};
