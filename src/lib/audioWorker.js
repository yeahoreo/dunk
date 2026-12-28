import { createMp3Encoder, createOggEncoder } from 'wasm-media-encoders';

function wav(ch, rate) {
	const n = ch[0].length, size = n * ch.length * 2, v = new DataView(new ArrayBuffer(44 + size));
	const str = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
	str(0, 'RIFF'); v.setUint32(4, 36 + size, true); str(8, 'WAVEfmt ');
	v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch.length, true);
	v.setUint32(24, rate, true); v.setUint32(28, rate * ch.length * 2, true);
	v.setUint16(32, ch.length * 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, size, true);
	let at = 44;
	for (let i = 0; i < n; i++)
		for (const c of ch) { v.setInt16(at, Math.max(-1, Math.min(1, c[i])) * 32767, true); at += 2; }
	return [v.buffer];
}

onmessage = async ({ data: { id, ch, rate, format, level, kbps } }) => {
	try {
		let parts;
		if (format === 'wav') parts = wav(ch, rate);
		else {
			const mp3 = format === 'mp3';
			const enc = await (mp3 ? createMp3Encoder() : createOggEncoder());
			enc.configure({ channels: ch.length, sampleRate: rate, ...(mp3 ? { bitrate: kbps ?? [128, 192, 320][level] } : { vbrQuality: [2, 5, 8][level] }) });
			parts = [];
			// the encoder reuses its buffer, so copy every chunk
			for (let i = 0; i < ch[0].length; i += 65536) postMessage({ id, progress: Math.max(0.01, i / ch[0].length) }), parts.push(enc.encode(ch.map((c) => c.subarray(i, i + 65536))).slice());
			parts.push(enc.finalize().slice());
		}
		postMessage({ id, blob: new Blob(parts, { type: { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg' }[format] }) });
	} catch {
		postMessage({ id, error: true });
	}
};
