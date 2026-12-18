import { useEffect, useState, type JSX } from 'react';
import { ActionList } from '@primer/react';
import { LinkExternalIcon } from '@primer/octicons-react';
import { GITLAB_QUERY_PIPELINE_STEPS } from '../../common/gitlabQueries';
import {
    PIPELINE_POLL_INTERVAL_MS,
    findPipelineRow,
    hasInProgressPipeline
} from '../../common/pipelineProgress';
import { PipelineProgressRow } from '../../common/types';
import { ErrorFlash } from '../components/ErrorFlash';
import { Loading } from '../components/Loading';
import { PipelineItem } from '../components/PipelineItem';
import { SubNav } from '../components/SubNav';
import { createNewTab, getPipelinesStandaloneUrl, readForcedTabFromUrl } from '../utils/createNewTab';
import { useGitlabQuery } from '../utils/useGitlabQuery';

const emptyPipelines: PipelineProgressRow[] = [];

interface Props {
    focus?: PipelineProgressRow;
    onBack?: () => void;
}

export const Pipelines = ({ focus, onBack }: Props): JSX.Element => {
    const standalone = readForcedTabFromUrl() === 'pipelines' && !focus;
    const [refreshKey, setRefreshKey] = useState(0);
    const {
        data: pipelines,
        loading,
        hydrating,
        refreshing,
        error,
        dismissError
    } = useGitlabQuery<PipelineProgressRow[]>({
        cacheKey: GITLAB_QUERY_PIPELINE_STEPS,
        message: { type: 'getPipelineSteps' },
        fallback: emptyPipelines,
        refreshKey
    });

    const focusedPipeline = focus
        ? findPipelineRow(pipelines, focus.pipeline.id, focus.pipeline.projectId, focus.accountUuid) ?? focus
        : null;
    const rows = focusedPipeline ? [focusedPipeline] : pipelines;
    const inProgress = hasInProgressPipeline(rows);

    useEffect(() => {
        if (!inProgress) {
            return;
        }
        const timer = window.setInterval(() => {
            setRefreshKey((value) => value + 1);
        }, PIPELINE_POLL_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, [inProgress]);

    if ((loading || hydrating) && !focusedPipeline) {
        return <Loading />;
    }

    const showEmpty = rows.length === 0;
    let statusCopy: string | null = 'Merge request pipelines';
    if (focusedPipeline) {
        statusCopy = null;
    } else if (refreshing) {
        statusCopy = 'Updating pipelines';
    } else if (inProgress) {
        statusCopy = 'Watching running pipelines';
    }

    return (
        <>
            <SubNav
                title={statusCopy}
                onBack={onBack}
                action={
                    standalone || onBack
                        ? null
                        : {
                            label: 'Open in tab',
                            icon: LinkExternalIcon,
                            onClick: (event) => createNewTab(event, getPipelinesStandaloneUrl())
                        }
                }
            />
            {error ? <ErrorFlash error={error} compact onDismiss={dismissError} /> : null}
            {showEmpty ? (
                <div className="emptyContainer">
                    <p className="emptyCopy">No pipeline on the tracked merge requests</p>
                </div>
            ) : (
                <ActionList className="mrList" role="list" variant="full">
                    {rows.map((pipeline) => (
                        <PipelineItem key={pipeline.key} pipeline={pipeline} />
                    ))}
                </ActionList>
            )}
        </>
    );
};
