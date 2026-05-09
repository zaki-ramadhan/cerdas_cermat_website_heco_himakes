export const EMAIL_PROGRESS_LOCAL_EVENT = "admin-email-progress-local";
export const EMAIL_PROGRESS_CLEAR_EVENT = "admin-email-progress-clear";

export const emitLocalEmailProgress = (detail) => {
    window.dispatchEvent(new CustomEvent(EMAIL_PROGRESS_LOCAL_EVENT, { detail }));
};

export const clearLocalEmailProgress = (detail = {}) => {
    window.dispatchEvent(new CustomEvent(EMAIL_PROGRESS_CLEAR_EVENT, { detail }));
};
