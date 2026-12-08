# USS Philae picture/sound timeline. DUR is the measured voice.wav
# duration; every beat is anchored to words.json / sentences.json.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 65.735 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 5.801, 2: 11.44, 3: 16.003, 4: 17.875, 5: 20.931, 6: 25.413, 7: 28.146, 8: 31.229, 9: 35.522, 10: 41.054, 11: 45.186, 12: 48.996, 13: 53.666, 14: 55.323, 15: 58.648, 16: 61.112}

# ---- anchors from the narration (words.json / sentences.json) ----
# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1] # setting off New Hampshire
SETTING_END = SENT[3] # valve sentence
HOOP = SENT[2] 
SLIP = SENT[2] # eighteen routine dives
BURST = 25.413 # Luckily, a rescue chamber existed
BURST_SENT = 28.146 # Unluckily
BLAST = SENT[9] # Falcon lowers the chamber
WALL = 52.305 # cable jammed
GALLONS = SENT[4] # valve fails, sea rushes in
WAVE = SENT[8] # divers guide it onto her hatch
TEA = 4.203 # marker buoy
WAKE = SENT[14] # only rescue of its kind
SNAP = 20.589 # jam moment, soft thud then quiet
DIED2 = SENT[15] 
LUCKILY = SENT[6] 
UNLUCKY = SENT[7] 
VAT = SENT[10] # cup-on-bottle analogy
HOOPS = SENT[10] 
STRAIN = 42.068 # cup docks
BALLOON = 52.305 # rode to daylight
POP = 52.305 # hauled free
AFTER = SENT[14] # only rescue / chamber honoured
CENTURY = SENT[15] 
THEATRE = SENT[15] # Sailfish sails
STILL = SENT[15] 
END = DUR

# music dropout: silent through harpoon/thruster failure and rebound,
# returning at Luckily (survived).
QUAKE = 20.589 # "failed to close"
DROPOUT_START = QUAKE
RETURN = SENT[6] # behind watertight doors, waiting
CRASH = SNAP
BOWL_ANALOGY = SENT[10] 
LAKE = SENT[15] 

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
