import { useState, useCallback, useEffect } from 'react';
import { ThemeProvider, BaseStyles } from '@primer/react';
import * as browser from 'webextension-polyfill';
import { Nav } from './components/Nav';
import { Content } from './components/Content';
import { Footer } from './components/Footer';
import { getMergeRequestList, MergeRequestSendMessageReply } from './utils/mergeRequestDownloader';
import { pingBackend } from './utils/ping';
import { isTabId, resolveVisibleTab } from '../common/tabs';
import { PipelineProgressRow, TabId } from '../common/types';
import { AppStatus } from './types';
import { GlobalError } from '../common/errors';
import { getConfiguration, mapLegacyDefaultTab, setCurrentAccountUuids } from '../common/storage';
import { readForcedTabFromUrl } from './utils/createNewTab';

import './style.css';
import './components/style.css';

const DEFAULT_TAB_STORAGE_KEY = 'gitNotify:defaultTab';

const forcedTabFromUrl = (): TabId | undefined => {
    const view = readForcedTabFromUrl();
    return view && isTabId(view) ? view : undefined;
};

const readStoredDefaultTab = (): TabId => {
    const forced = forcedTabFromUrl();
    if (forced) {
        return forced;
    }
    try {
        return mapLegacyDefaultTab(localStorage.getItem(DEFAULT_TAB_STORAGE_KEY)) ?? 'to_review';
    } catch {
        return 'to_review';
    }
};

export const App = () => {
    const [appStatus, setAppStatus] = useState<AppStatus>('idle');
    const [error, setError] = useState<GlobalError>();
    const [mrData, setMrData] = useState<MergeRequestSendMessageReply>({
        mrReceived: [],
        mrToReview: 0,
        mrGiven: [],
        mrReviewed: 0,
        myDrafts: [],
        issues: [],
        todos: [],
        lastUpdateDateUnix: Date.now(),
        errors: []
    });

    const [currentTab, setCurrentTab] = useState<TabId>(readStoredDefaultTab);
    const [hiddenTabs, setHiddenTabs] = useState<TabId[]>([]);
    const [gitlabAddress, setGitlabAddress] = useState('');
    const [pipelineFocus, setPipelineFocus] = useState<PipelineProgressRow | null>(null);
    const standalonePipelines = forcedTabFromUrl() === 'pipelines';

    const selectTab = useCallback((tab: TabId) => {
        setPipelineFocus(null);
        setCurrentTab(tab);
    }, []);

    const applySettings = useCallback(() => {
        const getSettings = getConfiguration(['defaultTab', 'accounts', 'hiddenTabs']);
        getSettings.then((settings) => {
            const forcedTab = forcedTabFromUrl();
            const configuredDefault = resolveVisibleTab(settings.hiddenTabs, settings.defaultTab ?? 'to_review');
            setCurrentTab(resolveVisibleTab(settings.hiddenTabs, forcedTab ?? configuredDefault));
            setHiddenTabs(settings.hiddenTabs ?? []);
            try {
                localStorage.setItem(DEFAULT_TAB_STORAGE_KEY, configuredDefault);
            } catch {
                // Ignore private-mode failures.
            }
            setCurrentAccountUuids((settings.accounts ?? []).map((account) => account.uuid));
            setGitlabAddress(settings.accounts.length > 0 ? settings.accounts[0].address ?? 'https://gitlab.com' : '');
        });
    }, []);

    useEffect(() => {
        if (error) {
            setAppStatus('error');
        }
    }, [error]);

    // useEffect vs useCallback
    // https://medium.com/@infinitypaul/reactjs-useeffect-usecallback-simplified-91e69fb0e7a3
    const fetchData = useCallback((forceRefresh?: boolean) => {
        if (forceRefresh) {
            setAppStatus('loading');
        }
        pingBackend(forceRefresh)
            .then((handledError) => {
                if (handledError) {
                    setAppStatus('error');
                    return setError(handledError);
                }

                getMergeRequestList()
                    .then((response) => {
                        if (!response) {
                            return setError(new Error('Something went wrong'));
                        }

                        setMrData(response);
                        setAppStatus('success');
                    })
                    .catch((error: Error) => setError(error));
            })
            .catch((error: Error) => setError(error));
    }, []);

    // call fetch data and apply settings at component mount
    useEffect(() => fetchData(), [fetchData]);
    useEffect(() => applySettings(), [applySettings]);

    useEffect(() => {
        const handleMessage = (message: unknown) => {
            if (
                typeof message === 'object' &&
                message !== null &&
                'type' in message &&
                message.type === 'gitlabDataUpdated'
            ) {
                fetchData();
            }
        };

        browser.runtime.onMessage.addListener(handleMessage);
        return () => {
            browser.runtime.onMessage.removeListener(handleMessage);
        };
    }, [fetchData]);

    // prevent details element from closing when clicking on summary
    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (
                target.tagName.toLowerCase() === 'summary' &&
                target.parentElement?.tagName.toLowerCase() === 'details'
            ) {
                event.stopPropagation();
            }
        };

        document.addEventListener('click', handleClick, true);

        return () => {
            document.removeEventListener('click', handleClick, true);
        };
    }, []);

    return (
        <ThemeProvider colorMode="auto">
            <BaseStyles>
                <div className={standalonePipelines ? 'container containerStandalone' : 'container'}>
                    <Nav
                        currentTab={currentTab}
                        setCurrentTab={selectTab}
                        mrData={mrData}
                        hiddenTabs={hiddenTabs}
                    />
                    <Content
                        appStatus={appStatus}
                        mrData={mrData}
                        currentTab={currentTab}
                        error={error}
                        pipelineFocus={pipelineFocus}
                        onOpenPipeline={setPipelineFocus}
                        onClosePipeline={() => setPipelineFocus(null)}
                    />
                    <Footer
                        currentTab={currentTab}
                        mrData={mrData}
                        appStatus={appStatus}
                        fetchData={fetchData}
                        gitlabAddress={gitlabAddress}
                    />
                </div>
            </BaseStyles>
        </ThemeProvider>
    );
};
