<script>
	let { items, value = $bindable() } = $props();
	const icons = {
		images: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
		look: 'M12 4a8 8 0 1 0 0 16c3 0 0-4 3-5s5 0 5-3c0-5-4-8-8-8M8 10h.5M11 8h.5',
		audio: 'M10 17V5l9-2v12M10 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
		files: 'M4 6h6l2 2h8v11H4z',
		overview: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 11v5M12 8h.5',
		formats: 'M7 3h7l4 4v14H7zM14 3v4h4',
		tips: 'M9 17h6M10 20h4M12 4a5 5 0 0 0-3 9l0 1h6l0-1a5 5 0 0 0-3-9',
		questions: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18h.5',
		shortcuts: 'M3 7h18v10H3zM7 11h.5M11 11h.5M15 11h.5M8 14h8'
	};
</script>

<div class="subnav">
	{#each items as k}
		<button class={{ wide: k === 'shortcuts' }} aria-current={value === k ? 'page' : undefined} onclick={() => (value = k)}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[k]} /></svg>{k}
		</button>
	{/each}
</div>
