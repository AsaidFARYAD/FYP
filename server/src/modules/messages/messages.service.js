// Job messages (FR-8.3, Figure 4.5): after hiring, the customer and the hired
// provider exchange short messages about the job. Only those two people can read
// them. New messages can be sent while the job is Assigned, In Progress or Completed;
// after a cancellation the earlier messages can still be read.
import { JobRequest, Message } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { JOB_STATUS } from '../../constants/enums.js';
import { isJobOwner, isJobParty } from '../../policies/jobPolicy.js';

const OPEN_FOR_MESSAGES = [JOB_STATUS.ASSIGNED, JOB_STATUS.IN_PROGRESS, JOB_STATUS.COMPLETED];
const LIST_SIZE = 200;

async function loadHiredJob(jobId, userId) {
  const job = await JobRequest.findById(jobId).select('customerId assignedProviderId status').lean();
  if (!job || !job.assignedProviderId || !isJobParty(job, userId)) throw ApiError.notFound('Job not found.');
  return job;
}

const messageView = (m, userId) => ({
  id: String(m._id),
  text: m.text,
  mine: String(m.senderId) === String(userId),
  sentAt: m.sentAt,
  readAt: m.readAt ?? null,
});

// GET /api/jobs/:id/messages: oldest first; messages to the reader are marked read.
export async function listMessages(userId, jobId) {
  const job = await loadHiredJob(jobId, userId);
  const messages = await Message.find({ jobId }).sort({ sentAt: 1 }).limit(LIST_SIZE).lean();
  await Message.updateMany({ jobId, receiverId: userId, readAt: { $exists: false } }, { $set: { readAt: new Date() } });
  return { canSend: OPEN_FOR_MESSAGES.includes(job.status), messages: messages.map((m) => messageView(m, userId)) };
}

// POST /api/jobs/:id/messages
export async function sendMessage(userId, jobId, text) {
  const job = await loadHiredJob(jobId, userId);
  if (!OPEN_FOR_MESSAGES.includes(job.status)) throw ApiError.conflict('Messages can no longer be sent for this job.');
  const receiverId = isJobOwner(job, userId) ? job.assignedProviderId : job.customerId;
  const message = await Message.create({ jobId, senderId: userId, receiverId, text });
  return messageView(message, userId);
}

// The number of unread messages for the reader, shown on the job page.
export const unreadCount = (userId, jobId) => Message.countDocuments({ jobId, receiverId: userId, readAt: { $exists: false } });
