import { describe, expect, it } from 'vitest';
import { removeDuplicateMergeRequests, removeDuplicateObjectFromArray } from './dedup';

describe('removeDuplicateObjectFromArray', () => {
    it('keeps the first object for a key', () => {
        expect(
            removeDuplicateObjectFromArray(
                [
                    { id: 1, name: 'ada' },
                    { id: 1, name: 'duplicate' },
                    { id: 2, name: 'grace' }
                ],
                'id'
            )
        ).toEqual([
            { id: 1, name: 'ada' },
            { id: 2, name: 'grace' }
        ]);
    });
});

describe('removeDuplicateMergeRequests', () => {
    it('keeps merge requests that share an iid across projects', () => {
        const first = { id: 101, iid: 7, project_id: 1, title: 'Frontend' };
        const second = { id: 202, iid: 7, project_id: 2, title: 'Backend' };

        expect(removeDuplicateMergeRequests([first, second, { ...first, title: 'copy' }])).toEqual([
            first,
            second
        ]);
    });

    it('falls back to project_id and iid when id is missing', () => {
        const first = { iid: 7, project_id: 1, title: 'Frontend' };
        const second = { iid: 7, project_id: 2, title: 'Backend' };
        const duplicate = { iid: 7, project_id: 1, title: 'copy' };

        expect(removeDuplicateMergeRequests([first, second, duplicate])).toEqual([first, second]);
    });
});
