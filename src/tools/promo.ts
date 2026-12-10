/**
 * Store listing images for Chrome, Edge, and Firefox.
 *
 * Chrome: screenshots 01–05 (1280×800), small 440×280, marquee 1400×560
 * Edge:   screenshots 01–06 (1280×800), small 440×280, large 1400×560, logo 300×300
 * Firefox: screenshots 01–05 (1280×800) — AMO has no promo tiles
 * README: gallery.png (light, 6 screens) and gallery-dark.png (4 screens)
 *
 * PNG 24-bit, no alpha. Run: pnpm run store:promo
 */
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { chromium, type Browser } from '@playwright/test';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'store');
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif';
const LIGHT_GRADIENT = 'linear-gradient(155deg, #dbeafe 0%, #eef2ff 48%, #ede9fe 100%)';
const DARK_GRADIENT = 'linear-gradient(155deg, #0f172a 0%, #1e1b4b 48%, #312e81 100%)';

const toDataUri = (filePath: string): string => {
    const buffer = fs.readFileSync(filePath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
};

const ghostUri = toDataUri(path.join(ROOT, 'assets/icons/git-ghost.png'));
const shot = (name: string): string => {
    const filePath = path.join(ROOT, 'previews', name);
    if (!fs.existsSync(filePath)) {
        throw new Error(`Missing preview ${name}. Run pnpm run store:preview -- all --theme both`);
    }
    return toDataUri(filePath);
};

const pageCss = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: ${FONT};
    color: #111827;
    background: ${LIGHT_GRADIENT};
  }
  .frame {
    width: 100%;
    height: 100%;
    position: relative;
  }
  .title {
    margin: 0;
    font-weight: 700;
    letter-spacing: -0.04em;
    line-height: 1.15;
    color: #111827;
  }
  .tagline {
    margin: 12px 0 0;
    font-size: 28px;
    font-weight: 500;
    line-height: 1.3;
    color: #475569;
  }
  .shot {
    display: block;
    background: #fff;
    border-radius: 16px;
    box-shadow: 0 22px 48px rgba(15, 23, 42, 0.16);
  }
  .ghost {
    display: block;
  }
  .keyword {
    background-image: linear-gradient(105deg, #0284c7 0%, #4f46e5 52%, #9333ea 100%);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    color: transparent;
  }
`;

const screenshotHtml = (title: string, image: string, layout: 'wide' | 'tall'): string => {
    const wide = layout === 'wide';
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
${pageCss}
.frame {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 64px;
  gap: 28px;
}
.title {
  font-size: ${wide ? '52px' : '44px'};
  text-align: center;
  width: 100%;
  max-width: 920px;
}
.stage {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}
.shot {
  max-width: ${wide ? '1120px' : '520px'};
  max-height: ${wide ? '600px' : '640px'};
  width: auto;
  height: auto;
  object-fit: contain;
}
</style>
</head>
<body>
  <div class="frame">
    <h1 class="title">${title}</h1>
    <div class="stage">
      <img class="shot" src="${image}" alt="">
    </div>
  </div>
</body>
</html>`;
};

const smallTileHtml = (): string => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
${pageCss}
.frame {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 20px 20px;
}
.ghost { width: 132px; height: auto; }
.wordmark {
  margin: 10px 0 0;
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #111827;
}
.sub {
  margin: 2px 0 0;
  font-size: 16px;
  font-weight: 600;
  color: #475569;
}
</style>
</head>
<body>
  <div class="frame">
    <img class="ghost" src="${ghostUri}" alt="">
    <p class="wordmark">Git Notify</p>
    <p class="sub">for GitLab</p>
  </div>
</body>
</html>`;

const marqueeHtml = (image: string): string => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
${pageCss}
.frame {
  display: flex;
  align-items: center;
  padding: 48px 64px;
  gap: 48px;
}
.brand {
  flex: 0 0 520px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.ghost { width: 168px; height: auto; margin-bottom: 18px; }
.title { font-size: 64px; }
.tagline { max-width: 480px; }
.stage {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
.shot { max-width: 100%; max-height: 440px; }
</style>
</head>
<body>
  <div class="frame">
    <div class="brand">
      <img class="ghost" src="${ghostUri}" alt="">
      <h1 class="title">Git Notify</h1>
      <p class="tagline">GitLab <span class="keyword">reviews</span>,
        <span class="keyword">issues</span>,
        <span class="keyword">to-dos</span>,
        <span class="keyword">pipelines</span>, and
        <span class="keyword">projects</span> in your toolbar.</p>
    </div>
    <div class="stage">
      <img class="shot" src="${image}" alt="">
    </div>
  </div>
</body>
</html>`;

const GALLERY_LIGHT: [string[], string[]] = [
    ['preview-reviews.png', 'preview-todo.png', 'preview-projects.png'],
    ['preview-pipelines.png', 'preview-issues.png', 'preview-description.png']
];

const GALLERY_DARK: [string[], string[]] = [
    ['preview-reviews.png', 'preview-todo.png'],
    ['preview-pipelines.png', 'preview-issues.png']
];

const collageHtml = (theme: 'light' | 'dark', columns: [string[], string[]]): string => {
    const dark = theme === 'dark';
    const title = dark
        ? 'The same inbox in <span class="keyword">dark</span> mode'
        : 'GitLab <span class="keyword">reviews</span>, ' +
          '<span class="keyword">issues</span>, <span class="keyword">to-dos</span>, ' +
          '<span class="keyword">pipelines</span>, and ' +
          '<span class="keyword">projects</span>';
    const keyword = dark
        ? 'linear-gradient(105deg, #38bdf8 0%, #818cf8 52%, #c084fc 100%)'
        : 'linear-gradient(105deg, #0284c7 0%, #4f46e5 52%, #9333ea 100%)';
    const card = dark ? '#0d1117' : '#fff';
    const shadow = dark ? '0 12px 32px rgba(0, 0, 0, 0.38)' : '0 12px 32px rgba(15, 23, 42, 0.1)';
    const tile = (file: string): string => {
        const src = shot(dark ? file.replace(/\.png$/, '-dark.png') : file);
        return `<div class="tile"><img class="shot" src="${src}" alt=""></div>`;
    };
    const columnMarkup = columns
        .map((files) => `<div class="col">${files.map(tile).join('')}</div>`)
        .join('');

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
* { box-sizing: border-box; }
html, body {
  margin: 0;
  width: 100%;
  height: auto;
  overflow: hidden;
  font-family: ${FONT};
  color: ${dark ? '#f8fafc' : '#111827'};
  background: ${dark ? DARK_GRADIENT : LIGHT_GRADIENT};
}
.frame {
  width: 100%;
  height: auto;
  display: flex;
  flex-direction: column;
  padding: 28px 36px 36px;
}
.title {
  margin: 0 0 20px;
  font-size: 36px;
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1.15;
  text-align: center;
  color: ${dark ? '#f8fafc' : '#111827'};
}
.keyword {
  background-image: ${keyword};
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
}
.collage {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  width: 100%;
}
.col {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.tile {
  border-radius: 22px;
  overflow: hidden;
  background: ${card};
  box-shadow: ${shadow};
}
.shot {
  display: block;
  width: 100%;
  height: auto;
}
</style>
</head>
<body>
  <div class="frame">
    <h1 class="title">${title}</h1>
    <div class="collage">
      ${columnMarkup}
    </div>
  </div>
</body>
</html>`;
};

const logoHtml = (): string => `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
${pageCss}
.frame {
  display: flex;
  align-items: center;
  justify-content: center;
}
.ghost { width: 220px; height: auto; }
</style>
</head>
<body>
  <div class="frame">
    <img class="ghost" src="${ghostUri}" alt="">
  </div>
</body>
</html>`;

const flattenJpegToPng = (jpeg: Uint8Array, dest: string): void => {
    const tmp = path.join(os.tmpdir(), `git-notify-promo-${Date.now()}.jpg`);
    fs.writeFileSync(tmp, jpeg);
    execFileSync('sips', ['-s', 'format', 'png', tmp, '--out', dest]);
    fs.unlinkSync(tmp);
};

const render = async (
    browser: Browser,
    html: string,
    width: number,
    height: number,
    dest: string,
    fitContent = false
): Promise<void> => {
    const page = await browser.newPage({
        viewport: { width, height: fitContent ? Math.max(height, 2400) : height },
        deviceScaleFactor: 1
    });
    try {
        await page.setContent(html, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() =>
            [...document.images].every((image) => image.complete && image.naturalWidth > 0)
        );
        if (fitContent) {
            const frameHeight = async (): Promise<number> =>
                page.evaluate(() => Math.ceil((document.querySelector('.frame') as HTMLElement).scrollHeight));
            let contentHeight = await frameHeight();
            await page.setViewportSize({ width, height: contentHeight });
            contentHeight = await frameHeight();
            if (contentHeight !== page.viewportSize()?.height) {
                await page.setViewportSize({ width, height: contentHeight });
            }
        }
        const jpeg = await page.screenshot({ type: 'jpeg', quality: 95, animations: 'disabled', fullPage: false });
        flattenJpegToPng(jpeg, dest);
    } finally {
        await page.close();
    }
};

const screenshots: Array<{ title: string; preview: string; file: string; layout: 'wide' | 'tall' }> = [
    {
        title: 'Be on time for <span class="keyword">reviews</span>',
        preview: 'preview-reviews.png',
        file: '01-reviews.png',
        layout: 'wide'
    },
    {
        title: 'Follow your <span class="keyword">issues</span>',
        preview: 'preview-issues.png',
        file: '02-issues.png',
        layout: 'wide'
    },
    {
        title: 'Manage your <span class="keyword">To-Do</span> list',
        preview: 'preview-todo.png',
        file: '03-todos.png',
        layout: 'wide'
    },
    {
        title: 'Connect every <span class="keyword">GitLab</span> account',
        preview: 'preview-options.png',
        file: '04-options.png',
        layout: 'tall'
    },
    {
        title: 'Know what you already <span class="keyword">reviewed</span>',
        preview: 'preview-under-review.png',
        file: '05-under-review.png',
        layout: 'wide'
    },
    {
        title: 'Read the <span class="keyword">description</span> in one click',
        preview: 'preview-description.png',
        file: '06-description.png',
        layout: 'wide'
    },
    {
        title: 'Jump into your <span class="keyword">projects</span>',
        preview: 'preview-projects.png',
        file: '07-projects.png',
        layout: 'wide'
    },
    {
        title: 'Follow your <span class="keyword">pipelines</span>',
        preview: 'preview-pipelines.png',
        file: '08-pipelines.png',
        layout: 'wide'
    }
];

(async () => {
    fs.mkdirSync(path.join(OUT, 'screenshots'), { recursive: true });
    fs.mkdirSync(path.join(OUT, 'tiles'), { recursive: true });

    const browser = await chromium.launch({ channel: 'chromium' });
    try {
        for (const item of screenshots) {
            const dest = path.join(OUT, 'screenshots', item.file);
            await render(browser, screenshotHtml(item.title, shot(item.preview), item.layout), 1280, 800, dest);
            console.log(`wrote ${path.relative(ROOT, dest)}`);
        }

        const small = path.join(OUT, 'tiles', 'small-440x280.png');
        await render(browser, smallTileHtml(), 440, 280, small);
        console.log(`wrote ${path.relative(ROOT, small)}`);

        const marquee = path.join(OUT, 'tiles', 'marquee-1400x560.png');
        await render(browser, marqueeHtml(shot('preview-reviews.png')), 1400, 560, marquee);
        console.log(`wrote ${path.relative(ROOT, marquee)}`);

        const logo = path.join(OUT, 'tiles', 'logo-300x300.png');
        await render(browser, logoHtml(), 300, 300, logo);
        console.log(`wrote ${path.relative(ROOT, logo)}`);

        const gallery = path.join(OUT, 'tiles', 'gallery.png');
        await render(browser, collageHtml('light', GALLERY_LIGHT), 1400, 800, gallery, true);
        console.log(`wrote ${path.relative(ROOT, gallery)}`);

        const galleryDark = path.join(OUT, 'tiles', 'gallery-dark.png');
        await render(browser, collageHtml('dark', GALLERY_DARK), 1400, 800, galleryDark, true);
        console.log(`wrote ${path.relative(ROOT, galleryDark)}`);
    } finally {
        await browser.close();
    }
})().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
});
