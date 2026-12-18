import * as browser from 'webextension-polyfill';
import { useCallback, type MouseEvent } from 'react';
import { Tooltip, ProgressBar, Button, LinkButton, ActionMenu, ActionList, IconButton } from '@primer/react';
import { SyncIcon, VersionsIcon, PeopleIcon, GearIcon } from '@primer/octicons-react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { uniqueAccountHosts } from '../../common/gitlabHost';
import { getHumanReadableDate } from '../helpers';
import { MergeRequestSendMessageReply } from '../utils/mergeRequestDownloader';
import { Account, TabId } from '../../common/types';
import { AppStatus } from '../types';
import { createNewTab } from '../utils/createNewTab';

interface Props {
    currentTab: TabId;
    mrData: MergeRequestSendMessageReply;
    appStatus: AppStatus;
    fetchData: (forceRefresh?: boolean) => void;
    accounts: Account[];
}

const dashboardUrl = (origin: string, path: 'projects' | 'groups'): string => `${origin}/dashboard/${path}`;

export const Footer = (props: Props) => {
    const { currentTab, mrData, appStatus, fetchData, accounts } = props;
    const hosts = uniqueAccountHosts(accounts);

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

    const hostMenu = (path: 'projects' | 'groups', label: string, icon: typeof VersionsIcon) => {
        if (hosts.length === 0) {
            return null;
        }

        const IconVisual = icon;

        if (hosts.length === 1) {
            const url = dashboardUrl(hosts[0].origin, path);
            return (
                <Tooltip type="label" text={label} direction="n">
                    <LinkButton
                        href={url}
                        aria-label={label}
                        onClick={(event: MouseEvent<HTMLElement>) => createNewTab(event, url)}
                        variant="default"
                        size="small"
                        className="footerButton"
                    >
                        <IconVisual />
                    </LinkButton>
                </Tooltip>
            );
        }

        return (
            <ActionMenu>
                <ActionMenu.Anchor>
                    <IconButton
                        icon={icon}
                        aria-label={label}
                        variant="default"
                        size="small"
                        className="footerButton"
                    />
                </ActionMenu.Anchor>
                <ActionMenu.Overlay width="medium" align="end">
                    <ActionList>
                        {hosts.map((host) => {
                            const url = dashboardUrl(host.origin, path);
                            return (
                                <ActionList.Item
                                    key={`${path}-${host.host}`}
                                    onSelect={() => {
                                        void browser.tabs.create({ url, active: true });
                                    }}
                                >
                                    {host.host}
                                </ActionList.Item>
                            );
                        })}
                    </ActionList>
                </ActionMenu.Overlay>
            </ActionMenu>
        );
    };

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

                {hostMenu('projects', 'Open your projects', VersionsIcon)}
                {hostMenu('groups', 'Open your groups', PeopleIcon)}

                <Button onClick={openSettings} variant="default" size="small">
                    <GearIcon /> Options
                </Button>
            </div>
        </div>
    );
};
