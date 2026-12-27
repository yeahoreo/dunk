<script>
	let open = $state(false), name = $state(''), rows = $state([]), ask = 0;

	export async function show(i) {
		const mine = ++ask, f = i.file;
		name = f.name;
		const base = [['type', f.type || 'unknown'], ['size', Math.max(1, Math.round(f.size / 1e3)) + ' kb'], ['modified', new Date(f.lastModified).toLocaleString()]];
		rows = base;
		open = true;
		const extra = [];
		try {
			const img = await createImageBitmap(i.src);
			extra.push(['dimensions', `${img.width} × ${img.height}`]);
			img.close();
		} catch {}
		try {
			const { default: exifr } = await import('exifr');
			const x = (await exifr.parse(f, { gps: true })) ?? {};
			const camera = [x.Make, x.Model].filter(Boolean).join(' ');
			if (camera) extra.push(['camera', camera]);
			if (x.DateTimeOriginal) extra.push(['taken', x.DateTimeOriginal.toLocaleString()]);
			if (x.FNumber) extra.push(['aperture', 'f/' + x.FNumber]);
			if (x.ExposureTime) extra.push(['shutter', x.ExposureTime < 1 ? `1/${Math.round(1 / x.ExposureTime)} s` : x.ExposureTime + ' s']);
			if (x.ISO) extra.push(['iso', x.ISO]);
			if (x.latitude != null) extra.push(['location', `${x.latitude.toFixed(5)}, ${x.longitude.toFixed(5)}`]);
		} catch {}
		if (mine === ask) rows = [...base, ...extra];
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class={['peek details', { open }]} role="dialog" aria-label="file details">
	<header><span>{name}</span><button class="icon x" aria-label="close" onclick={() => (open = false)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
	<dl>{#each rows as [k, v]}<dt>{k}</dt><dd>{v}</dd>{/each}</dl>
	<small>new files leave out camera and location details, unless compress keeps your original.</small>
</div>
