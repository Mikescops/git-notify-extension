import * as browser from 'webextension-polyfill';
import { useState, useEffect } from 'react';
import {
    Button,
    TextInput,
    Tooltip,
    FormControl,
    Select,
    ThemeProvider,
    BaseStyles,
    Checkbox,
    CheckboxGroup
} from '@primer/react';
import { InfoIcon, ClockIcon } from '@primer/octicons-react';
import './style.css';
import { Configuration, TabId } from '../common/types';
import { AccountConfiguration } from './components/Account';
import { TooltipTrigger } from '../common/components/TooltipTrigger';
import { getConfiguration, updateConfiguration, defaultEmptyAccount, clearAccountStorage } from '../common/storage';

const getSettings = getConfiguration([
    'accounts',
    'refreshRate',
    'defaultTab',
    'alertBadgeCounters',
    'sumAlertBadgeCounters',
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

    const selectedCounters = new Set((configuration?.alertBadgeCounters ?? []).map(Number));

    return (
        <ThemeProvider colorMode="auto">
            <BaseStyles>
                <div className="optionsPage">
                    <h2>Main Settings</h2>
                    <div className="settingsCard">
                        <FormControl>
                            <FormControl.Label>
                                Refresh rate in seconds{' '}
                                <Tooltip type="label" text="It is not recommended to go below 30 seconds.">
                                    <TooltipTrigger>
                                        <InfoIcon size={15} className="infoIcon" />
                                    </TooltipTrigger>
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
                                <Select.Option value="projects">Projects</Select.Option>
                                <Select.Option value="pick">Pick</Select.Option>
                            </Select>
                        </FormControl>
                        <CheckboxGroup
                            disabled={!configuration}
                            onChange={(selected) => {
                                if (!configuration) {
                                    return;
                                }
                                updateConfigurationInMemory({
                                    alertBadgeCounters: selected
                                        .map((value) => parseInt(value, 10))
                                        .filter((value) => !Number.isNaN(value)),
                                    sumAlertBadgeCounters: selected.includes('sum')
                                });
                            }}
                        >
                            <CheckboxGroup.Label>
                                Alert badge counters{' '}
                                <Tooltip
                                    type="label"
                                    text={
                                        'You can select multiple counters but display might be too small. ' +
                                        'Enable Sum into one number to show a total instead (0⋅4⋅2 becomes 6).'
                                    }
                                >
                                    <TooltipTrigger>
                                        <InfoIcon size={15} className="infoIcon" />
                                    </TooltipTrigger>
                                </Tooltip>
                            </CheckboxGroup.Label>
                            <FormControl>
                                <Checkbox
                                    value="0"
                                    checked={selectedCounters.has(0)}
                                />
                                <FormControl.Label>To Review</FormControl.Label>
                            </FormControl>
                            <FormControl>
                                <Checkbox
                                    value="1"
                                    checked={selectedCounters.has(1)}
                                />
                                <FormControl.Label>Reviewed by others</FormControl.Label>
                            </FormControl>
                            <FormControl>
                                <Checkbox
                                    value="2"
                                    checked={selectedCounters.has(2)}
                                />
                                <FormControl.Label>Issues</FormControl.Label>
                            </FormControl>
                            <FormControl>
                                <Checkbox
                                    value="3"
                                    checked={selectedCounters.has(3)}
                                />
                                <FormControl.Label>To-Do List</FormControl.Label>
                            </FormControl>
                            <FormControl className="sumBadgeOption">
                                <Checkbox
                                    value="sum"
                                    checked={Boolean(configuration?.sumAlertBadgeCounters)}
                                />
                                <FormControl.Label>Sum into one number</FormControl.Label>
                            </FormControl>
                        </CheckboxGroup>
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
