// =============================================================================
// PREVIEW DATA: sample content only. NOT real users, providers or shops.
// =============================================================================
// Used by screens whose backend increment is not built yet (search, profiles,
// shops, jobs, offers...). Every screen that reads from here shows a
// <PreviewBadge />. When an increment's API is ready, the screen switches to the
// api/ module and the matching export here is deleted.
// Area names are the localities used in the SDD (Vehari). Phone numbers are
// intentionally absent: they are shown only after hiring (SEC-6).

export const previewProviders = [
  {
    id: 'preview-p1', name: 'Muhammad Asif',
    category: { name: 'AC & Refrigeration Repair', nameUrdu: 'اے سی اور فریج مرمت' },
    verified: true, rating: 4.8, reviewCount: 126, distanceKm: 1.2, availability: 'available', visitCharge: 1500,
    reasonKey: 'preview.reasons.exactMatch',
  },
  {
    id: 'preview-p2', name: 'Bilal Ahmed',
    category: { name: 'Electrician', nameUrdu: 'الیکٹریشن' },
    verified: true, rating: 4.6, reviewCount: 88, distanceKm: 2.5, availability: 'available', visitCharge: 800,
    reasonKey: 'preview.reasons.reliable',
  },
  {
    id: 'preview-p3', name: 'Sadia Parveen',
    category: { name: 'Tailor', nameUrdu: 'درزی' },
    verified: true, rating: 4.9, reviewCount: 64, distanceKm: 0.8, availability: 'busy', visitCharge: 500,
    reasonKey: 'preview.reasons.closest',
  },
];

export const previewShops = [
  {
    id: 'preview-s1', name: 'Madina Electric Store', categoryKey: 'preview.shopCategories.electrical',
    area: 'Karkhana Bazar', rating: 4.5, reviewCount: 37, isOpen: true, promotionKey: 'preview.promotions.led',
  },
  {
    id: 'preview-s2', name: 'Cool Point AC Parts', categoryKey: 'preview.shopCategories.acParts',
    area: 'Block C', rating: 4.4, reviewCount: 21, isOpen: true,
  },
  {
    id: 'preview-s3', name: 'City Mobile Centre', categoryKey: 'preview.shopCategories.mobile',
    area: 'Club Road', rating: 4.2, reviewCount: 52, isOpen: false,
  },
  {
    id: 'preview-s4', name: 'Al-Rehman Hardware', categoryKey: 'preview.shopCategories.hardware',
    area: 'Model Town', rating: 4.6, reviewCount: 18, isOpen: true, promotionKey: 'preview.promotions.paint',
  },
];
