// decides which tool a dropped file belongs to
export function kindOf(f) {
	if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) return 'pdf';
	if (/^(audio|video)\//.test(f.type) || /\.(mp3|wav|ogg|m4a|flac|mp4|mov|webm)$/i.test(f.name)) return 'audio';
	return 'images';
}
