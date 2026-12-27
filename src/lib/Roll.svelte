<script>
	let { value } = $props();
	// keyed from the right, so the ones digit stays the ones digit
	const digits = $derived([...String(value)].map((d, i, a) => ({ d, k: a.length - i })));
</script>

<span class="roll" role="img" aria-label={value}>
	{#each digits as { d, k } (k)}
		<span class="slot" aria-hidden="true"><span style="translate: 0 {-d * 10}%">{#each Array(10) as _, n}<i>{n}</i>{/each}</span></span>
	{/each}
</span>
