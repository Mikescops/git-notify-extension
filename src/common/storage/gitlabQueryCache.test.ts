import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
    clearGitlabQueryCache,
    gitlabQueryStorageKey,
    peekGitlabQueryCache,
    readGitlabQueryCache,
    runGitlabQuery,
    serializeGitlabQueryScope,
    setCurrentAccountUuids,
    writeGitlabQueryCache
} from './gitlabQueryCache';

describe('gitlabQueryCache', () => {
    beforeEach(async () => {
        await clearGitlabQueryCache();
    });

    afterEach(async () => {
        await clearGitlabQueryCache();
    });

    it('reads back a written query for the same accounts', async () => {
        await writeGitlabQueryCache('groups', [{ id: 1 }], { accountUuids: ['acc-1'] });

        expect(peekGitlabQueryCache('groups')).toEqual([{ id: 1 }]);
        expect(await readGitlabQueryCache('groups', { accountUuids: ['acc-1'] })).toEqual([{ id: 1 }]);
    });

    it('ignores a cache entry when accounts or params differ', async () => {
        await writeGitlabQueryCache('groups', [{ id: 1 }], {
            accountUuids: ['acc-1'],
            params: { minAccessLevel: 30 }
        });

        expect(await readGitlabQueryCache('groups', { accountUuids: ['acc-2'] })).toBeNull();
        expect(
            await readGitlabQueryCache('groups', { accountUuids: ['acc-1'], params: { minAccessLevel: 40 } })
        ).toBeNull();
        expect(
            await readGitlabQueryCache('groups', { accountUuids: ['acc-1'], params: { minAccessLevel: 30 } })
        ).toEqual([{ id: 1 }]);
    });

    it('stores a successful query and skips cache when shouldCache is false', async () => {
        const stored = await runGitlabQuery({
            key: 'projects',
            accountUuids: ['acc-1'],
            query: async () => ['alpha']
        });
        expect(stored).toEqual(['alpha']);
        expect(await readGitlabQueryCache('projects', { accountUuids: ['acc-1'] })).toEqual(['alpha']);

        await runGitlabQuery({
            key: 'projects',
            accountUuids: ['acc-1'],
            query: async () => ['beta'],
            shouldCache: () => false
        });
        expect(await readGitlabQueryCache('projects', { accountUuids: ['acc-1'] })).toEqual(['alpha']);
    });

    it('does not cache a failed query', async () => {
        await writeGitlabQueryCache('projects', ['alpha'], { accountUuids: ['acc-1'] });

        await expect(
            runGitlabQuery({
                key: 'projects',
                accountUuids: ['acc-1'],
                query: async () => {
                    throw new Error('GitLab unavailable');
                }
            })
        ).rejects.toThrow('GitLab unavailable');

        expect(await readGitlabQueryCache('projects', { accountUuids: ['acc-1'] })).toEqual(['alpha']);
    });

    it('keeps parameterized queries on separate keys', async () => {
        await writeGitlabQueryCache('groups', ['a'], {
            accountUuids: ['acc-1'],
            params: { minAccessLevel: 30 }
        });
        await writeGitlabQueryCache('groups', ['b'], {
            accountUuids: ['acc-1'],
            params: { minAccessLevel: 40 }
        });

        expect(
            await readGitlabQueryCache('groups', { accountUuids: ['acc-1'], params: { minAccessLevel: 30 } })
        ).toEqual(['a']);
        expect(
            await readGitlabQueryCache('groups', { accountUuids: ['acc-1'], params: { minAccessLevel: 40 } })
        ).toEqual(['b']);
    });

    it('does not peek a cache entry for a different account set', async () => {
        await writeGitlabQueryCache('groups', [{ id: 1 }], { accountUuids: ['acc-1'] });
        setCurrentAccountUuids(['acc-2']);

        expect(peekGitlabQueryCache('groups')).toBeNull();
        expect(peekGitlabQueryCache('groups', { accountUuids: ['acc-1'] })).toEqual([{ id: 1 }]);
    });

    it('ignores entries from an older cache version', async () => {
        const scope = { accountUuids: ['acc-1'] };
        const storageKey = gitlabQueryStorageKey('groups', scope);
        localStorage.setItem(
            `gitlabQueryCache:${storageKey}`,
            JSON.stringify({
                version: 0,
                data: [{ id: 1 }],
                scope: serializeGitlabQueryScope(scope),
                updatedAt: Date.now()
            })
        );
        setCurrentAccountUuids(['acc-1']);

        expect(peekGitlabQueryCache('groups')).toBeNull();
        expect(await readGitlabQueryCache('groups', scope)).toBeNull();
    });
});
