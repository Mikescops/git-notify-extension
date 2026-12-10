import { Label } from '@primer/react';
import { CheckIcon, IterationsIcon, PlayIcon, SkipIcon, XIcon } from '@primer/octicons-react';
import { createNewTab } from '../utils/createNewTab';
import { PipelineSchema } from '@gitbeaker/rest';
import { pipelineStatusVisual } from '../../common/pipelineProgress';
import type { MouseEvent, ReactNode } from 'react';

interface Props {
    pipeline: PipelineSchema | null;
    onOpen?: () => void;
}

export const pipelineStatusIcon = (status: string): ReactNode => {
    if (status === 'success') {
        return <CheckIcon />;
    }
    if (status === 'failed') {
        return <XIcon />;
    }
    if (status === 'skipped' || status === 'canceled') {
        return <SkipIcon />;
    }
    if (status === 'manual') {
        return <PlayIcon />;
    }
    return <IterationsIcon />;
};

export const PipelineBadge = (props: Props) => {
    const { pipeline, onOpen } = props;

    if (!pipeline) {
        return <></>;
    }

    const { variant, title } = pipelineStatusVisual(pipeline.status);

    const handleClick = (event: MouseEvent<HTMLElement>) => {
        event.preventDefault();
        event.stopPropagation();
        if (onOpen) {
            onOpen();
            return;
        }
        createNewTab(event, pipeline.web_url);
    };

    return (
        <Label
            size="small"
            variant={variant}
            className={'mrLabel pipelineBadge'}
            title={title}
            onClick={handleClick}
        >
            {pipelineStatusIcon(pipeline.status)}
        </Label>
    );
};
