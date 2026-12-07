import { defineConfig } from 'vitest/config';

export default defineConfig({
    esbuild: {
        jsx: 'automatic'
    },
    test: {
        environment: 'jsdom',
        setupFiles: ['./src/test/setup.ts'],
        css: true,
        server: {
            deps: {
                inline: [/@primer\/react/, /@primer\/primitives/]
            }
        }
    }
});
