import { describe, expect, it } from 'vitest';
import {
    accountDisplayLabel,
    hasMultipleHosts,
    hostFromAddress,
    normalizeGitlabAddress,
    originFromAddress,
    uniqueAccountHosts
} from './gitlabHost';

describe('normalizeGitlabAddress', () => {
    it('adds https and strips a trailing slash', () => {
        expect(normalizeGitlabAddress('gitlab.example.com/')).toBe('https://gitlab.example.com');
    });
});

describe('hostFromAddress', () => {
    it('parses a host from an https address', () => {
        expect(hostFromAddress('https://gitlab.example.com')).toBe('gitlab.example.com');
    });

    it('adds https when the protocol is missing', () => {
        expect(hostFromAddress('gitlab.company.com')).toBe('gitlab.company.com');
        expect(originFromAddress('gitlab.company.com')).toBe('https://gitlab.company.com');
    });

    it('returns an empty string for a blank address', () => {
        expect(hostFromAddress('')).toBe('');
        expect(originFromAddress('')).toBe('');
    });
});

describe('accountDisplayLabel', () => {
    it('shows username and host when both are known', () => {
        expect(accountDisplayLabel({ username: 'ada', address: 'https://gitlab.example.com' })).toBe(
            '@ada · gitlab.example.com'
        );
    });

    it('prefers a nickname over the GitLab username', () => {
        expect(
            accountDisplayLabel({
                nickname: 'Work',
                username: 'ada',
                address: 'https://gitlab.example.com'
            })
        ).toBe('Work · gitlab.example.com');
    });

    it('shows a nickname without a host', () => {
        expect(accountDisplayLabel({ nickname: 'Work', address: '' })).toBe('Work');
    });

    it('shows the host until a username is known', () => {
        expect(accountDisplayLabel({ address: 'https://gitlab.example.com' })).toBe('gitlab.example.com');
    });

    it('shows New account when the host is empty', () => {
        expect(accountDisplayLabel({ address: '' })).toBe('New account');
    });
});

describe('uniqueAccountHosts', () => {
    it('keeps one origin per host', () => {
        expect(
            uniqueAccountHosts([
                { address: 'https://gitlab.example.com' },
                { address: 'https://gitlab.example.com/' },
                { address: 'https://gitlab.company.com' }
            ])
        ).toEqual([
            { host: 'gitlab.example.com', origin: 'https://gitlab.example.com' },
            { host: 'gitlab.company.com', origin: 'https://gitlab.company.com' }
        ]);
    });
});

describe('hasMultipleHosts', () => {
    it('is true when items come from more than one host', () => {
        expect(
            hasMultipleHosts([
                { accountHost: 'gitlab.example.com' },
                { accountHost: 'gitlab.company.com' }
            ])
        ).toBe(true);
        expect(hasMultipleHosts([{ accountHost: 'gitlab.example.com' }, { accountHost: 'gitlab.example.com' }])).toBe(
            false
        );
    });
});
