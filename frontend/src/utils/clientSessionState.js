export const clearClientSessionState = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('exam_attempt');
    localStorage.removeItem('exam_result_details');
    localStorage.removeItem('exam_session_token');
    localStorage.removeItem('last_question_idx');
    sessionStorage.clear();
};
