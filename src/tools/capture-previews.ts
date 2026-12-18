/**
 * Capture extension screens into previews/*.png for store listing art.
 *
 *   pnpm run store:preview -- --list
 *   pnpm run store:preview -- options
 *   pnpm run store:preview -- reviews issues todos
 *   pnpm run store:preview -- all --promo
 *
 * Requires a built MV3 bundle (pnpm run build:prod) and Playwright Chromium.
 */
import { execFileSync } from 'child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, type BrowserContext, type Page } from '@playwright/test';
import { TabId } from '../common/types';
import {
    defaultConfiguration,
    emptyAccountData,
    gitlabProjectApiPayload,
    gitlabPipelineRoutePayload,
    pipelineScreenshotAccountData,
    populatedAccountData,
    populatedPipelineSteps,
    populatedQuickProjects,
    testAccount,
    tokenMissingError
} from '../../e2e/fixtures/data';
import { applyStorage } from '../../e2e/helpers/storage';

const ROOT = process.cwd();
const EXTENSION_PATH = path.resolve(process.env.PLAYWRIGHT_EXTENSION_PATH ?? path.join(ROOT, 'dist/mv3'));
const AVATARS_DIR = path.join(ROOT, 'e2e/fixtures/avatars');
const FALLBACK_AVATAR = path.join(AVATARS_DIR, 'ada.png');
const DEFAULT_OUT = path.join(ROOT, 'previews');

type Theme = 'light' | 'dark';
type ScreenPage = 'popup' | 'options';

interface ScreenDef {
    id: string;
    aliases: string[];
    preview: string;
    page: ScreenPage;
    store: boolean;
    description: string;
    defaultTab?: TabId;
    emptyInbox?: boolean;
    onboarding?: boolean;
    optionsPrefix?: boolean;
    prepare?: (page: Page) => Promise<void>;
    ready: (page: Page) => Promise<void>;
}

const screens: ScreenDef[] = [
    {
        id: 'reviews',
        aliases: ['to_review', 'to-review'],
        preview: 'preview-reviews.png',
        page: 'popup',
        store: true,
        description: 'To Review tab',
        defaultTab: 'to_review',
        ready: async (page) => {
            await page.getByText('Fix the pipeline timeout').waitFor();
            await page.locator('.mrApproved', { hasText: 'Restore relative avatar URLs' }).waitFor();
        }
    },
    {
        id: 'under-review',
        aliases: ['under_review'],
        preview: 'preview-under-review.png',
        page: 'popup',
        store: true,
        description: 'Under Review tab',
        defaultTab: 'under_review',
        ready: async (page) => {
            await page.locator('.mrApproved', { hasText: 'Document the polling interval' }).waitFor();
            await page.getByText('Clip popup screenshots to content').waitFor();
        }
    },
    {
        id: 'issues',
        aliases: [],
        preview: 'preview-issues.png',
        page: 'popup',
        store: true,
        description: 'Issues tab',
        defaultTab: 'issues',
        ready: async (page) => {
            await page.getByText('Broken login form').waitFor();
        }
    },
    {
        id: 'todos',
        aliases: ['todo', 'todo-list', 'todo_list'],
        preview: 'preview-todo.png',
        page: 'popup',
        store: true,
        description: 'To-Do List tab',
        defaultTab: 'todo_list',
        ready: async (page) => {
            await page.getByText('Cannot be merged').waitFor();
            await page.getByText('Ada Lovelace assigned you').first().waitFor();
        }
    },
    {
        id: 'description',
        aliases: [],
        preview: 'preview-description.png',
        page: 'popup',
        store: true,
        description: 'First merge request with description expanded',
        defaultTab: 'to_review',
        prepare: async (page) => {
            await page.getByText('Fix the pipeline timeout').waitFor();
            await page.getByRole('button', { name: 'Toggle description' }).first().click();
        },
        ready: async (page) => {
            await page.locator('.markdownContent li', { hasText: 'Cache node_modules' }).waitFor();
            await page.locator('.markdownContent blockquote').waitFor();
            await page.locator('.markdownContent table').waitFor();
        }
    },
    {
        id: 'options',
        aliases: [],
        preview: 'preview-options.png',
        page: 'options',
        store: true,
        description: 'Options page with a seeded account',
        optionsPrefix: true,
        ready: async (page) => {
            await page.getByRole('heading', { name: 'General' }).waitFor();
            await page.locator('.accountIdentity').waitFor();
            await page.getByRole('checkbox', { name: 'Sum into one number' }).waitFor();
        }
    },
    {
        id: 'drafts',
        aliases: [],
        preview: 'preview-drafts.png',
        page: 'popup',
        store: false,
        description: 'Drafts tab',
        defaultTab: 'drafts',
        ready: async (page) => {
            await page.getByText('Experiment with a denser empty state').waitFor();
        }
    },
    {
        id: 'pick',
        aliases: [],
        preview: 'preview-pick.png',
        page: 'popup',
        store: false,
        description: 'Pick reviewer tab',
        defaultTab: 'pick',
        ready: async (page) => {
            await page.getByText('Select a group').waitFor();
        }
    },
    {
        id: 'pipelines',
        aliases: ['pipeline'],
        preview: 'preview-pipelines.png',
        page: 'popup',
        store: true,
        description: 'Pipelines tab',
        defaultTab: 'pipelines',
        ready: async (page) => {
            await page.getByRole('link', { name: /Harden token storage/i }).waitFor();
            await page.getByRole('link', { name: /Retry GitLab 429s in the poller/i }).waitFor();
            await page.getByText('Failed job').waitFor();
            await page.getByText('unit').first().waitFor();
            await page.getByText('Watching running pipelines').waitFor();
            const updating = page.getByText('Updating pipelines');
            if ((await updating.count()) > 0) {
                await updating.waitFor({ state: 'hidden' });
            }
        }
    },
    {
        id: 'projects',
        aliases: [],
        preview: 'preview-projects.png',
        page: 'popup',
        store: true,
        description: 'Projects tab',
        defaultTab: 'projects',
        ready: async (page) => {
            await page.getByRole('textbox', { name: /search projects/i }).waitFor();
            await page.getByRole('link', { name: /git-notify/i }).waitFor();
            await page.getByRole('link', { name: /website/i }).waitFor();
            await page.getByText('Favorites').waitFor();
            await page.getByText('Worked on').waitFor();
            const updating = page.getByText('Updating projects');
            if ((await updating.count()) > 0) {
                await updating.waitFor({ state: 'hidden' });
            }
        }
    },
    {
        id: 'empty',
        aliases: [],
        preview: 'preview-empty.png',
        page: 'popup',
        store: false,
        description: 'Empty inbox',
        defaultTab: 'to_review',
        emptyInbox: true,
        ready: async (page) => {
            await page.getByText('You\'re all caught up').waitFor();
            await page.locator('img.emptyInbox').waitFor();
        }
    },
    {
        id: 'onboarding',
        aliases: [],
        preview: 'preview-onboarding.png',
        page: 'popup',
        store: false,
        description: 'Welcome screen when no token is set',
        onboarding: true,
        ready: async (page) => {
            await page.getByText('Welcome to Git Notify for GitLab!').waitFor();
        }
    }
];

const byName = new Map<string, ScreenDef>();
for (const screen of screens) {
    byName.set(screen.id, screen);
    for (const alias of screen.aliases) {
        byName.set(alias, screen);
    }
}

const usage = (): string => {
    const rows = screens
        .map((screen) => {
            const mark = screen.store ? '*' : ' ';
            return `  ${mark} ${screen.id.padEnd(14)} ${screen.description}`;
        })
        .join('\n');
    return `Capture extension screens into previews/*.png

Usage:
  pnpm run store:preview -- <screen...> [options]
  pnpm run store:preview -- all
  pnpm run store:preview -- options reviews --promo

Screens (* = used by store:promo):
${rows}
  ${'all'.padEnd(16)} Store listing screens

Options:
  --list              Print screens and exit
  --promo             Regenerate store listing images after capture
  --theme light|dark|both   Color scheme (default light). Dark files are *-dark.png
  --out <dir>         Output directory (default previews)
`;
};

const parseArgs = (argv: string[]) => {
    const names: string[] = [];
    let list = false;
    let promo = false;
    let help = false;
    let theme: Theme | 'both' = 'light';
    let outDir = DEFAULT_OUT;

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--') {
            continue;
        }
        if (arg === '--list') {
            list = true;
        } else if (arg === '--promo') {
            promo = true;
        } else if (arg === '--help' || arg === '-h') {
            help = true;
        } else if (arg === '--theme') {
            i += 1;
            const value = argv[i];
            if (value !== 'light' && value !== 'dark' && value !== 'both') {
                throw new Error(`Unknown --theme ${value}. Use light, dark, or both.`);
            }
            theme = value;
        } else if (arg.startsWith('--theme=')) {
            const value = arg.slice('--theme='.length);
            if (value !== 'light' && value !== 'dark' && value !== 'both') {
                throw new Error(`Unknown --theme ${value}. Use light, dark, or both.`);
            }
            theme = value;
        } else if (arg === '--out') {
            i += 1;
            const value = argv[i];
            if (!value) {
                throw new Error('--out requires a directory');
            }
            outDir = path.resolve(value);
        } else if (arg.startsWith('-')) {
            throw new Error(`Unknown option ${arg}\n\n${usage()}`);
        } else {
            names.push(arg);
        }
    }

    return { names, list, promo, help, theme, outDir };
};

const resolveScreens = (names: string[]): ScreenDef[] => {
    if (names.length === 1 && names[0] === 'all') {
        return screens.filter((screen) => screen.store);
    }

    const resolved: ScreenDef[] = [];
    const seen = new Set<string>();
    for (const name of names) {
        const screen = byName.get(name);
        if (!screen) {
            throw new Error(`Unknown screen "${name}".\n\n${usage()}`);
        }
        if (!seen.has(screen.id)) {
            seen.add(screen.id);
            resolved.push(screen);
        }
    }
    return resolved;
};

const avatarForUrl = (url: string): string => {
    try {
        const filename = path.basename(new URL(url).pathname);
        const local = path.join(AVATARS_DIR, filename);
        if (filename && fs.existsSync(local)) {
            return local;
        }
    } catch {
        // Invalid avatar URLs still get a portrait so the list is not empty.
    }
    return FALLBACK_AVATAR;
};

const readManifestPaths = () => {
    const manifestPath = path.join(EXTENSION_PATH, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
        throw new Error(
            `Extension build not found at ${EXTENSION_PATH}. Run pnpm run build:prod first.`
        );
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
        action?: { default_popup?: string };
        options_ui?: { page?: string };
    };
    const popup = manifest.action?.default_popup;
    const options = manifest.options_ui?.page;
    if (!popup || !options) {
        throw new Error('Built manifest is missing action.default_popup or options_ui.page');
    }
    return { popup, options };
};

const flattenToRgbPng = (source: string, dest: string): void => {
    const tmp = path.join(os.tmpdir(), `git-notify-preview-${Date.now()}.bmp`);
    execFileSync('sips', ['-s', 'format', 'bmp', source, '--out', tmp]);
    execFileSync('sips', ['-s', 'format', 'png', tmp, '--out', dest]);
    fs.unlinkSync(tmp);
};

const clipContent = async (page: Page, dest: string): Promise<void> => {
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() =>
        [...document.images].every((image) => image.complete && image.naturalWidth > 0)
    );
    const content = page.locator('.container, .optionsPage').first();
    await content.waitFor({ state: 'visible' });
    const raw = `${dest}.raw.png`;
    await content.screenshot({ path: raw, animations: 'disabled' });
    flattenToRgbPng(raw, dest);
    fs.unlinkSync(raw);
};

const previewName = (file: string, theme: Theme): string => {
    if (theme === 'light') {
        return file;
    }
    return file.replace(/\.png$/, '-dark.png');
};

const seedForScreen = (screen: ScreenDef) => {
    if (screen.onboarding) {
        return {
            configuration: defaultConfiguration,
            globalError: tokenMissingError
        };
    }

    const accounts = screen.optionsPrefix
        ? [{ ...testAccount, nickname: 'Work', projectDirectoryPrefix: 'teams/code/projects/' }]
        : defaultConfiguration.accounts;

    return {
        configuration: {
            ...defaultConfiguration,
            defaultTab: screen.defaultTab ?? defaultConfiguration.defaultTab,
            accounts
        },
        accountData: screen.emptyInbox
            ? emptyAccountData
            : screen.id === 'pipelines'
                ? pipelineScreenshotAccountData
                : populatedAccountData,
        globalError: null,
        gitlabQueryCache:
            screen.id === 'projects'
                ? { key: 'quickProjects', data: populatedQuickProjects, accountUuids: [testAccount.uuid] }
                : screen.id === 'pipelines'
                    ? { key: 'pipelineSteps', data: populatedPipelineSteps, accountUuids: [testAccount.uuid] }
                    : undefined
    };
};

const openPage = async (
    context: BrowserContext,
    kind: ScreenPage,
    urls: { popup: string; options: string }
): Promise<Page> => {
    const page = await context.newPage();
    if (kind === 'options') {
        await page.setViewportSize({ width: 560, height: 1200 });
        await page.goto(urls.options);
    } else {
        await page.setViewportSize({ width: 700, height: 640 });
        await page.goto(urls.popup);
    }
    return page;
};

(async () => {
    const { names, list, promo, help, theme, outDir } = parseArgs(process.argv.slice(2));

    if (help || list || names.length === 0) {
        process.stdout.write(usage());
        process.exit(0);
    }

    const selected = resolveScreens(names);
    const themes: Theme[] = theme === 'both' ? ['light', 'dark'] : [theme];
    const { popup, options } = readManifestPaths();

    fs.mkdirSync(outDir, { recursive: true });

    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-notify-preview-'));
    const context = await chromium.launchPersistentContext(userDataDir, {
        channel: 'chromium',
        headless: true,
        args: [`--disable-extensions-except=${EXTENSION_PATH}`, `--load-extension=${EXTENSION_PATH}`]
    });

    try {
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
                let json: unknown = [];
                const pipelinePayload = gitlabPipelineRoutePayload(url.pathname);
                if (url.pathname === '/api/v4/user' || url.pathname === '/api/v4/users') {
                    json = { id: 1, name: 'Ada Lovelace', username: 'ada' };
                } else if (pipelinePayload !== null) {
                    json = pipelinePayload;
                } else if (url.pathname.includes('/contributed_projects')) {
                    json = populatedQuickProjects.workedOn.map(gitlabProjectApiPayload);
                } else if (url.searchParams.get('starred') === 'true') {
                    json = populatedQuickProjects.favorites.map(gitlabProjectApiPayload);
                }
                await route.fulfill({
                    status: 200,
                    contentType: 'application/json',
                    body: JSON.stringify(json)
                });
                return;
            }
            await route.continue();
        });

        let [background] = context.serviceWorkers();
        if (!background) {
            background = await context.waitForEvent('serviceworker');
        }
        const extensionId = new URL(background.url()).host;
        const urls = {
            popup: `chrome-extension://${extensionId}/${popup}`,
            options: `chrome-extension://${extensionId}/${options}`
        };

        for (const screen of selected) {
            const page = await openPage(context, screen.page, urls);
            try {
                await applyStorage(page, seedForScreen(screen));
                for (const colorScheme of themes) {
                    await page.emulateMedia({ colorScheme });
                    if (colorScheme === 'dark') {
                        await page.reload({ waitUntil: 'domcontentloaded' });
                    }
                    if (screen.prepare) {
                        await screen.prepare(page);
                    }
                    await screen.ready(page);
                    const dest = path.join(outDir, previewName(screen.preview, colorScheme));
                    await clipContent(page, dest);
                    console.log(`wrote ${path.relative(ROOT, dest)}`);
                }
            } finally {
                await page.close();
            }
        }
    } finally {
        await context.close();
        fs.rmSync(userDataDir, { recursive: true, force: true });
    }

    if (promo) {
        execFileSync('pnpm', ['run', 'store:promo'], { stdio: 'inherit', cwd: ROOT });
    }
})().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
