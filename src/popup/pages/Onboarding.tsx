import * as browser from 'webextension-polyfill';
import { AlertIcon, ArrowRightIcon, LinkIcon } from '@primer/octicons-react';
import { ActionList, Avatar, Heading, PageLayout } from '@primer/react';
import { createNewTab } from '../utils/createNewTab';

export const Onboarding = () => {
    return (
        <PageLayout>
            <PageLayout.Content className="onboardingContent">
                <Heading className="onboardingHeading">Welcome to Git Notify for GitLab!</Heading>

                <ActionList>
                    <ActionList.Item
                        variant="danger"
                        className="onboardingItem"
                        onClick={() => browser.runtime.openOptionsPage()}
                    >
                        <ActionList.LeadingVisual>
                            <AlertIcon />
                        </ActionList.LeadingVisual>
                        Go to the options to configure the extension
                        <ActionList.TrailingVisual>
                            <ArrowRightIcon />
                        </ActionList.TrailingVisual>
                    </ActionList.Item>
                    <ActionList.Item
                        className="onboardingItem"
                        onClick={(event) => createNewTab(event, 'https://github.com/Mikescops/git-notify-extension')}
                    >
                        <ActionList.LeadingVisual>
                            <LinkIcon />
                        </ActionList.LeadingVisual>
                        github.com/Mikescops/git-notify-extension
                    </ActionList.Item>
                    <ActionList.Item
                        className="onboardingItem"
                        onClick={(event) => createNewTab(event, 'https://me.pixelswap.fr/')}
                    >
                        <ActionList.LeadingVisual>
                            <Avatar src="https://avatars.githubusercontent.com/u/4266283?s=40&v=4" />
                        </ActionList.LeadingVisual>
                        Created by Corentin Mors
                    </ActionList.Item>
                </ActionList>
            </PageLayout.Content>
        </PageLayout>
    );
};
