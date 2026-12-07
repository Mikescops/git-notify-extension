import { Label } from '@primer/react';
import { CheckIcon, XIcon, IterationsIcon } from '@primer/octicons-react';
import { createNewTab } from '../utils/createNewTab';
import { PipelineSchema } from '@gitbeaker/rest';

interface Props {
    pipeline: PipelineSchema | null;
}

export const PipelineBadge = (props: Props) => {
    const { pipeline } = props;

    if (!pipeline) {
        return <></>;
    }

    let variant: 'attention' | 'success' | 'danger' = 'attention';
    let title = `Pipeline is ${pipeline.status}`;
    let icon = <IterationsIcon />;

    if (pipeline.status === 'success') {
        variant = 'success';
        title = 'Pipeline succeeded';
        icon = <CheckIcon />;
    }

    if (pipeline.status === 'failed') {
        variant = 'danger';
        title = 'Pipeline failed';
        icon = <XIcon />;
    }

    return (
        <Label
            size="small"
            variant={variant}
            className={'mrLabel pipelineBadge'}
            title={title}
            onClick={(event) => createNewTab(event, pipeline.web_url)}
        >
            {icon}
        </Label>
    );
};
