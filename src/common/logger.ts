import { config } from '../config/config';

export const logger = (...message: unknown[]) => {
    if (config.mode === 'production') {
        return;
    }
    console.log(`[LOG] ${message.join(' ')}`);
};
