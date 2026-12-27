<script>
	let { kind } = $props();
	const all = {
		images: {
			steps: ['drop or pick your images', 'choose a format', 'download one, a zip or a pdf'],
			guide: [['jpg', 'photos, opens everywhere'], ['png', 'sharp edges and transparency'], ['webp', 'small, great for websites'], ['avif', 'smaller still, slower to make'], ['heic', 'iphone photos, input only'], ['svg', 'vector art, input only']],
			tips: ['click a finished thumbnail to compare', 'each file can have its own format', 'paste a screenshot with ctrl v']
		},
		compress: {
			steps: ['drop or pick your images', 'lower the quality until happy', 'download the smaller files'],
			guide: [['jpg', 'saved again at lower quality'], ['webp', 'saved again at lower quality'], ['avif', 'slow, but very small'], ['png', 'uses fewer colours']],
			tips: ['resize for the biggest savings', 'files that would grow are left alone', 'click a thumbnail to check the damage']
		},
		audio: {
			steps: ['drop or pick your audio', 'choose a format and quality', 'download one or a zip'],
			guide: [['mp3', 'plays everywhere'], ['wav', 'lossless and large'], ['ogg', 'small, less widely supported'], ['m4a', 'input only'], ['flac', 'input only']],
			tips: ['wav cannot restore lost quality', 'high mp3 is 320 kbps', 'long files need a lot of memory']
		}
	};
	const d = $derived(all[kind]);
</script>

<div class="info-grid">
	<section>
		<h2>how it works</h2>
		<ol>{#each d.steps as s, n}<li><b>{n + 1}</b>{s}</li>{/each}</ol>
	</section>
	<section>
		<h2>formats</h2>
		<dl>{#each d.guide as [k, v]}<dt>{k}</dt><dd>{v}</dd>{/each}</dl>
	</section>
	<section>
		<h2>good to know</h2>
		<ol>{#each d.tips as t}<li>{t}</li>{/each}</ol>
	</section>
</div>
