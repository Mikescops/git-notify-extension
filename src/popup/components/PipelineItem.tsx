import { Fragment, useState, type MouseEvent } from 'react';
import { ActionList, Link } from '@primer/react';
import {
    displayPipelineRef,
    formatDuration,
    humanizeCiName,
    pipelineStatusVisual,
    splitStageSteps,
    stageStatusVisual,
    stepTooltip
} from '../../common/pipelineProgress';
import { PipelineProgressRow, PipelineStage, PipelineStep } from '../../common/types';
import { createNewTab } from '../utils/createNewTab';
import { pipelineStatusIcon } from './PipelineBadge';

interface Props {
    pipeline: PipelineProgressRow;
}

const JobNode = ({ step }: { step: PipelineStep }) => {
    const { variant } = pipelineStatusVisual(step.status, 'Job');
    const duration = formatDuration(step.duration);

    return (
        <a
            href={step.webUrl}
            className={`pipelineNode pipelineNode-${variant}${
                step.allowFailure ? ' pipelineNodeAllowedFailure' : ''
            }`}
            title={stepTooltip(step)}
            onClick={(event: MouseEvent<HTMLElement>) => createNewTab(event, step.webUrl)}
        >
            <span className="pipelineNodeIcon">{pipelineStatusIcon(step.status)}</span>
            <span className="pipelineNodeText">
                <span className="pipelineNodeName">{step.name}</span>
                {duration ? <span className="pipelineNodeMeta">{duration}</span> : null}
            </span>
        </a>
    );
};

const StageColumn = ({ stage }: { stage: PipelineStage }) => {
    const { featured, skipped } = splitStageSteps(stage.steps);
    const [showSkipped, setShowSkipped] = useState(false);
    const { variant, title, status } = stageStatusVisual(stage.steps);
    const failed = featured.filter((step) => step.status === 'failed');
    const rest = featured.filter((step) => step.status !== 'failed');
    const skippedLabel = skipped.length === 1 ? '1 skipped' : `${skipped.length} skipped`;

    return (
        <section className={`pipelineGraphStage pipelineGraphStage-${variant}`} aria-label={title}>
            <header className="pipelineGraphStageHead">
                <span className={`pipelineStatus pipelineStatus-${variant}`}>{pipelineStatusIcon(status)}</span>
                <span className="pipelineGraphStageName">{humanizeCiName(stage.name)}</span>
            </header>
            {failed.length > 0 ? (
                <div className="pipelineFailedGroup">
                    <span className="pipelineFailedGroupLabel">
                        {failed.length === 1 ? 'Failed job' : 'Failed jobs'}
                    </span>
                    {failed.map((step) => (
                        <JobNode key={`${step.kind}-${step.id}`} step={step} />
                    ))}
                </div>
            ) : null}
            {rest.map((step) => (
                <JobNode key={`${step.kind}-${step.id}`} step={step} />
            ))}
            {showSkipped
                ? skipped.map((step) => <JobNode key={`${step.kind}-${step.id}`} step={step} />)
                : null}
            {skipped.length > 0 ? (
                <button
                    type="button"
                    className="pipelineSkippedToggle"
                    aria-expanded={showSkipped}
                    onClick={() => setShowSkipped((open) => !open)}
                >
                    {showSkipped ? 'Hide skipped' : skippedLabel}
                </button>
            ) : null}
        </section>
    );
};

export const PipelineItem = ({ pipeline }: Props) => {
    const { variant, title } = pipelineStatusVisual(pipeline.pipeline.status);
    const refLabel = displayPipelineRef(pipeline.pipeline.ref);

    return (
        <ActionList.Item className="mrItem pipelineItem">
            <div className="itemRow">
                <div className="projectMain">
                    <div className="pipelineHeadline">
                        <span className={`pipelineStatus pipelineStatus-${variant}`} title={title}>
                            {pipelineStatusIcon(pipeline.pipeline.status)}
                        </span>
                        <Link
                            as="a"
                            href={pipeline.mergeRequest.webUrl}
                            className="projectTitle"
                            title={pipeline.mergeRequest.title}
                            onClick={(event: MouseEvent<HTMLElement>) =>
                                createNewTab(event, pipeline.mergeRequest.webUrl)
                            }
                        >
                            {pipeline.mergeRequest.title}
                        </Link>
                    </div>
                    <div className="itemMeta">
                        <span className="projectPath">{pipeline.mergeRequest.reference}</span>
                        <Link
                            as="a"
                            href={pipeline.pipeline.webUrl}
                            className="pipelineRefLink"
                            title={title}
                            onClick={(event: MouseEvent<HTMLElement>) =>
                                createNewTab(event, pipeline.pipeline.webUrl)
                            }
                        >
                            {refLabel}
                        </Link>
                    </div>
                    {pipeline.stages.length > 0 ? (
                        <div className="pipelineGraph">
                            {pipeline.stages.map((stage, index) => (
                                <Fragment key={stage.name}>
                                    {index > 0 ? (
                                        <span className="pipelineGraphEdge" aria-hidden="true" />
                                    ) : null}
                                    <StageColumn stage={stage} />
                                </Fragment>
                            ))}
                        </div>
                    ) : null}
                    {pipeline.error ? <p className="pipelineRowError">{pipeline.error}</p> : null}
                </div>
            </div>
        </ActionList.Item>
    );
};
