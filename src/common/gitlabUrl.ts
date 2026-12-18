import { originFromAddress } from './gitlabHost';

export const absoluteGitlabUrl = (url: string | undefined | null, origin: string): string => {
    if (!url) {
        return '';
    }
    if (/^https?:\/\//i.test(url)) {
        return url;
    }
    if (url.startsWith('//')) {
        return `https:${url}`;
    }
    const host = origin.replace(/\/$/, '');
    if (!host) {
        return url;
    }
    if (url.startsWith('/')) {
        return `${host}${url}`;
    }
    return `${host}/${url}`;
};

export const absoluteGitlabUrlFromAddress = (url: string | undefined | null, address: string): string =>
    absoluteGitlabUrl(url, originFromAddress(address));
