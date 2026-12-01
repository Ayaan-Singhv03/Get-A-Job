// Single source of truth for enum-like values. Keep Client/src/lib/constants.js in sync.
export const ROLES = Object.freeze(['student', 'recruiter']);

export const JOB_TYPES = Object.freeze(['Full Time', 'Part Time', 'Contract', 'Internship']);

export const APPLICATION_STATUSES = Object.freeze(['pending', 'accepted', 'rejected']);
export const DEFAULT_APPLICATION_STATUS = 'pending';
