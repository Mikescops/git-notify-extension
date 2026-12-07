import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vitest/config';

const resolveGeneratedConfig = (): Plugin => ({
    name: 'resolve-generated-config',
    resolveId(id) {
        if (id.replace(/\\/g, '/').endsWith('/config/config')) {
            return path.resolve(__dirname, 'src/config/config.prod.ts');
        }
        return null;
    }
});

const parcelBundleText = (): Plugin => ({
    name: 'parcel-bundle-text',
    resolveId(id, importer) {
        if (!id.startsWith('bundle-text:')) {
            return null;
        }
        const spec = id.slice('bundle-text:'.length);
        return `\0bundle-text:${importer ? path.resolve(path.dirname(importer), spec) : spec}`;
    },
    load(id) {
        if (!id.startsWith('\0bundle-text:')) {
            return null;
        }
        return `export default ${JSON.stringify(fs.readFileSync(id.slice('\0bundle-text:'.length), 'utf8'))}`;
    }
});

export default defineConfig({
    plugins: [resolveGeneratedConfig(), parcelBundleText()],
    esbuild: {
        jsx: 'automatic'
    },
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}'],
        setupFiles: ['./src/test/setup.ts'],
        css: true,
        server: {
            deps: {
                inline: [/@primer\/react/, /@primer\/primitives/]
            }
        }
    }
});
