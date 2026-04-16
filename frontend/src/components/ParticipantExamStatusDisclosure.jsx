import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

import { StatusBadge } from '@/components/StatusBadge';
import {
    participantMicroLabelClass,
    participantMicroTextClass,
    participantMicroTextStrongClass,
} from '@/utils/participantTypography';
import { cn } from '@/utils/utils';

const CARD_TONE_MAP = {
    default: 'border-slate-200 bg-slate-50/90',
    in_progress: 'border-blue-100 bg-blue-50/80',
    submitted: 'border-green-100 bg-green-50/80',
    forced_submitted: 'border-amber-100 bg-amber-50/80',
    cheated: 'border-red-100 bg-red-50/80',
};

const DELIVERY_TONE_MAP = {
    neutral: 'border-slate-200 bg-slate-50 text-slate-700',
    success: 'border-green-100 bg-green-50 text-green-700',
    warning: 'border-amber-100 bg-amber-50 text-amber-700',
    danger: 'border-red-100 bg-red-50 text-red-700',
};

const ParticipantExamStatusDisclosure = ({ state, statusIcon: StatusIcon }) => {
    const [isOpen, setIsOpen] = useState(false);
    const panelId = useId();

    return (
        <div
            className={cn(
                'rounded-2xl border text-left transition-colors',
                CARD_TONE_MAP[state.status] || CARD_TONE_MAP.default
            )}
        >
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="w-full rounded-2xl p-4 sm:p-5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                        <p className={cn('text-slate-400', participantMicroLabelClass)}>Status Ujian</p>
                        <div className="flex items-center gap-2 min-w-0">
                            <StatusIcon className="w-4 h-4 text-slate-500 shrink-0" />
                            <h4 className="text-base sm:text-lg font-bold text-slate-900 truncate">{state.title}</h4>
                        </div>
                    </div>

                    <div className="shrink-0">
                        <StatusBadge type="exam" status={state.badgeStatus} />
                    </div>
                </div>

                <p className={cn('mt-3 text-slate-600 leading-relaxed', participantMicroTextClass)}>
                    {state.description}
                </p>

                <div
                    className={cn(
                        'mt-3 flex items-center justify-between gap-3 border-t border-white/70 pt-3 text-xs sm:text-sm font-semibold transition-colors',
                        isOpen ? 'text-blue-700' : 'text-slate-700'
                    )}
                >
                    <span>{isOpen ? 'Sembunyikan Rincian' : 'Lihat Rincian'}</span>
                    <ChevronDown
                        className={cn(
                            'w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200',
                            isOpen && 'rotate-180 text-blue-700'
                        )}
                    />
                </div>
            </button>

            {isOpen ? (
                <div id={panelId} className="px-4 pb-4 sm:px-5 sm:pb-5 space-y-3 border-t border-white/70">
                    <div className="rounded-xl border border-white/70 bg-white/80 p-3.5 space-y-1.5">
                        <p className={cn('text-slate-400', participantMicroLabelClass)}>{state.metaLabel}</p>
                        <p className={cn('text-slate-700', participantMicroTextStrongClass)}>{state.metaValue}</p>
                    </div>

                    {state.resultDelivery ? (
                        <div
                            className={cn(
                                'rounded-xl border p-3.5 space-y-1.5',
                                DELIVERY_TONE_MAP[state.resultDelivery.tone] || DELIVERY_TONE_MAP.neutral
                            )}
                        >
                            <p className={cn('opacity-70', participantMicroLabelClass)}>Status Pengiriman Hasil</p>
                            <p className={participantMicroTextStrongClass}>{state.resultDelivery.title}</p>
                            <p className={cn('leading-relaxed opacity-90', participantMicroTextClass)}>
                                {state.resultDelivery.description}
                            </p>
                            <p className={cn('mt-3 pt-3 border-t border-current/10 opacity-80', participantMicroTextClass)}>
                                <span className="font-semibold">{state.resultDelivery.metaLabel}:</span> {state.resultDelivery.metaValue}
                            </p>
                        </div>
                    ) : null}

                    <p className={cn('text-slate-500 leading-relaxed', participantMicroTextClass)}>
                        {state.resultDelivery?.helperText || state.helperText}
                    </p>
                </div>
            ) : null}
        </div>
    );
};

export default ParticipantExamStatusDisclosure;
