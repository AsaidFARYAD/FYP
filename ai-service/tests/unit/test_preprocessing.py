from app.preprocessing.text import clean, normalise, transform


def test_clean_lowercases_and_keeps_letters_and_digits():
    assert clean("AC  is NOT cooling!!! (1.5 ton)") == "ac is not cooling 1 5 ton"


def test_roman_urdu_spellings_become_one_form():
    assert normalise("bijlee bijly bijli") == "bijli bijli bijli"
    assert normalise("gaari gadi") == "gari gari"


def test_stop_words_are_removed_in_both_languages():
    assert transform("I need a plumber for the kitchen") == "plumber kitchen"
    assert transform("mujhe bijlee ka kaam karwana hai") == "mujhe bijli kaam karwana"
