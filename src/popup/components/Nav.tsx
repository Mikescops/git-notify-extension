import React from 'react';
import { UnderlineNav } from '@primer/react';
import { countAttentionPipelines } from '../../common/pipelineProgress';
import { TABS } from '../../common/tabs';
import { TabId } from '../../common/types';
import { MergeRequestSendMessageReply } from '../utils/mergeRequestDownloader';

interface Props {
    currentTab: TabId;
    setCurrentTab: (tab: TabId) => void;
    mrData: MergeRequestSendMessageReply;
    hiddenTabs?: TabId[];
}

const NAV_COLORS: Record<TabId, string> = {
    to_review: '220, 53, 69',
    under_review: '40, 167, 69',
    drafts: 'var(--nav-drafts-rgb)',
    issues: '253, 126, 20',
    todo_list: '31, 120, 209',
    pipelines: '111, 66, 193',
    projects: '88, 166, 255',
    pick: '200, 200, 200'
};

const visibleCounter = (value: string | number | undefined): string | number | undefined => {
    if (value === undefined || value === 0 || value === '0') {
        return undefined;
    }
    return value;
};

export const Nav = (props: Props) => {
    const { currentTab, setCurrentTab, mrData, hiddenTabs = [] } = props;

    const givenCount = mrData?.mrGiven?.length ?? 0;
    const mrDataReviewRatio = givenCount > 0 ? `${mrData.mrReviewed} / ${givenCount}` : undefined;
    const hidden = new Set(hiddenTabs);

    const pipelineCount = countAttentionPipelines([
        ...(mrData?.mrReceived ?? []),
        ...(mrData?.mrGiven ?? []),
        ...(mrData?.myDrafts ?? [])
    ]);

    const counters: Partial<Record<TabId, string | number | undefined>> = {
        to_review: visibleCounter(mrData?.mrToReview),
        under_review: visibleCounter(mrDataReviewRatio),
        drafts: visibleCounter(mrData?.myDrafts?.length),
        issues: visibleCounter(mrData?.issues?.length),
        todo_list: visibleCounter(mrData?.todos?.length),
        pipelines: visibleCounter(pipelineCount)
    };

    const items = TABS.filter((tab) => !hidden.has(tab.id)).map((tab) => ({
        label: tab.label,
        navigation: tab.id,
        color: NAV_COLORS[tab.id],
        counter: counters[tab.id]
    }));

    return (
        <UnderlineNav aria-label="Main" loadingCounters={!mrData} variant="flush" hideIconsBreakpoint={null}>
            {items.map((item) => (
                <UnderlineNav.Item
                    key={item.navigation}
                    href={`#${item.navigation}`}
                    onClick={() => setCurrentTab(item.navigation)}
                    aria-current={currentTab === item.navigation ? 'page' : undefined}
                    aria-label={item.label}
                    title={item.label}
                    counter={item.counter}
                    className="navItem"
                    data-nav-item=""
                    style={{ '--nav-rgb': item.color } as React.CSSProperties}
                >
                    {item.label}
                </UnderlineNav.Item>
            ))}
        </UnderlineNav>
    );
};
