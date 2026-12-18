import { Account } from './types';

export const normalizeGitlabAddress = (address: string): string => {
    const trimmed = address.trim().replace(/\/$/, '');
    if (!trimmed) {
        return '';
    }
    if (!trimmed.startsWith('http')) {
        return `https://${trimmed}`;
    }
    return trimmed;
};

export const hostFromAddress = (address: string): string => {
    if (!address) {
        return '';
    }
    try {
        return new URL(normalizeGitlabAddress(address)).host;
    } catch {
        return address.replace(/\/$/, '');
    }
};

export const originFromAddress = (address: string): string => {
    if (!address) {
        return '';
    }
    try {
        return new URL(normalizeGitlabAddress(address)).origin;
    } catch {
        return address.replace(/\/$/, '');
    }
};

export const accountDisplayLabel = (account: Pick<Account, 'username' | 'address' | 'nickname'>): string => {
    const host = hostFromAddress(account.address);
    if (account.nickname && host) {
        return `${account.nickname} · ${host}`;
    }
    if (account.nickname) {
        return account.nickname;
    }
    if (account.username && host) {
        return `@${account.username} · ${host}`;
    }
    if (account.username) {
        return `@${account.username}`;
    }
    if (host) {
        return host;
    }
    return 'New account';
};

export const uniqueAccountHosts = (accounts: Array<Pick<Account, 'address'>>): { host: string; origin: string }[] => {
    const seen = new Set<string>();
    const hosts: { host: string; origin: string }[] = [];
    for (const account of accounts) {
        const host = hostFromAddress(account.address);
        const origin = originFromAddress(account.address);
        if (!host || seen.has(host)) {
            continue;
        }
        seen.add(host);
        hosts.push({ host, origin });
    }
    return hosts;
};

export const hasMultipleHosts = (items: Array<{ accountHost?: string }>): boolean => {
    const hosts = new Set<string>();
    for (const item of items) {
        if (item.accountHost) {
            hosts.add(item.accountHost);
        }
    }
    return hosts.size > 1;
};
