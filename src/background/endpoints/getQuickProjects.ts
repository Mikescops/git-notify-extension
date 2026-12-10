import { GITLAB_QUERY_QUICK_PROJECTS } from '../../common/gitlabQueries';
import { getConfiguration } from '../../common/storage';
import { readGitlabQueryCache, runGitlabQuery } from '../../common/storage/gitlabQueryCache';
import { Account, QuickProject, QuickProjectsList } from '../../common/types';
import { initGitlabApi } from '../utils/initGitlabApi';

const CONTRIBUTED_PAGE_SIZE = 100;

export type GitlabProjectFields = {
    id: number;
    name: string;
    path_with_namespace?: string;
    pathWithNamespace?: string;
    web_url?: string;
    webUrl?: string;
    last_activity_at?: string;
    lastActivityAt?: string;
};

export type AccountProjectsFetch = {
    favorites: QuickProject[] | null;
    workedOn: QuickProject[] | null;
};

export const hostFromAddress = (address: string): string => {
    try {
        const withProtocol = address.startsWith('http') ? address : `https://${address}`;
        return new URL(withProtocol).host;
    } catch {
        return address.replace(/\/$/, '');
    }
};

const sortByActivity = (projects: QuickProject[]): QuickProject[] =>
    [...projects].sort((left, right) => {
        const rightTime = new Date(right.lastActivityAt).getTime();
        const leftTime = new Date(left.lastActivityAt).getTime();
        return rightTime - leftTime;
    });

const projectKey = (project: Pick<QuickProject, 'accountUuid' | 'id'>): string =>
    `${project.accountUuid}:${project.id}`;

export const mergeQuickProjects = (starred: QuickProject[], contributed: QuickProject[]): QuickProjectsList => {
    const starredKeys = new Set(starred.map(projectKey));
    return {
        favorites: sortByActivity(starred),
        workedOn: sortByActivity(contributed.filter((project) => !starredKeys.has(projectKey(project))))
    };
};

export const combineQuickProjectResults = (results: Array<QuickProjectsList | null>): QuickProjectsList => {
    const favorites: QuickProject[] = [];
    const workedOn: QuickProject[] = [];

    for (const result of results) {
        if (!result) {
            continue;
        }
        favorites.push(...result.favorites);
        workedOn.push(...result.workedOn);
    }

    return mergeQuickProjects(favorites, workedOn);
};

const readProjectString = (
    project: GitlabProjectFields,
    snake: 'path_with_namespace' | 'web_url' | 'last_activity_at',
    camel: 'pathWithNamespace' | 'webUrl' | 'lastActivityAt'
): string => {
    const snakeVal = project[snake];
    const camelVal = project[camel];
    if (typeof snakeVal === 'string') {
        return snakeVal;
    }
    if (typeof camelVal === 'string') {
        return camelVal;
    }
    return '';
};

export const mapGitlabProject = (project: GitlabProjectFields, account: Account, starred: boolean): QuickProject => ({
    id: project.id,
    name: project.name,
    pathWithNamespace: readProjectString(project, 'path_with_namespace', 'pathWithNamespace'),
    webUrl: readProjectString(project, 'web_url', 'webUrl'),
    lastActivityAt: readProjectString(project, 'last_activity_at', 'lastActivityAt'),
    starred,
    accountUuid: account.uuid,
    accountHost: hostFromAddress(account.address)
});

export const recoverQuickProjects = (
    accounts: { uuid: string }[],
    results: Array<AccountProjectsFetch | null>,
    previous: QuickProjectsList
): QuickProjectsList => {
    const favorites: QuickProject[] = [];
    const workedOn: QuickProject[] = [];

    accounts.forEach((account, index) => {
        const result = results[index];
        const previousFavorites = previous.favorites.filter((project) => project.accountUuid === account.uuid);
        const previousWorkedOn = previous.workedOn.filter((project) => project.accountUuid === account.uuid);

        if (!result) {
            favorites.push(...previousFavorites);
            workedOn.push(...previousWorkedOn);
            return;
        }

        favorites.push(...(result.favorites ?? previousFavorites));
        workedOn.push(...(result.workedOn ?? previousWorkedOn));
    });

    return mergeQuickProjects(favorites, workedOn);
};

const isTotalAccountFailure = (result: AccountProjectsFetch | null): boolean =>
    result === null || (result.favorites === null && result.workedOn === null);

const fetchAccountQuickProjects = async (account: Account): Promise<AccountProjectsFetch> => {
    const gitlabApi = initGitlabApi({ account });

    const starredPromise: Promise<QuickProject[] | null> = gitlabApi.Projects.all({
        starred: true,
        simple: true,
        orderBy: 'last_activity_at',
        sort: 'desc',
        perPage: 100,
        maxPages: 5,
        pagination: 'offset'
    })
        .then((projects) =>
            (projects as GitlabProjectFields[]).map((project) => mapGitlabProject(project, account, true))
        )
        .catch((error: unknown) => {
            console.error('Failed to fetch starred projects', error);
            return null;
        });

    const contributedPromise: Promise<QuickProject[] | null> = (async () => {
        const currentUser = await gitlabApi.Users.showCurrentUser();
        const projects = await gitlabApi.Users.allContributedProjects(currentUser.id, {
            simple: true,
            orderBy: 'last_activity_at',
            sort: 'desc',
            perPage: CONTRIBUTED_PAGE_SIZE,
            maxPages: 1,
            pagination: 'offset'
        });
        return (projects as GitlabProjectFields[]).map((project) => mapGitlabProject(project, account, false));
    })().catch((error: unknown) => {
        console.error('Failed to fetch contributed projects', error);
        return null;
    });

    const [favorites, workedOn] = await Promise.all([starredPromise, contributedPromise]);
    return { favorites, workedOn };
};

export const getQuickProjects = async (): Promise<QuickProjectsList> => {
    const settings = await getConfiguration(['accounts']);
    const accounts = settings.accounts ?? [];
    const accountUuids = accounts.map((account) => account.uuid);
    const previous =
        (await readGitlabQueryCache<QuickProjectsList>(GITLAB_QUERY_QUICK_PROJECTS, { accountUuids })) ?? {
            favorites: [],
            workedOn: []
        };

    return runGitlabQuery({
        key: GITLAB_QUERY_QUICK_PROJECTS,
        accountUuids,
        query: async () => {
            const results = await Promise.all(
                accounts.map(async (account) => {
                    try {
                        return await fetchAccountQuickProjects(account);
                    } catch (error) {
                        console.error('Failed to fetch projects for account', account.uuid, error);
                        return null;
                    }
                })
            );

            if (accounts.length > 0 && results.every(isTotalAccountFailure)) {
                throw new Error('Failed to fetch projects for all accounts');
            }

            return recoverQuickProjects(accounts, results, previous);
        }
    });
};
