import { describe, expect, it } from 'vitest';
import { reviewStatusFromState, reviewStatusLabel, reviewStatusRank } from './reviewerStatus';

describe('reviewStatusFromState', () => {
    it('maps requested changes ahead of an approval', () => {
        expect(reviewStatusFromState('requested_changes', true)).toBe('changes-requested');
        expect(reviewStatusFromState('requested_changes', false)).toBe('changes-requested');
    });

    it('treats approved_by as approval when GitLab reports reviewed', () => {
        expect(reviewStatusFromState('reviewed', true)).toBe('approved');
        expect(reviewStatusFromState('unreviewed', true)).toBe('approved');
        expect(reviewStatusFromState(undefined, true)).toBe('approved');
    });

    it('maps a submitted review without approval to commented', () => {
        expect(reviewStatusFromState('reviewed', false)).toBe('commented');
        expect(reviewStatusFromState('approved', false)).toBe('approved');
    });

    it('leaves pending and withdrawn reviews unmarked', () => {
        expect(reviewStatusFromState('unreviewed', false)).toBeUndefined();
        expect(reviewStatusFromState('review_started', false)).toBeUndefined();
        expect(reviewStatusFromState('unapproved', false)).toBeUndefined();
        expect(reviewStatusFromState(undefined, false)).toBeUndefined();
    });
});

describe('reviewStatusLabel', () => {
    it('describes each visible review mark', () => {
        expect(reviewStatusLabel('approved')).toBe('approved');
        expect(reviewStatusLabel('commented')).toBe('commented');
        expect(reviewStatusLabel('changes-requested')).toBe('requested changes');
    });
});

describe('reviewStatusRank', () => {
    it('sorts marked reviewers ahead of unmarked ones', () => {
        expect(reviewStatusRank('approved')).toBeGreaterThan(reviewStatusRank('changes-requested'));
        expect(reviewStatusRank('changes-requested')).toBeGreaterThan(reviewStatusRank('commented'));
        expect(reviewStatusRank('commented')).toBeGreaterThan(reviewStatusRank(undefined));
    });
});
