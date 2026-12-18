import { useState, useEffect } from 'react';
import { sendBackgroundMessage } from '../common/messages';
import { Button, ThemeProvider, BaseStyles } from '@primer/react';
import './style.css';
import { Configuration } from '../common/types';
import { AccountConfiguration } from './components/Account';
import { BadgeSettings } from './components/BadgeSettings';
import { GeneralSettings } from './components/GeneralSettings';
import { VisibleTabsSettings } from './components/VisibleTabsSettings';
import { getConfiguration, updateConfiguration, defaultEmptyAccount, clearAccountStorage } from '../common/storage';

const getSettings = getConfiguration([
    'accounts',
    'refreshRate',
    'defaultTab',
    'alertBadgeCounters',
    'sumAlertBadgeCounters',
    'hiddenTabs',
    'mode'
]);

export const App = () => {
    const [configuration, setConfiguration] = useState<Configuration>();

    useEffect(() => {
        getSettings.then((settings) => {
            if (!settings) {
                return;
            }
            setConfiguration(settings);
        });
    }, []);

    const updateConfigurationInMemory = async (data: Partial<Configuration>) => {
        if (!configuration) {
            return;
        }
        setConfiguration({ ...configuration, ...data });
        await updateConfiguration(data);
        if (data.refreshRate) {
            await sendBackgroundMessage({ type: 'updateRefreshRate', interval: data.refreshRate });
        }
    };

    const addNewAccount = () =>
        updateConfigurationInMemory({
            accounts: [...(configuration?.accounts || []), defaultEmptyAccount()]
        });

    const removeAccount = (index: number) => {
        const accounts = [...(configuration?.accounts || [])];
        void clearAccountStorage(accounts[index].uuid);
        accounts.splice(index, 1);
        updateConfigurationInMemory({ accounts });
    };

    return (
        <ThemeProvider colorMode="auto">
            <BaseStyles>
                <div className="optionsPage">
                    <div className="settingsGrid">
                        <section className="settingsSection">
                            <h2>General</h2>
                            <GeneralSettings
                                configuration={configuration}
                                onUpdate={updateConfigurationInMemory}
                            />
                        </section>
                        <section className="settingsSection">
                            <h2>Badge</h2>
                            <BadgeSettings
                                configuration={configuration}
                                onUpdate={updateConfigurationInMemory}
                            />
                        </section>
                        <section className="settingsSection settingsSectionFull">
                            <h2>Popup tabs</h2>
                            <VisibleTabsSettings
                                configuration={configuration}
                                onUpdate={updateConfigurationInMemory}
                            />
                        </section>
                    </div>
                    <section className="settingsSection">
                        <h2>Accounts</h2>
                        {configuration?.accounts.map((account, index) => (
                            <AccountConfiguration
                                key={index}
                                accountIndex={index}
                                account={account}
                                removeAccount={() => removeAccount(index)}
                            />
                        ))}
                        <Button onClick={addNewAccount}>Add account</Button>
                    </section>
                </div>
            </BaseStyles>
        </ThemeProvider>
    );
};
