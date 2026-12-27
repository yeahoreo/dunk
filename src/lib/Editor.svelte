<script>
	import { tick } from 'svelte';
	import { orient } from './orient.js';
	let { onapply } = $props();
	let open = $state(false), edit = $state({ rot: 0, fx: false, fy: false, crop: null }), name = $state(''), canvas, img, item, from;

	export async function show(i) {
		item = i; name = i.file.name;
		edit = { rot: 0, fx: false, fy: false, crop: null, ...$state.snapshot(i.edit) };
		img = await createImageBitmap(i.src);
		open = true;
		await tick();
		draw();
	}
	const draw = () => orient(img, edit, Math.min(1, 1400 / Math.max(img.width, img.height)), canvas);
	function turn(change) { Object.assign(edit, change, { crop: null }); draw(); }
	function ratio(r) {
		const real = canvas.width / canvas.height;
		const w = Math.min(1, r / real), h = Math.min(1, real / r);
		edit.crop = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
	}
	const at = (e) => {
		const b = canvas.getBoundingClientRect();
		return [Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))];
	};
	function down(e) {
		const [x, y] = at(e), c = edit.crop;
		const inside = c && x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h;
		from = { x, y, move: inside && { ...c } };
		e.currentTarget.setPointerCapture(e.pointerId);
	}
	function move(e) {
		if (!from) return;
		const [x, y] = at(e), c = from.move;
		edit.crop = c
			? { ...c, x: Math.max(0, Math.min(1 - c.w, c.x + x - from.x)), y: Math.max(0, Math.min(1 - c.h, c.y + y - from.y)) }
			: { x: Math.min(x, from.x), y: Math.min(y, from.y), w: Math.abs(x - from.x), h: Math.abs(y - from.y) };
	}
	function up() {
		from = null;
		if (edit.crop && (edit.crop.w < 0.02 || edit.crop.h < 0.02)) edit.crop = null;
	}
	function apply() {
		const e = $state.snapshot(edit);
		onapply(item, e.rot || e.fx || e.fy || e.crop ? e : null);
		open = false;
	}
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class={['peek editor', { open }]} role="dialog" aria-label="edit image">
	<header><span>{name}</span><button class="icon x" aria-label="close" onclick={() => (open = false)}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
	<div class="board">
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="frame" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
			<canvas bind:this={canvas}></canvas>
			{#if edit.crop}
				<i style="left:{edit.crop.x * 100}%;top:{edit.crop.y * 100}%;width:{edit.crop.w * 100}%;height:{edit.crop.h * 100}%"></i>
			{/if}
		</div>
	</div>
	<div class="btns">
		<button onclick={() => turn({ rot: (edit.rot + (edit.fx !== edit.fy ? 3 : 1)) % 4 })}>rotate</button>
		<button onclick={() => turn({ fx: !edit.fx })}>flip sideways</button>
		<button onclick={() => turn({ fy: !edit.fy })}>flip upside down</button>
		<button onclick={() => ratio(1)}>1:1</button>
		<button onclick={() => ratio(4 / 5)}>4:5</button>
		<button onclick={() => ratio(16 / 9)}>16:9</button>
		<button onclick={() => turn({ rot: 0, fx: false, fy: false })}>reset</button>
		<button class="go" onclick={apply}>apply</button>
	</div>
</div>
