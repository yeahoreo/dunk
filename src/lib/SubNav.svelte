<script>
	let { items, value = $bindable() } = $props();
</script>

<div class="subnav">
	{#each items as k}
		<button class={{ wide: k === 'shortcuts' }} aria-current={value === k ? 'page' : undefined} onclick={() => (value = k)}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path class="shaft" d="M4 12h16" /><path class="head" pathLength="1" d="M14 6l6 6-6 6" /></svg>{k}
		</button>
	{/each}
</div>
