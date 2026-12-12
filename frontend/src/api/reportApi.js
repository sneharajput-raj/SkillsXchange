import axiosClient from './axiosClient';

/**
 * Report API — maps to ReportController (/api/v1/reports).
 *
 * POST /reports -> CreateReportRequest -> Report
 * Admin moderation endpoints are in adminApi.js (/api/v1/admin/*).
 */

export function createReport(payload) {
  // { reportedUserId, relatedSessionId?, category, description }
  return axiosClient.post('/reports', payload);
}

export default {
  createReport,
};