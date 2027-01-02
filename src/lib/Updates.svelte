<script>
	// newest first. add a release at the top
	const releases = [
		["4.7", "dunk-chan moves in", {"new": ["dunk has a mascot. Dunk-chan is a catgirl with messy brown hair and sneakers who sits on top of the queue with her legs dangling over it, dunking a cookie in a glass of milk. She only shows up when you open the queue, so the tool pages stay as clear as before."], "changed": ["The changelog arrows now stay at the sides of the screen, so you can jump to an older or newer release from anywhere on the page instead of scrolling to the bottom."], "details": [["Her artwork is a WebP of about 47 KB, so it barely affects loading.", "She has a soft drop shadow and rises into place as the queue opens.", "On phones she is smaller, and the queue leaves room for her legs so nothing is covered."]]}, "december 30, 2026"],
		["4.6.1", "meet dunk-chan", {"new": ["The queue has company. A catgirl with very messy hair now sits on top of it, on the right, dunking a cookie while your files convert. She stays inside the queue, so the tool pages are as clear as before."]}],
		["4.6", "drop anywhere", {"new": ["Drag a file onto any page and the whole screen becomes the drop target. dunk sends images, audio, video and pdfs to the right tool and takes you there.", "The queue is always in the corner. It shows progress for audio, lets you cancel or remove a file, and downloads everything that is ready as one zip.", "Settings and options now have a short line explaining what each one does."], "details": [["drag overlay covers every page", "images, audio, video and pdf are sorted automatically", "audio shows a percentage while it encodes", "download all makes a single zip", "sliders in settings no longer spill out on phones"]]}],
		["4.5.1", "a switch that stays put", {"fixed": ["The images, audio and pdf switch slid left and right as the title beside it changed length. It now stays in the same spot on both convert and compress. Pages also keep room for the scrollbar, so nothing shifts when you move between a short page and a tall one."]}],
		["4.5", "trim, shrink and pull out audio", {"new": ["Each audio file has a trim button. You see its waveform, drag the start and end, listen to the selection and apply it. Your original stays as it was.", "Compress now has an images and audio switch. Audio is saved as a smaller mp3 at 64, 96 or 128 kbps, and you keep the original if that would not save anything.", "Drop a video into convert audio to take just its sound. This depends on what your browser can read, so some video files will not work."], "details": [["waveform trim with draggable ends and playback", "compressed audio at 64, 96 or 128 kbps", "video files accepted as audio input"]]}],
		["4.0", "pdf tools", {"new": ["Convert now has a pdf option beside images and audio. Merge several pdfs into one and reorder them first with the arrows. Split a pdf into single pages, or give ranges like 1-3, 5 to get exactly those.", "Pages can be saved as jpg images at three sharpness levels. Shrink makes a large pdf smaller by redrawing each page as an image, which suits scans but means the text can no longer be selected. If it would not get smaller, you keep the original."], "changed": ["The images, audio and pdf switch now sits next to the page title, since it changes the whole page."], "details": [["merge with reorder arrows", "split by page or by range", "pdf pages to jpg at three sharpness levels", "shrink keeps the original when it would not help"]]}],
		["3.8", "names, details and folders", {"new": ["You can now decide how finished files are named. Under settings, files, type a pattern using {name} for the original name, {n} for the position in the list and {date} for today. It replaces the old add -dunk switch, and anyone who had that on keeps the same names.", "Each image has a details button showing its type, size and dimensions, plus the camera, date, exposure and location if the photo carries them. You can also drop a whole folder onto the page, or pick one, and dunk takes every image inside, including subfolders."], "changed": ["The side menus in settings and about use icons instead of slashes and arrows."]}],
		["3.7", "quieter lines, fuller notes", {"fixed": ["The two-option switches in settings, like theme and open on, shrank as soon as you changed them and cut off their labels. They now keep the same width whichever side is selected."], "changed": ["There are far fewer divider lines. A single line now sits under each section heading, and the rows below it are separated by space, so pages are easier to scan. The changelog is also written out properly, so you can see what each release actually did."]}],
		["3.6", "a calmer tool page", {"changed": ["The guides and batch totals had made the convert and compress pages feel crowded, so they are gone from there. You get the drop zone, your files and the options, and nothing else. The guides now live under about, in the tips section.", "Settings and about are split into sub-categories with their own side menu, so you only see one group at a time. Updates became a full changelog with a page for every release."]}],
		["3.5", "crop, rotate, flip and watermark", {"new": ["Every image now has an edit button. Drag your own crop or pick 1:1, 4:5 or 16:9, rotate in quarter turns, and flip sideways or upside down. The edit is applied when the file is converted, and your original stays untouched.", "You can also type a watermark and place it bottom left, centre or right. It is added to every image in that tab."], "changed": ["On phones each file takes two lines, so the buttons are no longer squeezed together."], "details": [["free crop and three preset shapes", "rotate and flip in both directions", "watermark in three positions"]]}],
		["3.4", "filling the gaps", {"new": ["Added short guides to the tool pages, a running total of how much space a batch saved, a questions section in about, and a list of what is coming next."]}],
		["3.3", "iphone and safari", {"fixed": ["The compare view opens full screen again, and you can drag anywhere on the picture instead of hunting for a handle. Tapping the resize field no longer zooms the page on iPhone, and content keeps clear of the notch."], "changed": ["Settings was regrouped so related options sit together."]}],
		["3.2", "built for phones too", {"new": ["A queue button shows the files from every tab in one place, each with its own save button. An updates page was added."], "changed": ["Phones got their own layout: rounded panels, bigger touch targets and a shorter drop zone, instead of a squeezed copy of the desktop page."]}],
		["3.1", "make it yours", {"new": ["Pick an accent colour, turn the halftone dots off, or square off every corner. Set default audio options, download files automatically, choose which page opens first, and export or import your settings. Clicking the logo now takes you to convert."]}],
		["3.0", "audio joins in", {"new": ["A switch on the convert page moves between images and audio. Turn mp3, wav, ogg, m4a or flac files into mp3, wav or ogg at low, mid or high quality. It all runs on your device.", "The default browser dropdowns were replaced with ones that match the rest of dunk."]}],
		["2.0", "more image formats", {"new": ["Photos straight from an iPhone in heic, and svg drawings, can now be converted. avif works as both input and output for very small files. Finished images can be saved together as a single pdf."]}],
		["1.4", "a proper phone bar", {"new": ["A floating bar with large icons and small labels for phones. Settings gained default format, resize, file naming, reduce motion and reset, and about was filled out."]}],
		["1.2", "compare and go offline", {"new": ["Click a finished thumbnail to compare before and after. Each file can have its own format, there are keyboard shortcuts, and dunk keeps working without a connection after your first visit."]}],
		["1.1", "compress and a side rail", {"new": ["Compress got its own tab, which keeps each file in its format and makes it smaller. The page was spread out with a side rail, rounded corners and an oled black theme."]}],
		["1.0", "hello, dunk", {"new": ["The first version. Convert between png, jpg and webp by dropping files in, set the quality, resize if you like, and download them one by one or as a zip. Nothing is ever uploaded."]}]
	];
	let at = $state(0);
	const go = (n) => { at = n; scrollTo({ top: 0, behavior: 'smooth' }); };
</script>

<div class="changelog">
	{#each releases as [v, title, groups, date = 'december 27, 2026'], n}
		<article class={{ on: at === n }}>
			<p class="meta"><b>{v}</b>{date}</p>
			<h1>{title}</h1>
			<svg class="banner" viewBox="0 0 640 260" aria-hidden="true">
				<pattern id="dots{n}" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" /></pattern>
				<rect width="640" height="260" fill="url(#dots{n})" />
				<g transform="translate({200 + (n % 5) * 60} {128 - (n % 4) * 6}) rotate({(n % 6) * 14 - 12})">
					<circle class="cookie-fill" r="72" /><circle r="56" stroke-dasharray="3 9" />
					<path d="M-24-20h1M18-28h1M26 14h1M-14 24h1M0 0h1" stroke-width="10" />
				</g>
				<path class="milk" d="M0 176q40-22 80 0t80 0t80 0t80 0t80 0t80 0t80 0t80 0V260H0z" />
			</svg>
			{#each Object.entries(groups) as [group, lines]}
				<h2>{group}</h2>
				{#each lines as line}{#if Array.isArray(line)}<ul>{#each line as point}<li>{point}</li>{/each}</ul>{:else}<p>{line}</p>{/if}{/each}
			{/each}
			<h2>all changes are on github</h2>
			<p>Every release is made of ordinary commits, so you can read <a href="https://github.com/yeahoreo/dunk/commits/main" target="_blank" rel="noreferrer">the full history</a> for the exact code changes.</p>
			<p class="sign">enjoy the update, and dunk responsibly.</p>
		</article>
	{/each}
	<div class="pager">
		<button disabled={at === 0} onclick={() => go(at - 1)}>← {releases[at - 1]?.[0] ?? 'newer'}</button>
		<button disabled={at === releases.length - 1} onclick={() => go(at + 1)}>{releases[at + 1]?.[0] ?? 'older'} →</button>
	</div>
</div>
