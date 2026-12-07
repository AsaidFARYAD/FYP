// The one Axios instance for the Express API. Vite proxies /api to port 5000 in development.
// The React app never calls the AI service directly (SDD 4.3).
import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 10000 });
