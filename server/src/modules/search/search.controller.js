import * as searchService from './search.service.js';
import { searchShops } from './shopSearch.service.js';

export async function providers(req, res) {
  res.json(await searchService.searchProviders(req.valid));
}

export async function shops(req, res) {
  res.json(await searchShops(req.valid));
}
