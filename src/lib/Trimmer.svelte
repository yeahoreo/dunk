<script>
	import { tick } from 'svelte';
	let { onapply } = $props();
	let open = $state(false), name = $state(''), from = $state(0), to = $state(1), length = $state(0), canvas, player, url = $state(''), item, held;
	const time = (f) => { const s = f * length; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };

	export async function show(i) {
		item = i; name = i.file.name;
		({ from, to } = i.trim ?? { from: 0, to: 1 });
		const a = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await i.file.arrayBuffer());
		length = a.duration;
		URL.revokeObjectURL(url);
		url = URL.createObjectURL(i.file);
		open = true;
		await tick();
		const data = a.getChannelData(0), x = canvas.getContext('2d'), step = Math.floor(data.length / 200) || 1;
		x.clearRect(0, 0, canvas.width, canvas.height);
		x.fillStyle = getComputedStyle(canvas).color;
		for (let n = 0; n < 200; n++) {
			let peak = 0.01;
			for (let k = n * step; k < (n + 1) * step && k < data.length; k += 20) peak = Math.max(peak, Math.abs(data[k]));
			x.fillRect(n * 4, 80 - peak * 78, 2, peak * 156);
		}
	}
	// the finger moves whichever end is closest
	function drag(e) {
		const box = e.currentTarget.getBoundingClientRect();
		const at = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
		if (e.type === 'pointerdown') { held = Math.abs(at - from) < Math.abs(at - to) ? 'from' : 'to'; e.currentTarget.setPointerCapture(e.pointerId); }
		if (held === 'from') from = Math.min(at, to - 0.01);
		else to = Math.max(at, from + 0.01);
	}
	function close() { open = false; player?.pause(); }
	function play() { player.currentTime = from * length; player.play(); }
	function apply() { onapply(item, from > 0 || to < 1 ? { from, to } : null); close(); }
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && close()} />

<div class={['peek editor', { open }]} role="dialog" aria-label="trim audio">
	<header><span>{name}</span><button class="icon x" aria-label="close" onclick={close}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
	<div class="board">
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="wave" onpointerdown={drag} onpointermove={(e) => e.buttons && drag(e)}>
			<canvas bind:this={canvas} width="800" height="160"></canvas>
			<i style="left:{from * 100}%;width:{(to - from) * 100}%"></i>
		</div>
		<small>{time(from)} to {time(to)}</small>
	</div>
	<audio bind:this={player} src={url} ontimeupdate={() => player.currentTime >= to * length && player.pause()}></audio>
	<div class="btns">
		<button onclick={play}>play</button>
		<button onclick={() => player.pause()}>pause</button>
		<button onclick={() => { from = 0; to = 1; }}>reset</button>
		<button class="go" onclick={apply}>apply</button>
	</div>
</div>
