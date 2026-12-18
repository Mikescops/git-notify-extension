import { sendBackgroundMessage } from '../../common/messages';
import { getGlobalError } from '../../common/storage/index.js';

export const pingBackend = async (forceRefresh?: boolean): Promise<Error | null> => {
    if (forceRefresh) {
        if ((await sendBackgroundMessage({ type: 'getLatestDataFromGitLab' })) !== true) {
            return getGlobalError();
        }
    } else if ((await sendBackgroundMessage({ type: 'ping' })) !== 'pong') {
        return new Error('Extension backend is unresponsive, try to reload the extension');
    }

    return getGlobalError();
};
