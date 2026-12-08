// SAMPLE DATA for the design preview only. AI-ranked recommendations arrive in
// Increment 4 (FR-6.3); until then the home page shows these clearly labelled samples.
// Same shape as a search result, so ProviderCard shows both.
// No phone numbers, ever (SEC-6). Category names match the server seed.
import ac from '../../assets/photos/ac.jpg';
import electrician from '../../assets/photos/electrician2.jpg';
import tailor from '../../assets/photos/tailor.jpg';
import plumber from '../../assets/photos/plumber.jpg';

export const PREVIEW_PROVIDERS = Object.freeze([
  { id: 'sample-1', name: 'Muhammad Asif', profilePhoto: ac, verified: true, ratingAvg: 4.8, ratingCount: 126, distanceKm: 1.2, availability: 'available', visitCharge: 1500, reasonKey: 'exactMatchClose', categories: [{ name: 'AC & Refrigeration Repair', nameUrdu: 'اے سی اور فریج مرمت' }] },
  { id: 'sample-2', name: 'Bilal Ahmed', profilePhoto: electrician, verified: true, ratingAvg: 4.6, ratingCount: 88, distanceKm: 2.5, availability: 'available', visitCharge: 800, reasonKey: 'highRatingOnTime', categories: [{ name: 'Electrician', nameUrdu: 'الیکٹریشن' }] },
  { id: 'sample-3', name: 'Sadia Parveen', profilePhoto: tailor, verified: true, ratingAvg: 4.9, ratingCount: 64, distanceKm: 0.8, availability: 'busy', visitCharge: 500, reasonKey: 'closest', categories: [{ name: 'Tailor', nameUrdu: 'درزی' }] },
  { id: 'sample-4', name: 'Usman Tariq', profilePhoto: plumber, verified: true, ratingAvg: 4.7, ratingCount: 54, distanceKm: 1.8, availability: 'available', visitCharge: 700, reasonKey: 'availableToday', categories: [{ name: 'Plumber', nameUrdu: 'پلمبر' }] },
]);
