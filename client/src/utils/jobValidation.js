// Form checks for posting a job and sending an offer: the same rules as the server
// (server/src/validators/job.validators.js), checked first so the member gets quick
// messages. The server checks again, because the browser can be bypassed.
// Each function returns { field: translationKey } for the fields that are wrong.
export const MAX_RUPEES = 10000000;

// FR-3.1
export function validateJob(form) {
  const errors = {};
  if (!form.categoryId) errors.categoryId = 'postJob.errors.service';
  const description = form.description.trim();
  if (description.length < 10 || description.length > 1000) errors.description = 'postJob.errors.description';
  if (!form.location) errors.location = 'postJob.errors.location';
  if (form.preferredAt && !(new Date(form.preferredAt) > new Date())) errors.preferredAt = 'postJob.errors.preferredAt';
  const money = (text) => (text === '' ? null : Number(text));
  const min = money(form.budgetMin);
  const max = money(form.budgetMax);
  const badMoney = (n) => n != null && (!Number.isInteger(n) || n < 0 || n > MAX_RUPEES);
  if (badMoney(min)) errors.budgetMin = 'postJob.errors.budget';
  if (badMoney(max)) errors.budgetMax = 'postJob.errors.budget';
  else if (min != null && max != null && max < min) errors.budgetMax = 'postJob.errors.budgetOrder';
  return errors;
}

// FR-3.2: price, time and an optional message.
export function validateOffer(form) {
  const errors = {};
  const price = Number(form.price);
  if (form.price === '' || !Number.isInteger(price) || price < 0 || price > MAX_RUPEES) errors.price = 'offerForm.errors.price';
  if (!form.estimatedTime.trim() || form.estimatedTime.trim().length > 50) errors.estimatedTime = 'offerForm.errors.time';
  if (form.message.length > 300) errors.message = 'offerForm.errors.message';
  return errors;
}
