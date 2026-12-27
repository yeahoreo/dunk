<script>
	// newest first. add a release at the top
	const releases = [
		['3.6', 'a calmer tool page', { changed: ['the tool pages are back to just your files and options', 'settings and about are split into sub-categories', 'updates is now a full changelog with a page per release'] }],
		['3.5', 'crop, rotate, flip and watermark', { new: ['crop freely or at 1:1, 4:5 and 16:9', 'rotate and flip any image before converting', 'add a text watermark bottom left, centre or right'], changed: ['file rows take two lines on phones'] }],
		['3.0', 'audio joins in', { new: ['convert to mp3, wav or ogg', 'm4a and flac can be used as input', 'themed dropdowns'], later: ['3.1 added accent colours and more settings', '3.2 added the queue and a layout made for phones', '3.3 fixed compare and several iphone issues', '3.4 added guides and questions'] }],
		['2.0', 'more image formats', { new: ['heic and svg input', 'avif input and output', 'save finished images as one pdf'] }],
		['1.0', 'hello, dunk', { new: ['convert png, jpg and webp in your browser', 'resize, quality and zip download'], later: ['1.1 added compress, the side rail and oled black', '1.2 added compare, per-file formats and offline use', '1.4 added the phone tab bar'] }]
	];
	let at = $state(0);
	const go = (n) => { at = n; scrollTo({ top: 0, behavior: 'smooth' }); };
</script>

<div class="changelog">
	{#each releases as [v, title, groups], n}
		<article class={{ on: at === n }}>
			<p class="meta"><b>{v}</b>december 27, 2026</p>
			<h1>{title}</h1>
			<svg class="banner" viewBox="0 0 640 260" aria-hidden="true">
				<pattern id="dots{n}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" /></pattern>
				<rect width="640" height="260" fill="url(#dots{n})" />
				<g transform="translate({200 + n * 60} {128 - n * 6}) rotate({n * 14 - 12})">
					<circle class="cookie-fill" r="72" /><circle r="56" stroke-dasharray="3 9" />
					<path d="M-24-20h1M18-28h1M26 14h1M-14 24h1M0 0h1" stroke-width="10" />
				</g>
				<path class="milk" d="M0 176q40-22 80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0V260H0z" />
			</svg>
			{#each Object.entries(groups) as [group, lines]}
				<h2>{group === 'later' ? 'also in this series' : group}</h2>
				<ul>{#each lines as line}<li>{line}</li>{/each}</ul>
			{/each}
		</article>
	{/each}
	<div class="pager">
		<button disabled={at === 0} onclick={() => go(at - 1)}>← {releases[at - 1]?.[0] ?? 'newer'}</button>
		<button disabled={at === releases.length - 1} onclick={() => go(at + 1)}>{releases[at + 1]?.[0] ?? 'older'} →</button>
	</div>
</div>
