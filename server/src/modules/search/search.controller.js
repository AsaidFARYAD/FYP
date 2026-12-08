import * as searchService from './search.service.js';

export async function providers(req, res) {
  res.json(await searchService.searchProviders(req.valid));
}
