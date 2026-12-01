// Mirrors Server/utils/constants.js. Keep both in sync.
export const ROLES = Object.freeze(['student', 'recruiter']);

export const JOB_TYPES = Object.freeze(['Full Time', 'Part Time', 'Contract', 'Internship']);

export const APPLICATION_STATUSES = Object.freeze(['pending', 'accepted', 'rejected']);

export const APPLICATION_STATUS_LABELS = Object.freeze({
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
});

export const statusLabel = (status) => APPLICATION_STATUS_LABELS[status] || status;
