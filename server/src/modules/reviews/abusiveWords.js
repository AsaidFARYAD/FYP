// FR-7.4, D-65: review text and replies are checked against a list of abusive words.
// The SDD gives no list; this short English and Roman Urdu list can be extended by the
// team. Whole words are matched, ignoring case, so "Scunthorpe"-style false matches
// inside longer words do not happen.
export const ABUSIVE_WORDS = Object.freeze([
  // English
  'fuck', 'fucking', 'fucker', 'shit', 'bitch', 'bastard', 'asshole', 'dickhead', 'motherfucker', 'slut', 'whore',
  // Roman Urdu
  'kamina', 'kameena', 'kamine', 'kameeni', 'harami', 'haramzada', 'haramzadi', 'haramkhor',
  'kutta', 'kutte', 'kutti', 'khabees', 'lanati', 'beghairat', 'chutiya', 'chootiya', 'bhosdike', 'madarchod', 'behenchod',
]);

const PATTERN = new RegExp(`\\b(${ABUSIVE_WORDS.join('|')})\\b`, 'i');

export const containsAbusiveWord = (text) => Boolean(text) && PATTERN.test(text);
