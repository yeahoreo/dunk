import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
export default { plugins: [sveltekit({ adapter: adapter(), prerender: { handleMissingId: 'ignore' } })], worker: { format: 'es' }, optimizeDeps: { exclude: ['@jsquash/webp', '@jsquash/avif'] } };
