"""TextPreprocessor of Figure 4.10 (process 4.1 of Figure 4.19, SDD 3.9, D-53).

Job texts are written in English and Roman Urdu. Roman Urdu has no fixed spelling,
so the same word comes in many forms ("bijli", "bijlee", "bijly"). Before the text
reaches the classifier it is:
  1. lower-cased and cut to letters and digits (clean),
  2. given one spelling per Roman Urdu word (normalise),
  3. stripped of common words that say nothing about the service (stop words).
"""

import re

# Different spellings of the same Roman Urdu word -> one form.
# Small on purpose: it grows when the collected dataset shows new spellings.
ROMAN_URDU_MAP = {
    "bijlee": "bijli", "bijly": "bijli", "bijle": "bijli",
    "pani": "paani", "panee": "paani",
    "nahin": "nahi", "nhi": "nahi",
    "kharaab": "kharab", "khrab": "kharab",
    "krwana": "karwana", "karvana": "karwana", "karwani": "karwana", "karwane": "karwana",
    "thik": "theek", "teek": "theek",
    "gaari": "gari", "gadi": "gari", "gaadi": "gari",
    "geezer": "geyser", "gizer": "geyser",
    "qameez": "kameez", "qamees": "kameez",
    "darzee": "darzi",
    "mistry": "mistri",
    "lakri": "lakdi", "lakree": "lakdi",
    "safaai": "safai", "safayi": "safai",
    "khaana": "khana",
    "chahye": "chahiye", "chaheye": "chahiye", "chaiye": "chahiye",
    "hy": "hai", "hain": "hai",
}

# Words that appear in jobs of every service and so do not help to tell them apart.
STOP_WORDS = frozenset(
    # English
    "a an and are as at be but by for from has have i in is it its me my need needs of on "
    "or our please some that the this to was we will with you your"
    .split()
    # Roman Urdu
    + "aur bhi chahiye hai ho hota hoti hum jaldi ka karna karni ke ki ko liye mein mera meri "
    "mere ne par pe se tha thi wala wali wale ye yeh".split()
)

_NOT_A_WORD = re.compile(r"[^a-z0-9]+")


def clean(text: str) -> str:
    """Lower-case and keep only letters and digits, one space between words."""
    return _NOT_A_WORD.sub(" ", text.lower()).strip()


def normalise(text: str) -> str:
    """Give each Roman Urdu word one spelling."""
    return " ".join(ROMAN_URDU_MAP.get(word, word) for word in text.split())


def transform(text: str) -> str:
    """The full preprocessing used before TF-IDF: clean, normalise, drop stop words."""
    words = normalise(clean(text)).split()
    return " ".join(word for word in words if word not in STOP_WORDS)
