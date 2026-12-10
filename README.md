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
| Merge requests you opened, including drafts | To-do list with mark as done |
| Pipeline status and unresolved threads | Starred and recent projects |
| Several GitLab accounts in one popup | Alert badge for reviews, issues, or to-dos |

## Screenshots

<p align="center">
  <img src="./store/screenshots/01-reviews.png" alt="Be on time for reviews">
</p>

<p align="center">
  <img src="./store/screenshots/02-issues.png" alt="Follow your issues">
</p>

<p align="center">
  <img src="./store/screenshots/03-todos.png" alt="Manage your To-Do list">
</p>

<p align="center">
  <img src="./store/screenshots/07-projects.png" alt="Jump into your projects">
</p>

<p align="center">
  <img src="./store/screenshots/04-options.png" alt="Connect every GitLab account">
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

Store listing images (1280×800 screenshots, 440×280 tile, 1400×560 marquee) are generated with:

```bash
pnpm run store:preview -- options   # recapture any screen into previews/
pnpm run store:preview -- all       # reviews, issues, todos, options, under-review, description, projects
pnpm run store:promo                # wrap previews into store listing images
```

`pnpm run store:preview -- --list` prints every screen. Pass `--promo` to run `store:promo` after capture.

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
