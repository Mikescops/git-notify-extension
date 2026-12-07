import * as browser from 'webextension-polyfill';
import { useState, useEffect } from 'react';
import { Button, TextInput, Tooltip, FormControl, Select, ThemeProvider, BaseStyles } from '@primer/react';
import { InfoIcon, ClockIcon } from '@primer/octicons-react';
import './style.css';
import { Configuration, TabId } from '../common/types';
import { AccountConfiguration } from './components/Account';
import { getConfiguration, updateConfiguration, defaultEmptyAccount, clearAccountStorage } from '../common/storage';

const getSettings = getConfiguration(['accounts', 'refreshRate', 'defaultTab', 'alertBadgeCounters', 'mode']);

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
            await browser.runtime.sendMessage({ type: 'updateRefreshRate', interval: data.refreshRate });
        }
    };

    const addNewAccount = () =>
        updateConfigurationInMemory({
            accounts: [...(configuration?.accounts || []), defaultEmptyAccount()]
        });

    const removeAccount = (index: number) => {
        const accounts = configuration?.accounts || [];
        void clearAccountStorage(accounts[index].uuid);
        accounts.splice(index, 1);
        updateConfigurationInMemory({ accounts });
    };

    return (
        <ThemeProvider colorMode="auto">
            <BaseStyles>
                <div className="optionsPage">
                    <h2>Main Settings</h2>
                    <div className="settingsCard">
                        <FormControl>
                            <FormControl.Label>
                                Refresh rate in seconds{' '}
                                <Tooltip text="It is not recommended to go below 30 seconds.">
                                    <Button
                                        variant="invisible"
                                        className="tooltipTrigger"
                                        aria-label="More information"
                                    >
                                        <InfoIcon size={15} className="infoIcon" />
                                    </Button>
                                </Tooltip>
                            </FormControl.Label>
                            <TextInput
                                leadingVisual={ClockIcon}
                                block
                                type="number"
                                name="refreshRate"
                                min="20"
                                value={configuration?.refreshRate}
                                placeholder="0"
                                onChange={(e) =>
                                    updateConfigurationInMemory({ refreshRate: parseInt(e.target.value) })
                                }
                                className="fullWidthInput"
                            />
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>Default tab on opening</FormControl.Label>
                            <Select
                                name="default-tab"
                                value={configuration?.defaultTab}
                                onChange={(e) =>
                                    updateConfigurationInMemory({ defaultTab: e.target.value as TabId })
                                }
                            >
                                <Select.Option value="to_review">To Review</Select.Option>
                                <Select.Option value="under_review">Under Review</Select.Option>
                                <Select.Option value="drafts">Drafts</Select.Option>
                                <Select.Option value="issues">Issues</Select.Option>
                                <Select.Option value="todo_list">To-Do List</Select.Option>
                            </Select>
                        </FormControl>
                        <FormControl>
                            <FormControl.Label>
                                Alert badge counters{' '}
                                <Tooltip text="You can select multiple counters but display might be too small.">
                                    <Button
                                        variant="invisible"
                                        className="tooltipTrigger"
                                        aria-label="More information"
                                    >
                                        <InfoIcon size={15} className="infoIcon" />
                                    </Button>
                                </Tooltip>
                            </FormControl.Label>
                            <select
                                name="alert-badge-counters"
                                multiple
                                onChange={(event) => {
                                    const options = [...event.target.selectedOptions].map((option) =>
                                        parseInt(option.value)
                                    );
                                    updateConfigurationInMemory({ alertBadgeCounters: options });
                                }}
                            >
                                <option selected={configuration?.alertBadgeCounters.includes(0)} value="0">
                                    To Review
                                </option>
                                <option selected={configuration?.alertBadgeCounters.includes(1)} value="1">
                                    Reviewed by others
                                </option>
                                <option selected={configuration?.alertBadgeCounters.includes(2)} value="2">
                                    Issues
                                </option>
                                <option selected={configuration?.alertBadgeCounters.includes(3)} value="3">
                                    To-Do List
                                </option>
                            </select>
                        </FormControl>
                    </div>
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
                </div>
            </BaseStyles>
        </ThemeProvider>
    );
};
