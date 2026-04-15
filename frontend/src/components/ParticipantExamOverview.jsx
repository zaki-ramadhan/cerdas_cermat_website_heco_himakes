import React, { useMemo } from 'react';
import { ArrowRight, FileClock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/StatusBadge';
import { useParticipantResultDeliverySync } from '@/hooks/useParticipantResultDeliverySync';
import { cn } from '@/utils/utils';
import { getParticipantDashboardState } from '@/utils/participantExamStatus';
import {
    participantCompactActionClass,
    participantMicroLabelClass,
    participantMicroTextClass,
    participantMicroTextStrongClass,
} from '@/utils/participantTypography';

const CARD_TONE_MAP = {
    default: 'border-slate-200 bg-slate-50/90',
    in_progress: 'border-blue-100 bg-blue-50/80',
    submitted: 'border-green-100 bg-green-50/80',
    forced_submitted: 'border-amber-100 bg-amber-50/80',
    cheated: 'border-red-100 bg-red-50/80',
};

const CTA_TONE_MAP = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/10',
    secondary: 'bg-slate-700 hover:bg-slate-800 text-white',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/10',
};

const DELIVERY_TONE_MAP = {
    neutral: 'border-slate-200 bg-slate-50 text-slate-700',
    success: 'border-green-100 bg-green-50 text-green-700',
    warning: 'border-amber-100 bg-amber-50 text-amber-700',
    danger: 'border-red-100 bg-red-50 text-red-700',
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
            <div className={cn(
                'rounded-2xl border p-4 sm:p-5 text-left space-y-4',
                CARD_TONE_MAP[state.status] || CARD_TONE_MAP.default
            )}>
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <p className={cn('text-slate-400', participantMicroLabelClass)}>Status Ujian</p>
                        <div className="flex items-center gap-2">
                            <StatusIcon className="w-4 h-4 text-slate-500 shrink-0" />
                            <h4 className="text-base sm:text-lg font-bold text-slate-900">{state.title}</h4>
                        </div>
                    </div>
                    <StatusBadge type="exam" status={state.badgeStatus} />
                </div>

                <p className={cn('text-slate-600 leading-relaxed', participantMicroTextClass)}>
                    {state.description}
                </p>

                <div className="rounded-xl border border-white/70 bg-white/80 p-3.5 space-y-1.5">
                    <p className={cn('text-slate-400', participantMicroLabelClass)}>{state.metaLabel}</p>
                    <p className={cn('text-slate-700', participantMicroTextStrongClass)}>{state.metaValue}</p>
                </div>

                {state.resultDelivery ? (
                    <div className={cn(
                        'rounded-xl border p-3.5 space-y-1.5',
                        DELIVERY_TONE_MAP[state.resultDelivery.tone] || DELIVERY_TONE_MAP.neutral
                    )}>
                        <p className={cn('opacity-70', participantMicroLabelClass)}>Status Pengiriman Hasil</p>
                        <p className={participantMicroTextStrongClass}>{state.resultDelivery.title}</p>
                        <p className={cn('leading-relaxed opacity-90', participantMicroTextClass)}>
                            {state.resultDelivery.description}
                        </p>
                        <p className={cn('opacity-80', participantMicroTextClass)}>
                            <span className="font-semibold">{state.resultDelivery.metaLabel}:</span> {state.resultDelivery.metaValue}
                        </p>
                    </div>
                ) : null}

                <p className={cn('text-slate-500 leading-relaxed', participantMicroTextClass)}>
                    {state.resultDelivery?.helperText || state.helperText}
                </p>
            </div>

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
