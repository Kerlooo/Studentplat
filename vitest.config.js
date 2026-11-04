import { defineConfig } from 'vitest/config';

// Configurazione separata da vite.config.js: i test unitari coprono solo moduli JS puri
// e non hanno bisogno del plugin SvelteKit. Gli alias `#lib/*` sono subpath imports di Node.
export default defineConfig({
	test: {
		environment: 'node',
		include: ['src/**/*.test.js']
	}
});
