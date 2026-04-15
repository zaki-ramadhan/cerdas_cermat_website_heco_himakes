import { useEffect } from 'react';

import { useAuth } from '@/context/AuthContext';
import { getParticipantResultDeliveryState, getResolvedParticipantExam } from '@/utils/participantExamStatus';

const RESULT_DELIVERY_REFRESH_INTERVAL = 90 * 1000;

export const useParticipantResultDeliverySync = (user) => {
    const { checkAuth } = useAuth();

    useEffect(() => {
        const exam = getResolvedParticipantExam({ user });
        const deliveryState = getParticipantResultDeliveryState(exam);

        if (!deliveryState || deliveryState.status === 'sent') {
            return undefined;
        }

        const refreshStatus = () => {
            if (document.hidden) {
                return;
            }

            checkAuth().catch(() => { /* ignore transient refresh failures */ });
        };

        const intervalId = window.setInterval(refreshStatus, RESULT_DELIVERY_REFRESH_INTERVAL);
        const handleVisibilityChange = () => {
            if (!document.hidden) {
                refreshStatus();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            window.clearInterval(intervalId);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [checkAuth, user]);
};
