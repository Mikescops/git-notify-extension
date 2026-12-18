import { describe, expect, it } from 'vitest';
import { Account, QuickProject } from '../../common/types';
import {
    combineQuickProjectResults,
    mapGitlabProject,
    mergeQuickProjects,
    recoverQuickProjects
} from './getQuickProjects';

const project = (overrides: Partial<QuickProject>): QuickProject => ({
    id: 1,
    name: 'git-notify',
    pathWithNamespace: 'pixelswap/git-notify',
    webUrl: 'https://gitlab.example.com/pixelswap/git-notify',
    lastActivityAt: '2026-12-10T10:00:00Z',
    starred: false,
    accountUuid: 'acc-1',
    accountHost: 'gitlab.example.com',
    ...overrides
});

describe('mergeQuickProjects', () => {
    it('keeps a starred project in Favorites and drops the contributed duplicate', () => {
        const starred = project({
            starred: true,
            lastActivityAt: '2026-12-09T10:00:00Z'
        });
        const contributed = project({
            starred: false,
            lastActivityAt: '2026-12-10T12:00:00Z'
        });
        const other = project({
            id: 2,
            name: 'other',
            pathWithNamespace: 'pixelswap/other',
            webUrl: 'https://gitlab.example.com/pixelswap/other',
            lastActivityAt: '2026-12-08T10:00:00Z'
        });

        const merged = mergeQuickProjects([starred], [contributed, other]);

        expect(merged.favorites).toEqual([starred]);
        expect(merged.workedOn).toEqual([other]);
    });

    it('keeps the same project id on different accounts', () => {
        const first = project({ accountUuid: 'acc-1', starred: true });
        const second = project({
            accountUuid: 'acc-2',
            accountHost: 'gitlab.company.com',
            starred: false
        });

        const merged = mergeQuickProjects([first], [second]);

        expect(merged.favorites).toEqual([first]);
        expect(merged.workedOn).toEqual([second]);
    });

    it('sorts each section by last activity, newest first', () => {
        const older = project({
            id: 1,
            name: 'older',
            starred: true,
            lastActivityAt: '2026-01-01T00:00:00Z'
        });
        const newer = project({
            id: 2,
            name: 'newer',
            starred: true,
            lastActivityAt: '2026-12-01T00:00:00Z'
        });

        expect(mergeQuickProjects([older, newer], []).favorites.map((item) => item.name)).toEqual([
            'newer',
            'older'
        ]);
    });
});

describe('combineQuickProjectResults', () => {
    it('skips a failed account and keeps the others', () => {
        const first = project({ accountUuid: 'acc-1', starred: true });
        const second = project({
            id: 3,
            name: 'self-hosted',
            pathWithNamespace: 'team/self-hosted',
            webUrl: 'https://gitlab.company.com/team/self-hosted',
            accountUuid: 'acc-3',
            accountHost: 'gitlab.company.com'
        });

        const combined = combineQuickProjectResults([
            { favorites: [first], workedOn: [] },
            null,
            { favorites: [], workedOn: [second] }
        ]);

        expect(combined.favorites).toEqual([first]);
        expect(combined.workedOn).toEqual([second]);
    });
});

describe('recoverQuickProjects', () => {
    it('keeps the previous starred list when a starred fetch fails', () => {
        const previousFavorite = project({ starred: true });
        const previousWorkedOn = project({
            id: 2,
            name: 'website',
            pathWithNamespace: 'pixelswap/website',
            webUrl: 'https://gitlab.example.com/pixelswap/website',
            starred: false
        });
        const freshWorkedOn = project({
            id: 3,
            name: 'infra',
            pathWithNamespace: 'ops/infra',
            webUrl: 'https://gitlab.example.com/ops/infra',
            starred: false
        });

        const recovered = recoverQuickProjects(
            [{ uuid: 'acc-1' }],
            [{ favorites: null, workedOn: [freshWorkedOn] }],
            { favorites: [previousFavorite], workedOn: [previousWorkedOn] }
        );

        expect(recovered.favorites).toEqual([previousFavorite]);
        expect(recovered.workedOn).toEqual([freshWorkedOn]);
    });

    it('treats an empty starred list as success instead of restoring previous favorites', () => {
        const previousFavorite = project({ starred: true });
        const recovered = recoverQuickProjects(
            [{ uuid: 'acc-1' }],
            [{ favorites: [], workedOn: [] }],
            { favorites: [previousFavorite], workedOn: [] }
        );

        expect(recovered.favorites).toEqual([]);
        expect(recovered.workedOn).toEqual([]);
    });
});

describe('mapGitlabProject', () => {
    const account: Account = {
        uuid: 'acc-1',
        gitlabCE: false,
        token: 'token',
        address: 'https://gitlab.example.com',
        draftInToReviewTab: true,
        hideArchivedProjectMergeRequests: false,
        projectDirectoryPrefix: ''
    };

    it('reads snake_case GitLab fields', () => {
        expect(
            mapGitlabProject(
                {
                    id: 11,
                    name: 'git-notify',
                    path_with_namespace: 'pixelswap/git-notify',
                    web_url: 'https://gitlab.example.com/pixelswap/git-notify',
                    last_activity_at: '2026-12-10T10:00:00Z'
                },
                account,
                true
            )
        ).toEqual(
            project({
                id: 11,
                starred: true,
                lastActivityAt: '2026-12-10T10:00:00Z'
            })
        );
    });

    it('reads camelCase GitLab fields', () => {
        expect(
            mapGitlabProject(
                {
                    id: 11,
                    name: 'git-notify',
                    pathWithNamespace: 'pixelswap/git-notify',
                    webUrl: 'https://gitlab.example.com/pixelswap/git-notify',
                    lastActivityAt: '2026-12-10T10:00:00Z'
                },
                account,
                true
            )
        ).toEqual(
            project({
                id: 11,
                starred: true,
                lastActivityAt: '2026-12-10T10:00:00Z'
            })
        );
    });
});
