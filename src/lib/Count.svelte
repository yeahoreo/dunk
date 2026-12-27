<script>
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	let { from, to, format } = $props();
	const still = typeof matchMedia !== 'undefined' && (document.documentElement.dataset.calm === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches);
	// svelte-ignore state_referenced_locally
	const n = new Tween(from, { duration: still ? 0 : 600, easing: cubicOut });
	$effect(() => { n.target = to; });
</script>

{format(n.current)}
