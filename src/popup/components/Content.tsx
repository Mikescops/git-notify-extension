import { useCallback, useEffect, useState } from 'react';
import { ErrorKeys, PipelineProgressRow, TabId } from '../../common/types';
import { AppStatus } from '../types';
import { createEmptyListQuery, type ListQuery } from '../listQuery';
import { MergeRequestSendMessageReply } from '../utils/mergeRequestDownloader';

import { PickReviewer } from '../pages/PickReviewer';
import { Pipelines } from '../pages/Pipelines';
import { Projects } from '../pages/Projects';
import { Todos } from '../pages/Todos';
import { Issues } from '../pages/Issues';
import { ErrorFlash } from './ErrorFlash';
import { MergeRequests } from '../pages/MergeRequests';
import { Loading } from './Loading';
import { GlobalError } from '../../common/errors';
import { Onboarding } from '../pages/Onboarding';
import { getConfiguration } from '../../common/storage';

interface Props {
    appStatus: AppStatus;
    mrData: MergeRequestSendMessageReply;
    currentTab: TabId;
    error?: GlobalError;
    pipelineFocus?: PipelineProgressRow | null;
    onOpenPipeline?: (pipeline: PipelineProgressRow) => void;
    onClosePipeline?: () => void;
}

type ListQueryTab = 'to_review' | 'under_review' | 'drafts' | 'issues';

const emptyListQueries = (): Record<ListQueryTab, ListQuery> => ({
    to_review: createEmptyListQuery(),
    under_review: createEmptyListQuery(),
    drafts: createEmptyListQuery(),
    issues: createEmptyListQuery()
});

export const Content = (props: Props) => {
    const { appStatus, mrData, currentTab, error, pipelineFocus, onOpenPipeline, onClosePipeline } =
        props;

    const [draftInToReviewTab, setDraftInToReviewTab] = useState<boolean>(true);
    const [listQueries, setListQueries] = useState<Record<ListQueryTab, ListQuery>>(emptyListQueries);

    const updateListQuery = (tab: ListQueryTab, next: ListQuery) => {
        setListQueries((current) => ({ ...current, [tab]: next }));
    };

    const mapTabToErrorKey: Record<Exclude<TabId, 'pick' | 'projects' | 'pipelines'>, ErrorKeys> = {
        to_review: 'mrReceived',
        under_review: 'mrGiven',
        drafts: 'myDrafts',
        issues: 'issues',
        todo_list: 'todos'
    };

    const currentTabHasError =
        currentTab !== 'pick' &&
        currentTab !== 'projects' &&
        currentTab !== 'pipelines' &&
        mrData.errors.some(
            (accountError) => accountError.errors[mapTabToErrorKey[currentTab]] || accountError.errors.general
        );

    const displayErrorsForCurrentTab = () => {
        if (currentTab === 'pick' || currentTab === 'projects' || currentTab === 'pipelines') {
            return;
        }

        return mrData.errors.map((accountError) => {
            const localError = accountError.errors[mapTabToErrorKey[currentTab]];
            if (localError) {
                return <ErrorFlash key={accountError.uuid} accountUuid={accountError.uuid} error={localError} />;
            }
            if (accountError.errors.general) {
                return (
                    <ErrorFlash
                        key={accountError.uuid}
                        accountUuid={accountError.uuid}
                        error={accountError.errors.general}
                    />
                );
            }
        });
    };

    const contentSettings = useCallback(() => {
        const getSettings = getConfiguration(['accounts']);
        getSettings.then((settings) => {
            setDraftInToReviewTab(
                Boolean(settings.accounts.length > 0 ? settings.accounts[0].draftInToReviewTab : true)
            );
        });
    }, []);

    useEffect(() => contentSettings(), [contentSettings]);

    const isOnboardingError =
        error?.name === 'GitLabTokenNotSet' ||
        error?.name === 'GitLabAddressNotSet' ||
        error?.name === 'GitLabNoAccount';

    if (appStatus === 'error' && error && isOnboardingError) {
        return <Onboarding />;
    }

    if (pipelineFocus) {
        return <Pipelines focus={pipelineFocus} onBack={onClosePipeline} />;
    }

    if (currentTab === 'projects') {
        return <Projects />;
    }

    if (currentTab === 'pipelines') {
        return <Pipelines />;
    }

    if (appStatus === 'loading' || appStatus === 'idle') {
        return <Loading />;
    }

    if (appStatus === 'error' && error) {
        return <ErrorFlash error={error} />;
    }

    if (currentTab === 'issues') {
        return (
            <>
                {displayErrorsForCurrentTab()}
                {(mrData.issues.length > 0 || !currentTabHasError) && (
                    <Issues
                        issues={mrData.issues}
                        query={listQueries.issues}
                        onQueryChange={(next) => updateListQuery('issues', next)}
                    />
                )}
            </>
        );
    }

    if (currentTab === 'todo_list') {
        return (
            <>
                {displayErrorsForCurrentTab()}
                {(mrData.todos.length > 0 || !currentTabHasError) && <Todos todos={mrData.todos} />}
            </>
        );
    }

    if (currentTab === 'pick') {
        return <PickReviewer />;
    }

    const mrToDisplayByTabId = {
        to_review: mrData.mrReceived,
        under_review: mrData.mrGiven,
        drafts: mrData.myDrafts
    };

    let mergeRequestsToDisplay = mrToDisplayByTabId[currentTab] ?? mrData.mrReceived;

    if (currentTab === 'to_review' && !draftInToReviewTab) {
        mergeRequestsToDisplay = mergeRequestsToDisplay?.filter((mr) => !mr.work_in_progress);
    }

    const listTab: ListQueryTab = currentTab === 'under_review' || currentTab === 'drafts' ? currentTab : 'to_review';

    return (
        <>
            {displayErrorsForCurrentTab()}
            {(mergeRequestsToDisplay.length > 0 || !currentTabHasError) && (
                <MergeRequests
                    mergeRequests={mergeRequestsToDisplay}
                    query={listQueries[listTab]}
                    onQueryChange={(next) => updateListQuery(listTab, next)}
                    showDraftFilter={listTab !== 'drafts'}
                    onOpenPipeline={onOpenPipeline}
                />
            )}
        </>
    );
};
