import * as browser from 'webextension-polyfill';
import { useCallback } from 'react';
import { Tooltip, ProgressBar, Button, LinkButton } from '@primer/react';
import { SyncIcon, VersionsIcon, PeopleIcon, GearIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { getHumanReadableDate } from '../helpers';
import { MergeRequestSendMessageReply } from '../utils/mergeRequestDownloader';
import { TabId } from '../../common/types';
import { AppStatus } from '../types';
import { createNewTab } from '../utils/createNewTab';

interface Props {
    currentTab: TabId;
    mrData: MergeRequestSendMessageReply;
    appStatus: AppStatus;
    fetchData: (forceRefresh?: boolean) => void;
    gitlabAddress: string;
}

export const Footer = (props: Props) => {
    const { currentTab, mrData, appStatus, fetchData, gitlabAddress } = props;

    const openSettings = useCallback(() => browser.runtime.openOptionsPage(), []);

    const getMrRatio = useCallback(() => {
        if (appStatus !== 'success' || mrData === null) {
            return -1;
        }
        if (currentTab !== 'to_review' && currentTab !== 'under_review') {
            return -1;
        }
        const mrTotal =
            currentTab === 'to_review' ? (mrData.mrReceived?.length ?? 0) : (mrData.mrGiven?.length ?? 0);
        const mrNumber = currentTab === 'to_review' ? mrTotal - mrData.mrToReview : mrData.mrReviewed;
        let rate = 0;
        if (mrNumber && mrTotal) {
            rate = mrNumber / mrTotal;
        }
        return Math.floor(rate * 100);
    }, [appStatus, mrData, currentTab]);

    return (
        <div className="footer">
            <div className="progressBar">
                <Tooltip
                    type="label"
                    text={
                        getMrRatio() >= 0
                            ? `${getMrRatio()}% reviewed, keep the good work!`
                            : 'Nothing to measure here...'
                    }
                    direction="n"
                >
                    <TooltipTrigger>
                        <ProgressBar progress={Math.max(getMrRatio(), 0)} className="reviewProgress" />
                    </TooltipTrigger>
                </Tooltip>
            </div>

            <div className="footerActions">
                <Tooltip text={'Last update: ' + getHumanReadableDate(mrData.lastUpdateDateUnix)} direction="n">
                    <Button
                        onClick={() => {
                            if (appStatus !== 'loading') {
                                fetchData(true);
                            }
                        }}
                        variant="default"
                        size="small"
                        className="footerButton"
                        aria-disabled={appStatus === 'loading'}
                    >
                        <SyncIcon /> Refresh
                    </Button>
                </Tooltip>

                <Tooltip type="label" text={'Open your projects'} direction="n">
                    <LinkButton
                        href={gitlabAddress + '/dashboard/projects'}
                        onClick={(event: React.MouseEvent<HTMLElement>) =>
                            createNewTab(event, gitlabAddress + '/dashboard/projects')
                        }
                        variant="default"
                        size="small"
                        className="footerButton"
                    >
                        <VersionsIcon />
                    </LinkButton>
                </Tooltip>

                <Tooltip type="label" text={'Open your groups'} direction="n">
                    <LinkButton
                        href={gitlabAddress + '/dashboard/groups'}
                        onClick={(event: React.MouseEvent<HTMLElement>) =>
                            createNewTab(event, gitlabAddress + '/dashboard/groups')
                        }
                        variant="default"
                        size="small"
                        className="footerButton"
                    >
                        <PeopleIcon />
                    </LinkButton>
                </Tooltip>

                <Button onClick={openSettings} variant="default" size="small">
                    <GearIcon /> Options
                </Button>
            </div>
        </div>
    );
};
