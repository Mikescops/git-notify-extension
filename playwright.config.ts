import { defineConfig } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    outputDir: 'test-results',
    fullyParallel: false,
    workers: 1,
    timeout: 45_000,
    expect: {
        timeout: 10_000
    },
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        trace: 'off',
        screenshot: 'off',
        video: 'off',
        animations: 'disabled'
    }
});
