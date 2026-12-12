import axiosClient from './axiosClient';

/**
 * Profile API — maps to ProfileController (/api/v1/profiles).
 *
 * GET    /profiles/me                       -> StudentProfileDto
 * PUT    /profiles/me                       -> UpdateProfileRequest -> StudentProfileDto
 * GET    /profiles/{userId}                 -> StudentProfileDto
 * GET    /profiles?query=&categoryId=       -> Page<StudentSummaryDto>
 * POST   /profiles/me/skills/teach          -> AddTeachSkillRequest
 * PUT    /profiles/me/skills/teach/{skillId}-> AddTeachSkillRequest
 * DELETE /profiles/me/skills/teach/{skillId}
 * POST   /profiles/me/skills/learn          -> AddLearnSkillRequest
 * PUT    /profiles/me/skills/learn/{skillId}-> AddLearnSkillRequest
 * DELETE /profiles/me/skills/learn/{skillId}
 * PUT    /profiles/me/availability          -> SetAvailabilityRequest
 */

export function getMyProfile() {
  return axiosClient.get('/profiles/me');
}

export function updateMyProfile(payload) {
  return axiosClient.put('/profiles/me', payload);
}

export function getStudentProfile(userId) {
  return axiosClient.get(`/profiles/${userId}`);
}

export function searchStudents(params = {}) {
  return axiosClient.get('/profiles', { params });
}

export function addTeachSkill(payload) {
  return axiosClient.post('/profiles/me/skills/teach', payload);
}

export function updateTeachSkill(skillId, payload) {
  return axiosClient.put(`/profiles/me/skills/teach/${skillId}`, payload);
}

export function deleteTeachSkill(skillId) {
  return axiosClient.delete(`/profiles/me/skills/teach/${skillId}`);
}

export function addLearnSkill(payload) {
  return axiosClient.post('/profiles/me/skills/learn', payload);
}

export function updateLearnSkill(skillId, payload) {
  return axiosClient.put(`/profiles/me/skills/learn/${skillId}`, payload);
}

export function deleteLearnSkill(skillId) {
  return axiosClient.delete(`/profiles/me/skills/learn/${skillId}`);
}

export function setAvailability(slots) {
  return axiosClient.put('/profiles/me/availability', { slots });
}

export default {
  getMyProfile,
  updateMyProfile,
  getStudentProfile,
  searchStudents,
  addTeachSkill,
  updateTeachSkill,
  deleteTeachSkill,
  addLearnSkill,
  updateLearnSkill,
  deleteLearnSkill,
  setAvailability,
};
