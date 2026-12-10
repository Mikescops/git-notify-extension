import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test as base, chromium, type BrowserContext, type Page } from '@playwright/test';
import { denseQuickProjects, gitlabProjectApiPayload } from './data';
import { clearGitLabAlarms } from '../helpers/storage';

type Manifest = {
    action?: { default_popup?: string };
    options_ui?: { page?: string };
};

type ExtensionFixtures = {
    context: BrowserContext;
    extensionId: string;
    popupUrl: string;
    optionsUrl: string;
    openPopup: () => Promise<Page>;
    openOptions: () => Promise<Page>;
};

const extensionPath = path.resolve(process.env.PLAYWRIGHT_EXTENSION_PATH ?? 'dist/mv3');
const avatarsDir = path.join(process.cwd(), 'e2e/fixtures/avatars');
const fallbackAvatar = path.join(avatarsDir, 'ada.png');

const avatarForUrl = (url: string): string => {
    try {
        const filename = path.basename(new URL(url).pathname);
        const local = path.join(avatarsDir, filename);
        if (filename && fs.existsSync(local)) {
            return local;
        }
    } catch {
        // Invalid avatar URLs still get a portrait so the list is not empty.
    }
    return fallbackAvatar;
};

const readManifestPaths = () => {
    const manifestPath = path.join(extensionPath, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
        throw new Error(
            `Extension build not found at ${extensionPath}. Run pnpm build:dev or set PLAYWRIGHT_EXTENSION_PATH.`
        );
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Manifest;
    const popup = manifest.action?.default_popup;
    const options = manifest.options_ui?.page;
    if (!popup || !options) {
        throw new Error('Built manifest is missing action.default_popup or options_ui.page');
    }
    return { popup, options };
};

export const test = base.extend<ExtensionFixtures>({
    context: async ({}, use) => {
        const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-notify-pw-'));
        const context = await chromium.launchPersistentContext(userDataDir, {
            channel: 'chromium',
            headless: true,
            args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
        });

        await context.route(/^https?:\/\//, async (route) => {
            if (route.request().resourceType() === 'image') {
                await route.fulfill({
                    path: avatarForUrl(route.request().url()),
                    contentType: 'image/png'
                });
                return;
            }
            const url = new URL(route.request().url());
            if (url.hostname === 'gitlab.example.com') {
                const json =
                    url.pathname === '/api/v4/user' || url.pathname === '/api/v4/users'
                        ? { id: 1, name: 'Ada Lovelace', username: 'ada' }
                        : url.pathname.includes('/contributed_projects')
                          ? denseQuickProjects.workedOn.map(gitlabProjectApiPayload)
                          : url.searchParams.get('starred') === 'true'
                            ? denseQuickProjects.favorites.map(gitlabProjectApiPayload)
                            : [];
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify(json)
                });
                return;
            }
            await route.continue();
        });

        await use(context);
        await context.close();
        fs.rmSync(userDataDir, { recursive: true, force: true });
    },
    extensionId: async ({ context }, use) => {
        let [background] = context.serviceWorkers();
        if (!background) {
            background = await context.waitForEvent('serviceworker');
        }
        const extensionId = new URL(background.url()).host;
        await use(extensionId);
    },
    popupUrl: async ({ extensionId }, use) => {
        const { popup } = readManifestPaths();
        await use(`chrome-extension://${extensionId}/${popup}`);
    },
    optionsUrl: async ({ extensionId }, use) => {
        const { options } = readManifestPaths();
        await use(`chrome-extension://${extensionId}/${options}`);
    },
    openPopup: async ({ context, popupUrl }, use) => {
        await use(async () => {
            const page = await context.newPage();
            await page.setViewportSize({ width: 700, height: 640 });
            await page.goto(popupUrl);
            await clearGitLabAlarms(page);
            return page;
        });
    },
    openOptions: async ({ context, optionsUrl }, use) => {
        await use(async () => {
            const page = await context.newPage();
            await page.setViewportSize({ width: 560, height: 900 });
            await page.goto(optionsUrl);
            await clearGitLabAlarms(page);
            return page;
        });
    }
});

export const expect = test.expect;
