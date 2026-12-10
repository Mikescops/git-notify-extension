import React from 'react';
import { UnderlineNav } from '@primer/react';
import { CodeOfConductIcon, Icon, RepoIcon } from '@primer/octicons-react';
import { MergeRequestSendMessageReply } from '../utils/mergeRequestDownloader';
import { TABS } from '../../common/tabs';
import { TabId } from '../../common/types';

interface Props {
    currentTab: TabId;
    setCurrentTab: React.Dispatch<React.SetStateAction<TabId>>;
    mrData: MergeRequestSendMessageReply;
    hiddenTabs?: TabId[];
}

const NAV_EXTRAS: Record<TabId, { color: string; icon?: Icon; iconOnly?: boolean }> = {
    to_review: { color: '220, 53, 69' },
    under_review: { color: '40, 167, 69' },
    drafts: { color: 'var(--nav-drafts-rgb)' },
    issues: { color: '253, 126, 20' },
    todo_list: { color: '31, 120, 209' },
    projects: { color: '88, 166, 255', icon: RepoIcon, iconOnly: true },
    pick: { color: '200, 200, 200', icon: CodeOfConductIcon, iconOnly: true }
};

export const Nav = (props: Props) => {
    const { currentTab, setCurrentTab, mrData, hiddenTabs = [] } = props;

    const mrDataReviewRatio =
        mrData?.mrReviewed || mrData?.mrGiven ? `${mrData.mrReviewed} / ${mrData.mrGiven.length}` : undefined;
    const issuesCount = mrData?.issues ? mrData.issues.length : 0;
    const hidden = new Set(hiddenTabs);

    const counters: Partial<Record<TabId, string | number>> = {
        to_review: mrData?.mrToReview,
        under_review: mrDataReviewRatio,
        drafts: mrData?.myDrafts?.length,
        issues: issuesCount,
        todo_list: mrData?.todos?.length
    };

    const items = TABS.filter((tab) => !hidden.has(tab.id)).map((tab) => ({
        label: tab.label,
        navigation: tab.id,
        ...NAV_EXTRAS[tab.id],
        counter: counters[tab.id]
    }));

    return (
        <UnderlineNav aria-label="Main" loadingCounters={!mrData} variant="flush" hideIconsBreakpoint={null}>
            {items.map((item, index) => (
                <UnderlineNav.Item
                    key={index}
                    href={`#${item.navigation}`}
                    onClick={() => setCurrentTab(item.navigation)}
                    aria-current={currentTab === item.navigation ? 'page' : undefined}
                    aria-label={item.label}
                    title={item.label}
                    counter={item.counter}
                    icon={item.icon}
                    className={item.iconOnly ? 'navItem navItemIconOnly' : 'navItem'}
                    data-nav-item=""
                    style={{ '--nav-rgb': item.color } as React.CSSProperties}
                >
                    {item.label}
                </UnderlineNav.Item>
            ))}
        </UnderlineNav>
    );
};
