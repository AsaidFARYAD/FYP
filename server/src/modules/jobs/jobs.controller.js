import * as jobsService from './jobs.service.js';
import * as offersService from './offers.service.js';
import * as directService from './directRequests.service.js';
import * as statusService from './jobStatus.service.js';

export async function create(req, res) {
  const job = await jobsService.createJob(req.user.id, req.valid, req.files?.photos ?? []);
  res.status(201).json({ job });
}

export async function listMine(req, res) {
  res.json(await jobsService.listMyJobs(req.user));
}

export async function matching(req, res) {
  res.json(await jobsService.matchingJobs(req.user.id));
}

export async function getOne(req, res) {
  res.json({ job: await jobsService.getJob(req.valid.id, req.user.id) });
}

export async function sendOffer(req, res) {
  const { id, ...offer } = req.valid;
  const result = await offersService.sendOrEditOffer(req.user.id, id, offer);
  res.status(result.created ? 201 : 200).json({ offer: result.offer });
}

export async function listOffers(req, res) {
  res.json(await offersService.listOffers(req.user.id, req.valid.id));
}

export async function acceptOffer(req, res) {
  res.json({ job: await offersService.acceptOffer(req.user.id, req.valid.id) });
}

export async function sendDirectRequest(req, res) {
  res.json({ job: await directService.sendDirectRequest(req.user.id, req.valid.id, req.valid.profileId) });
}

export async function answerDirectRequest(req, res) {
  const result = await directService.answerDirectRequest(req.user, req.valid.id, req.valid.action);
  res.json(result.declined ? result : { job: result });
}

export async function changeStatus(req, res) {
  const { id, ...change } = req.valid;
  res.json({ job: await statusService.changeStatus(req.user.id, id, change) });
}
