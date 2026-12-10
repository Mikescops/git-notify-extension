import { ClockIcon, InfoIcon } from '@primer/octicons-react';
import { FormControl, Select, TextInput, Tooltip } from '@primer/react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { TABS, getVisibleTabIds, resolveVisibleTab } from '../../common/tabs';
import { Configuration, TabId } from '../../common/types';

interface Props {
    configuration?: Configuration;
    onUpdate: (data: Partial<Configuration>) => void;
}

export const GeneralSettings = ({ configuration, onUpdate }: Props) => {
    const visibleTabs = getVisibleTabIds(configuration?.hiddenTabs);

    return (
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
                    onChange={(e) => onUpdate({ refreshRate: parseInt(e.target.value) })}
                    className="fullWidthInput"
                />
            </FormControl>
            <FormControl>
                <FormControl.Label>Default tab on opening</FormControl.Label>
                <Select
                    name="default-tab"
                    value={resolveVisibleTab(configuration?.hiddenTabs, configuration?.defaultTab)}
                    onChange={(e) => onUpdate({ defaultTab: e.target.value as TabId })}
                >
                    {TABS.filter((tab) => visibleTabs.includes(tab.id)).map((tab) => (
                        <Select.Option key={tab.id} value={tab.id}>
                            {tab.label}
                        </Select.Option>
                    ))}
                </Select>
            </FormControl>
        </div>
    );
};
