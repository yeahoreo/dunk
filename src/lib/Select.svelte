<script>
	let { value = $bindable(), options, label, onchange } = $props();
	let open = $state(false), box;
	const text = (o) => o || 'auto';
	function pick(o) { open = false; if (o !== value) { value = o; onchange?.(); } }
	function key(e) {
		if (e.key === 'Escape') open = false;
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault();
		open = true;
		const all = [...box.querySelectorAll('li button')];
		const at = all.indexOf(document.activeElement), step = e.key === 'ArrowDown' ? 1 : -1;
		all[(at < 0 ? options.indexOf(value) : at + step + all.length) % all.length]?.focus();
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={['pick', { open }]} bind:this={box} onkeydown={key} onfocusout={(e) => { if (!box.contains(e.relatedTarget)) open = false; }}>
	<button aria-label={label} aria-expanded={open} onclick={(e) => { open = !open; e.currentTarget.focus(); }}>
		{text(value)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" /></svg>
	</button>
	<ul>
		{#each options as o}<li><button aria-current={o === value} onclick={() => pick(o)}>{text(o)}</button></li>{/each}
	</ul>
</div>
