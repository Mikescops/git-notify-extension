import { Checkbox, CheckboxGroup, FormControl } from '@primer/react';
import { TABS, getVisibleTabIds, resolveVisibleTab } from '../../common/tabs';
import { Configuration, TabId } from '../../common/types';

interface Props {
    configuration?: Configuration;
    onUpdate: (data: Partial<Configuration>) => void;
}

export const VisibleTabsSettings = ({ configuration, onUpdate }: Props) => {
    const hiddenTabs = configuration?.hiddenTabs ?? [];
    const visibleTabs = getVisibleTabIds(hiddenTabs);

    const setTabVisible = (tabId: TabId, shown: boolean) => {
        if (!configuration) {
            return;
        }
        if (!shown && visibleTabs.length === 1 && visibleTabs[0] === tabId) {
            return;
        }
        const hidden = new Set(hiddenTabs);
        if (shown) {
            hidden.delete(tabId);
        } else {
            hidden.add(tabId);
        }
        const nextHiddenTabs = TABS.map((tab) => tab.id).filter((id) => hidden.has(id));
        onUpdate({
            hiddenTabs: nextHiddenTabs,
            defaultTab: resolveVisibleTab(nextHiddenTabs, configuration.defaultTab)
        });
    };

    return (
        <div className="settingsCard">
            <CheckboxGroup disabled={!configuration}>
                <CheckboxGroup.Label>Shown in the popup</CheckboxGroup.Label>
                <CheckboxGroup.Caption>
                    Unchecked tabs are hidden from the popup. At least one tab must stay visible.
                </CheckboxGroup.Caption>
                <div className="tabsCheckboxGrid">
                    {TABS.map((tab) => {
                        const isLastVisible = visibleTabs.length === 1 && visibleTabs[0] === tab.id;
                        return (
                            <FormControl key={tab.id} disabled={isLastVisible}>
                                <Checkbox
                                    value={tab.id}
                                    checked={visibleTabs.includes(tab.id)}
                                    disabled={isLastVisible}
                                    onChange={(event) => setTabVisible(tab.id, event.target.checked)}
                                />
                                <FormControl.Label>{tab.label}</FormControl.Label>
                            </FormControl>
                        );
                    })}
                </div>
            </CheckboxGroup>
        </div>
    );
};
