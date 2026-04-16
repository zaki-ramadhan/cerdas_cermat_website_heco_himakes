import React, { useMemo } from 'react';
import { ArrowRight, FileClock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';

import ParticipantExamStatusDisclosure from '@/components/ParticipantExamStatusDisclosure';
import { useParticipantResultDeliverySync } from '@/hooks/useParticipantResultDeliverySync';
import { cn } from '@/utils/utils';
import { getParticipantDashboardState } from '@/utils/participantExamStatus';
import {
    participantCompactActionClass,
} from '@/utils/participantTypography';

const CTA_TONE_MAP = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/10',
    secondary: 'bg-slate-700 hover:bg-slate-800 text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/10',
};

const ICON_MAP = {
    default: FileClock,
    in_progress: FileClock,
    submitted: FileClock,
    forced_submitted: FileClock,
    cheated: ShieldAlert,
};

const ParticipantExamOverview = ({ user }) => {
    useParticipantResultDeliverySync(user);
    const state = useMemo(() => getParticipantDashboardState(user), [user]);
    const StatusIcon = ICON_MAP[state.status] || FileClock;

    return (
        <div className="space-y-3 pt-2">
            <ParticipantExamStatusDisclosure state={state} statusIcon={StatusIcon} />

            <Link
                to={state.ctaPath}
                className={cn(
                    'flex items-center justify-center gap-2 w-full py-3 rounded-lg transition-all cursor-pointer active:scale-[0.98]',
                    participantCompactActionClass,
                    CTA_TONE_MAP[state.ctaVariant] || CTA_TONE_MAP.primary
                )}
            >
                {state.ctaLabel}
                <ArrowRight className="w-4 h-4" />
            </Link>
        </div>
    );
};

export default ParticipantExamOverview;
