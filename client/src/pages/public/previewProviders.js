// SAMPLE DATA for the design preview only. Provider search and ranking arrive in
// Increment 2 (FR-4); until then the home page shows these clearly labelled samples.
// No phone numbers, ever (SEC-6). Category names match the server seed.
import ac from '../../assets/photos/ac.jpg';
import electrician from '../../assets/photos/electrician2.jpg';
import tailor from '../../assets/photos/tailor.jpg';
import plumber from '../../assets/photos/plumber.jpg';

export const PREVIEW_PROVIDERS = Object.freeze([
  { id: 'sample-1', name: 'Muhammad Asif', photo: ac, verified: true, rating: 4.8, reviewCount: 126, distanceKm: 1.2, available: true, visitCharge: 1500, reasonKey: 'exactMatchClose', category: { name: 'AC & Refrigeration Repair', nameUrdu: 'اے سی اور فریج مرمت' } },
  { id: 'sample-2', name: 'Bilal Ahmed', photo: electrician, verified: true, rating: 4.6, reviewCount: 88, distanceKm: 2.5, available: true, visitCharge: 800, reasonKey: 'highRatingOnTime', category: { name: 'Electrician', nameUrdu: 'الیکٹریشن' } },
  { id: 'sample-3', name: 'Sadia Parveen', photo: tailor, verified: true, rating: 4.9, reviewCount: 64, distanceKm: 0.8, available: false, visitCharge: 500, reasonKey: 'closest', category: { name: 'Tailor', nameUrdu: 'درزی' } },
  { id: 'sample-4', name: 'Usman Tariq', photo: plumber, verified: true, rating: 4.7, reviewCount: 54, distanceKm: 1.8, available: true, visitCharge: 700, reasonKey: 'availableToday', category: { name: 'Plumber', nameUrdu: 'پلمبر' } },
]);
