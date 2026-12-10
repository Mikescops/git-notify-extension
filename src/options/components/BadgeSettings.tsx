import { InfoIcon } from '@primer/octicons-react';
import { Checkbox, CheckboxGroup, FormControl, Tooltip } from '@primer/react';
import { TooltipTrigger } from '../../common/components/TooltipTrigger';
import { Configuration } from '../../common/types';

interface Props {
    configuration?: Configuration;
    onUpdate: (data: Partial<Configuration>) => void;
}

const BADGE_COUNTERS = [
    { value: 0, label: 'To Review' },
    { value: 1, label: 'Reviewed by others' },
    { value: 2, label: 'Issues' },
    { value: 3, label: 'To-Do List' }
] as const;

export const BadgeSettings = ({ configuration, onUpdate }: Props) => {
    const selectedCounters = new Set((configuration?.alertBadgeCounters ?? []).map(Number));

    const setCounterSelected = (value: number, selected: boolean) => {
        if (!configuration) {
            return;
        }
        const nextCounters = new Set(selectedCounters);
        if (selected) {
            nextCounters.add(value);
        } else {
            nextCounters.delete(value);
        }
        onUpdate({ alertBadgeCounters: [...nextCounters].sort() });
    };

    return (
        <div className="settingsCard">
            <CheckboxGroup disabled={!configuration}>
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
                <div className="checkboxGrid">
                    {BADGE_COUNTERS.map((counter) => (
                        <FormControl key={counter.value}>
                            <Checkbox
                                value={String(counter.value)}
                                checked={selectedCounters.has(counter.value)}
                                onChange={(event) => setCounterSelected(counter.value, event.target.checked)}
                            />
                            <FormControl.Label>{counter.label}</FormControl.Label>
                        </FormControl>
                    ))}
                </div>
                <div className="sumBadgeOption">
                    <FormControl>
                        <Checkbox
                            value="sum"
                            checked={Boolean(configuration?.sumAlertBadgeCounters)}
                            onChange={(event) => onUpdate({ sumAlertBadgeCounters: event.target.checked })}
                        />
                        <FormControl.Label>Sum into one number</FormControl.Label>
                    </FormControl>
                </div>
            </CheckboxGroup>
        </div>
    );
};
