// draws an image rotated in quarter turns and flipped, at a given scale
export function orient(img, { rot = 0, fx = false, fy = false } = {}, scale = 1, canvas) {
	const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
	canvas ??= new OffscreenCanvas(1, 1);
	canvas.width = rot % 2 ? h : w;
	canvas.height = rot % 2 ? w : h;
	const x = canvas.getContext('2d');
	x.translate(canvas.width / 2, canvas.height / 2);
	x.scale(fx ? -1 : 1, fy ? -1 : 1);
	x.rotate((rot * Math.PI) / 2);
	x.drawImage(img, -w / 2, -h / 2, w, h);
	return canvas;
}
