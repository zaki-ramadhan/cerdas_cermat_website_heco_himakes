const normalizeRouteStatus = (status) => {
    if (!status) return null;
    return status === 'disqualified' ? 'cheated' : status;
};

export const PARTICIPANT_EXAM_ROUTE = Object.freeze({
    prep: '/exam/prep',
    main: '/exam/main',
    legacyFinished: '/exam/finished',
    submitted: '/exam/submitted',
    forcedSubmitted: '/exam/forced-submitted',
    disqualified: '/exam/disqualified',
});

const COMPLETED_EXAM_ROUTE_BY_STATUS = Object.freeze({
    submitted: PARTICIPANT_EXAM_ROUTE.submitted,
    forced_submitted: PARTICIPANT_EXAM_ROUTE.forcedSubmitted,
    cheated: PARTICIPANT_EXAM_ROUTE.disqualified,
});

const RESULT_ROUTE_PREFIXES = Object.freeze([
    PARTICIPANT_EXAM_ROUTE.legacyFinished,
    PARTICIPANT_EXAM_ROUTE.submitted,
    PARTICIPANT_EXAM_ROUTE.forcedSubmitted,
    PARTICIPANT_EXAM_ROUTE.disqualified,
]);

export const getParticipantCompletedExamRoute = (status) => {
    const normalizedStatus = normalizeRouteStatus(status);
    return COMPLETED_EXAM_ROUTE_BY_STATUS[normalizedStatus] || PARTICIPANT_EXAM_ROUTE.submitted;
};

export const getParticipantExamRouteByStatus = (status) => {
    const normalizedStatus = normalizeRouteStatus(status);

    if (normalizedStatus === 'in_progress') {
        return PARTICIPANT_EXAM_ROUTE.main;
    }

    if (COMPLETED_EXAM_ROUTE_BY_STATUS[normalizedStatus]) {
        return COMPLETED_EXAM_ROUTE_BY_STATUS[normalizedStatus];
    }

    return PARTICIPANT_EXAM_ROUTE.prep;
};

export const isParticipantExamResultPath = (pathname = '') => (
    RESULT_ROUTE_PREFIXES.some((route) => pathname.startsWith(route))
);
