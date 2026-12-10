import * as browser from 'webextension-polyfill';

export const createNewTab = (event: React.MouseEvent<HTMLElement>, url: string) => {
    event.preventDefault();
    browser.tabs.create({ url, active: !(event.ctrlKey || event.metaKey) });
};

const popupPathFromManifest = (): string => {
    const manifest = browser.runtime.getManifest() as {
        action?: { default_popup?: string };
        browser_action?: { default_popup?: string };
    };
    return manifest.action?.default_popup ?? manifest.browser_action?.default_popup ?? 'popup/popup.html';
};

export const getExtensionPopupUrl = (search = ''): string => {
    const url = browser.runtime.getURL(popupPathFromManifest());
    if (!search) {
        return url;
    }
    return `${url}${search.startsWith('?') ? search : `?${search}`}`;
};

export const PIPELINES_VIEW_PARAM = 'view=pipelines';

export const getPipelinesStandaloneUrl = (): string => getExtensionPopupUrl(`?${PIPELINES_VIEW_PARAM}`);

export const readForcedTabFromUrl = (): string | null => {
    try {
        return new URLSearchParams(window.location.search).get('view');
    } catch {
        return null;
    }
};
