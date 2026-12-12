import axiosClient from './axiosClient';

/**
 * Session API — maps to SessionController (/api/v1/sessions).
 *
 * POST   /sessions                         -> ScheduleSessionRequest -> SessionSummaryDto
 * GET    /sessions                         -> Page<SessionSummaryDto>
 * POST   /sessions/{sessionId}/complete    -> CompleteSessionRequest (optional) -> SessionSummaryDto
 * POST   /sessions/{sessionId}/cancel      -> SessionSummaryDto
 */

export function scheduleSession(payload) {
  return axiosClient.post('/sessions', payload);
}

export function getMySessions(params = {}) {
  return axiosClient.get('/sessions', { params });
}

export function completeSession(sessionId, verificationCode = null) {
  return axiosClient.post(
    `/sessions/${sessionId}/complete`,
    verificationCode ? { verificationCode } : {}
  );
}

export function cancelSession(sessionId, reason = null) {
  return axiosClient.post(`/sessions/${sessionId}/cancel`, reason ? { reason } : {});
}

export default {
  scheduleSession,
  getMySessions,
  completeSession,
  cancelSession,
};