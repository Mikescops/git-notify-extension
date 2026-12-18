import { Configuration } from '../common/types';

export const config = {
    mode: 'production',
    defaultTab: 'to_review',
    alertBadgeCounters: [0],
    sumAlertBadgeCounters: false,
    accounts: [
        /* {
            uuid: globalThis.crypto.randomUUID(),
            gitlabCE: false,
            token: '',
            address: '',
            draftInToReviewTab: true,
            hideArchivedProjectMergeRequests: false,
            projectDirectoryPrefix: ''
        } */
    ],
    refreshRate: 60,
    hiddenTabs: []
} satisfies Configuration;
