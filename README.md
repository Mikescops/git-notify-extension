<p align="center">
  <img src="./store/tiles/marquee-1400x560.png" alt="Git Notify for GitLab — reviews, issues, and to-dos in your toolbar">
</p>

<p align="center">
  <a href="https://github.com/Mikescops/git-notify-extension/actions/workflows/pr-validation.yml"><img src="https://img.shields.io/github/actions/workflow/status/mikescops/git-notify-extension/pr-validation.yml?branch=master" alt="Build status"></a>
  <a href="https://github.com/Mikescops/git-notify-extension/blob/master/package.json"><img src="https://img.shields.io/github/package-json/v/mikescops/git-notify-extension" alt="Version"></a>
  <a href="https://chrome.google.com/webstore/detail/ekfpkkhpemajcbniegjicehdphdabhop"><img src="https://img.shields.io/chrome-web-store/v/ekfpkkhpemajcbniegjicehdphdabhop" alt="Chrome Web Store"></a>
  <a href="https://chrome.google.com/webstore/detail/ekfpkkhpemajcbniegjicehdphdabhop"><img src="https://img.shields.io/chrome-web-store/users/ekfpkkhpemajcbniegjicehdphdabhop" alt="Chrome users"></a>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/git-notify/"><img src="https://img.shields.io/amo/v/git-notify" alt="Firefox Add-on"></a>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/git-notify/"><img src="https://img.shields.io/amo/users/git-notify" alt="Firefox users"></a>
</p>

<p align="center">
  <strong>Don't miss any GitLab merge requests or issues — and rocket up your productivity.</strong>
</p>

<p align="center">
  <a href="https://chrome.google.com/webstore/detail/ekfpkkhpemajcbniegjicehdphdabhop"><strong>Chrome</strong></a>
  &nbsp;·&nbsp;
  <a href="https://addons.mozilla.org/en-US/firefox/addon/git-notify/"><strong>Firefox</strong></a>
  &nbsp;·&nbsp;
  <a href="https://microsoftedge.microsoft.com/addons/detail/jjnpgaeopmlbaacjkedohiehmeopjoed"><strong>Edge</strong></a>
</p>

Git Notify for GitLab lives in your toolbar. It follows your system light and dark theme, supports several GitLab.com or self-hosted accounts, and keeps merge requests, issues, and to-dos in one popup.

Upgrading from 2.x migrates your existing token and host into the first account. See [CHANGELOG.md](./CHANGELOG.md) for 3.0.0 notes.

## Features

| Reviews | Inbox |
| --- | --- |
| Merge requests assigned to you | Issues you are assigned to |
| Merge requests you opened, including drafts | To-do list with search and mark as done |
| Pipeline status and unresolved threads | Starred and recent projects |
| Several GitLab accounts in one popup | Alert badge for reviews, issues, or to-dos |

## Keyboard shortcuts

| Action | Default |
| --- | --- |
| Open the popup | Ctrl+Shift+G (Command+Shift+G on macOS) |
| Refresh GitLab data | Ctrl+Shift+U (Command+Shift+U on macOS) |

Remap these in the browser’s extension shortcut settings (`chrome://extensions/shortcuts` in Chrome or Edge, **about:addons** → Manage Extension Shortcuts in Firefox).

## Personal access tokens

Give the token the `api` scope so you can mark to-dos as done. `read_api` is enough to list merge requests, issues, and to-dos. Test connection can succeed with `read_api`, but **Done** will fail.

Self-hosted GitLab needs a host permission for the instance origin. Open Options, save the host, and click **Test connection** so the browser can grant access.

## Screenshots

<p align="center">
  <img src="./store/tiles/gallery.png" alt="GitLab reviews, issues, to-dos, pipelines, and projects in the toolbar popup">
</p>

<p align="center">
  <img src="./store/tiles/gallery-dark.png" alt="The same popup in dark mode">
</p>

## Develop

Requires **Node 24** and pnpm 9.

```bash
pnpm ci
pnpm run copy-config:setup   # then set your GitLab token in src/config/config.dev.ts
pnpm test
pnpm lint
pnpm test:e2e                # builds prod MV3, then Playwright
```

Production packages:

```bash
pnpm run build:prod && pnpm run zip
```

| Browser | Target | Zip |
| --- | --- | --- |
| Chrome / Edge | Manifest V3 (`dist/mv3`) | `chrome.zip`, `edge.zip` |
| Firefox | Manifest V2 (`dist/mv2`) | `firefox.zip` |

Load an unpacked Chrome build from `chrome://extensions` → Developer mode → `dist/mv3`.

Store listing images (1280×800 screenshots, 440×280 tile, 1400×560 marquee, masonry galleries) are generated with:

```bash
pnpm run store:preview -- options          # recapture any screen into previews/
pnpm run store:preview -- all --theme both # light and dark (*-dark.png) for every store screen
pnpm run store:promo                       # wrap previews into store listing images and README collages
```

`pnpm run store:preview -- --list` prints every screen. Pass `--promo` to run `store:promo` after capture. Dark previews are used for the README gallery tile.

## Docs

- [React](https://react.dev/)
- [Primer](https://primer.style/product/getting-started/react/)
- [Octicons](https://primer.style/foundations/icons)
- [WebExtensions](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)

## Maintainer

<p align="center">
  <a href="https://pixelswap.fr/">
    <img src="https://avatars0.githubusercontent.com/u/4266283?s=100&v=4" width="88" height="88" alt="Corentin Mors">
  </a><br>
  <a href="https://pixelswap.fr/"><strong>Corentin Mors</strong></a>
</p>

## Contributors

Thanks for your help!

<p align="center">
  <a href="https://github.com/pducolin">Paola Ducolin</a>
  ·
  <a href="https://github.com/bradcush">Bradley Cushing</a>
  ·
  <a href="https://github.com/bastienGranger">Bastien Granger</a>
  ·
  <a href="https://github.com/forty">Quentin Barbe</a>
</p>

> [!TIP]
> Original logo credits to [misutakitto](https://www.instagram.com/misutakitto/). Use is strictly limited to this project.

> [!NOTE]
> This project is not affiliated with GitLab. It is an open-source project maintained by volunteers.
> “GITLAB” wordmark and “GITLAB” logo are the property of GitLab Inc.
