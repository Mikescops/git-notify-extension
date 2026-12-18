import { ThemeProvider } from '@primer/react/next';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MergeBadge } from './MergeBadge';

const renderBadge = (props: Parameters<typeof MergeBadge>[0]) =>
    render(
        <ThemeProvider>
            <MergeBadge {...props} />
        </ThemeProvider>
    );

describe('MergeBadge', () => {
    afterEach(() => {
        cleanup();
    });

    it('hides the badge when the merge request is mergeable', () => {
        const { container } = renderBadge({
            detailedMergeStatus: 'mergeable',
            mergeStatus: 'can_be_merged',
            mrApproved: false
        });

        expect(container.querySelector('.mrLabel')).toBeNull();
    });

    it('hides the badge when approval is the only blocker', () => {
        const { container } = renderBadge({
            detailedMergeStatus: 'not_approved',
            mergeStatus: 'can_be_merged',
            mrApproved: false
        });

        expect(container.querySelector('.mrLabel')).toBeNull();
    });

    it('shows a conflict title', () => {
        renderBadge({
            detailedMergeStatus: 'conflict',
            mergeStatus: 'cannot_be_merged',
            mrApproved: false
        });

        expect(screen.getByTitle('Cannot be merged, there are conflicts.')).toBeInTheDocument();
    });

    it('shows a rebase title', () => {
        renderBadge({
            detailedMergeStatus: 'need_rebase',
            mergeStatus: 'cannot_be_merged',
            mrApproved: false
        });

        expect(screen.getByTitle('Cannot be merged, you may need to rebase first.')).toBeInTheDocument();
    });

    it('falls back to merge_status when detailed_merge_status is missing', () => {
        renderBadge({
            mergeStatus: 'cannot_be_merged',
            mrApproved: false
        });

        expect(screen.getByTitle('Cannot be merged, you may need to rebase first.')).toBeInTheDocument();
    });
});
