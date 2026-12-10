import type { JSX } from 'react';
import { ActionList } from '@primer/react';
import { EmptyItems } from '../components/EmptyItems';
import { MergeRequestItem } from '../components/MergeRequestItem';
import { MergeRequestsDetails, PipelineProgressRow } from '../../common/types';

interface Props {
    mergeRequests: MergeRequestsDetails[];
    onOpenPipeline?: (pipeline: PipelineProgressRow) => void;
}

export const MergeRequests = (props: Props): JSX.Element => {
    const { mergeRequests, onOpenPipeline } = props;
    if (!mergeRequests || mergeRequests.length === 0) {
        return <EmptyItems />;
    }

    return (
        <ActionList className={'mrList'} role="list" variant="full">
            {mergeRequests.map((mr: MergeRequestsDetails) => (
                <MergeRequestItem mr={mr} key={mr.id} onOpenPipeline={onOpenPipeline} />
            ))}
        </ActionList>
    );
};
