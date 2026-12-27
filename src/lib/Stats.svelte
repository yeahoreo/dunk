<script>
	let { items } = $props();
	const done = $derived(items.filter((i) => i.blob));
	const before = $derived(done.reduce((n, i) => n + i.file.size, 0));
	const after = $derived(done.reduce((n, i) => n + i.blob.size, 0));
	const size = (b) => (b < 1e6 ? Math.round(b / 1e3) + ' kb' : (b / 1e6).toFixed(1) + ' mb');
</script>

<div class={["stats", { empty: !items.length }]}>
	<h2>this batch</h2>
	<dl>
		<dt>files</dt><dd>{done.length} of {items.length}</dd>
		<dt>before</dt><dd>{size(before)}</dd>
		<dt>after</dt><dd>{size(after)}</dd>
		<dt>{after > before ? 'added' : 'saved'}</dt><dd>{size(Math.abs(before - after))}</dd>
	</dl>
	<p class="dim">your files never leave this device.</p>
</div>
