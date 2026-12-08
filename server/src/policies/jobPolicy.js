// OWNERSHIP checks for jobs ("Is this your job?"). The role guard (authorize.js)
// only says what kind of member you are; these functions say what you may do with
// one particular job.
const same = (a, b) => a != null && b != null && String(a) === String(b);

export const isJobOwner = (job, userId) => same(job.customerId, userId);
export const isAssignedProvider = (job, userId) => same(job.assignedProviderId, userId);
export const isDirectProvider = (job, userId) => same(job.directProviderId, userId);

// The two parties of a hired job (FR-3.5: both see the history).
export const isJobParty = (job, userId) => isJobOwner(job, userId) || isAssignedProvider(job, userId);
