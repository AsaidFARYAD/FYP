// Icon for each SDD service category (Section 3.9). Unknown or admin-added
// categories fall back to a generic icon, so new categories need no code change (SCA-3).
import {
  Zap, Droplets, Snowflake, Hammer, Paintbrush, BrickWall, GraduationCap, Scissors,
  Smartphone, Car, SprayCan, Bus, Sparkles, Flame, UtensilsCrossed, Wrench, Store,
} from 'lucide-react';

const ICONS = {
  'Electrician': Zap,
  'Plumber': Droplets,
  'AC & Refrigeration Repair': Snowflake,
  'Carpenter': Hammer,
  'Painter': Paintbrush,
  'Mason': BrickWall,
  'Home Tutor': GraduationCap,
  'Tailor': Scissors,
  'Mobile & Computer Repair': Smartphone,
  'Motor Mechanic': Car,
  'Cleaner': SprayCan,
  'Driver': Bus,
  'Beautician': Sparkles,
  'Welder': Flame,
  'Catering': UtensilsCrossed,
};

export function categoryIcon(category) {
  if (category?.type === 'shop') return Store;
  return ICONS[category?.name] ?? Wrench;
}

// USE-4: Urdu UI shows nameUrdu when present; English and Hindi show the English
// name (decision D-15).
export function categoryName(category, language) {
  if (language === 'ur' && category?.nameUrdu) return category.nameUrdu;
  return category?.name ?? '';
}
