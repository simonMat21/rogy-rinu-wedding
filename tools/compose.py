"""
Original waltz for Rogy & Rinu — rendered from scratch (no samples).
Music box melody + harp arpeggios + soft string pad + bass, in D major, 3/4.

    python tools/compose.py            -> writes assets/audio/rogy-rinu-waltz.wav
    ffmpeg -i ...wav -b:a 128k ...mp3  (done by build step)
"""
import math, os, sys, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(1601)  # 16 Jan

BPM = 80
BEAT = 60.0 / BPM

# ---------------------------------------------------------------- harmony
def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)

CH = {  # root (midi, octave 3 region), chord tones as semitones above root, bass note
    "D":   (50, [0, 4, 7], 38),
    "A/C#": (45, [0, 4, 7], 37),
    "A":   (45, [0, 4, 7], 33),
    "A7":  (45, [0, 4, 7, 10], 33),
    "Bm":  (47, [0, 3, 7], 35),
    "G":   (43, [0, 4, 7], 31),
    "Em":  (52, [0, 3, 7], 40),
    "Em7": (52, [0, 3, 7, 10], 40),
    "D/A": (50, [0, 4, 7], 33),
    "G/D": (43, [0, 4, 7], 38),
}

INTRO = ["D", "G", "Bm", "A"]
A_SEC = ["D", "A/C#", "Bm", "G", "D", "Em", "A", "A7",
         "D", "A/C#", "Bm", "G", "D/A", "Em7", "A", "D"]
B_SEC = ["Bm", "G", "D", "A", "Bm", "G", "Em", "A"]
OUTRO = ["D", "G/D", "D", "D"]
BARS = INTRO + A_SEC + B_SEC + A_SEC + OUTRO

# melody: per bar list of (beat, dur, midi)
MEL_A = [
    [(0, 2, 78), (2, .5, 76), (2.5, .5, 74)],
    [(0, 1.5, 76), (1.5, .5, 73), (2, 1, 69)],
    [(0, 1, 71), (1, 1, 74), (2, 1, 78)],
    [(0, 2, 79), (2, .5, 78), (2.5, .5, 76)],
    [(0, 1.5, 78), (1.5, .5, 81), (2, 1, 78)],
    [(0, 2, 76), (2, 1, 71)],
    [(0, 1, 73), (1, 1, 76), (2, 1, 81)],
    [(0, 1.5, 79), (1.5, .5, 76), (2, 1, 73)],
    [(0, 2, 78), (2, .5, 76), (2.5, .5, 74)],
    [(0, 1.5, 76), (1.5, .5, 73), (2, 1, 69)],
    [(0, 1, 71), (1, 1, 74), (2, 1, 78)],
    [(0, 2, 83), (2, .5, 81), (2.5, .5, 79)],
    [(0, 1.5, 78), (1.5, .5, 76), (2, 1, 74)],
    [(0, 1, 79), (1, 1, 78), (2, 1, 76)],
    [(0, 1.5, 76), (1.5, .5, 74), (2, 1, 73)],
    [(0, 3, 74)],
]
MEL_B = [
    [(0, 1.5, 78), (1.5, .5, 76), (2, 1, 74)],
    [(0, 2, 71), (2, 1, 74)],
    [(0, 1, 78), (1, 1, 76), (2, 1, 74)],
    [(0, 2, 73), (2, 1, 69)],
    [(0, 1.5, 74), (1.5, .5, 78), (2, 1, 83)],
    [(0, 1.5, 81), (1.5, .5, 79), (2, 1, 78)],
    [(0, 1.5, 79), (1.5, .5, 78), (2, 1, 76)],
    [(0, 1, 73), (1, 1, 76), (2, 1, 79)],
]
MEL_OUT = [
    [(0, 1.5, 81), (1.5, .5, 78), (2, 1, 74)],
    [(0, 1.5, 79), (1.5, .5, 76), (2, 1, 71)],
    [(0, 3, 74)],
    [(0, 3, 86)],
]
INTRO_TWINKLE = [
    [(1, .5, 86), (2, .5, 81)],
    [(1, .5, 83), (2, .5, 79)],
    [(1, .5, 83), (2, .5, 78)],
    [(0.5, .5, 81), (1.5, .5, 85), (2.5, .5, 88)],
]
MELODY = INTRO_TWINKLE + MEL_A + MEL_B + MEL_A + MEL_OUT

# ---------------------------------------------------------------- tempo map (ritardando at the end)
def bar_start_beats():
    starts, t = [], 0.0
    for i in range(len(BARS)):
        starts.append(t)
        t += 3
    return starts

N_BARS = len(BARS)
RIT_FROM = (N_BARS - 4) * 3  # last 4 bars slow down

def beat_to_sec(b):
    if b <= RIT_FROM:
        return b * BEAT
    # beat duration grows linearly up to 1.7x
    x = b - RIT_FROM
    span = 12.0
    k = 0.7 / span
    return RIT_FROM * BEAT + BEAT * (x + k * x * x / 2)

TOTAL = beat_to_sec(N_BARS * 3) + 6.0
L = int(TOTAL * SR)
mixL = np.zeros(L)
mixR = np.zeros(L)

def add(sig, t0, pan=0.0, gain=1.0):
    i0 = max(0, int(t0 * SR))
    if i0 >= L:
        return
    n = min(len(sig), L - i0)
    gl = math.cos((pan + 1) * math.pi / 4) * gain
    gr = math.sin((pan + 1) * math.pi / 4) * gain
    mixL[i0:i0 + n] += sig[:n] * gl
    mixR[i0:i0 + n] += sig[:n] * gr

# ---------------------------------------------------------------- instruments
def env_ar(n, att):
    e = np.ones(n)
    a = max(1, int(att * SR))
    e[:a] = np.linspace(0, 1, a) ** 1.5
    return e

def music_box(f, vel=1.0, length=3.6):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    # tine partials (slightly inharmonic) with faster decay up high
    for ratio, amp, dec in [(1, 1.0, 1.25), (2.0, .28, .7), (3.01, .10, .35),
                            (4.16, .07, .22), (5.43, .04, .14), (7.1, .02, .08)]:
        fr = f * ratio
        if fr > 16000:
            continue
        s += amp * np.sin(2 * np.pi * fr * t + rng.uniform(0, 6.28)) * np.exp(-t / (dec * (523 / max(f, 200)) ** 0.35))
    click = rng.normal(0, 1, n) * np.exp(-t / 0.002) * 0.05
    return (s + click) * env_ar(n, 0.0015) * vel

def harp(f, vel=1.0, length=3.2):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    base_dec = 2.4 * (220 / f) ** 0.35
    for k in range(1, 10):
        fr = f * k * (1 + 0.0004 * k * k)
        if fr > 14000:
            break
        amp = (1 / k ** 1.25) * abs(math.sin(math.pi * k * 0.18)) * 1.6
        s += amp * np.sin(2 * np.pi * fr * t) * np.exp(-t * (1 + 0.85 * (k - 1)) / base_dec)
    return s * env_ar(n, 0.004) * vel

def pad(freqs, dur, vel=1.0):
    rel = 1.8
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-7, 0, 6):
            fd = f * 2 ** (det / 1200)
            ph = rng.uniform(0, 6.28)
            for k in range(1, 7):
                s += (1 / k ** 2.1) * np.sin(2 * np.pi * fd * k * t + ph * k)
    att = min(1.4, dur * 0.5)
    e = np.clip(t / att, 0, 1) ** 2
    e *= np.where(t > dur, np.exp(-(t - dur) / (rel / 3)), 1.0)
    e *= 1 + 0.06 * np.sin(2 * np.pi * 4.8 * t)  # gentle bow tremolo
    return s * e * vel / (len(freqs) * 3)

def bass(f, vel=1.0, length=2.6):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
    return s * np.exp(-t / 1.1) * env_ar(n, 0.01) * vel

# ---------------------------------------------------------------- sections → dynamics
def section(bar):
    if bar < 4: return "intro"
    if bar < 20: return "A1"
    if bar < 28: return "B"
    if bar < 44: return "A2"
    return "outro"

starts = bar_start_beats()

for bi, name in enumerate(BARS):
    root, tones, bnote = CH[name]
    sec = section(bi)
    b0 = starts[bi]

    # --- harp arpeggio, 6 eighths: bass-root, 5th, octave, 3rd(+12), octave, 5th
    third = tones[1]; fifth = tones[2]
    seventh = tones[3] if len(tones) > 3 else 12
    pattern = [0, fifth, 12, third + 12, seventh if seventh != 12 else 12, fifth + 12 if sec in ("A2", "B") else fifth]
    if sec == "outro" and bi == N_BARS - 1:
        pattern = []
    if sec == "outro" and bi == N_BARS - 2:
        pattern = [0, fifth, 12, third + 12, fifth + 12, 24]  # rolled final chord
    hv = {"intro": .55, "A1": .5, "B": .55, "A2": .6, "outro": .5}[sec]
    for j, iv in enumerate(pattern):
        b = b0 + j * 0.5
        if sec == "outro" and bi == N_BARS - 2:
            b = b0 + j * 0.12
        jitter = rng.normal(0, 0.006)
        v = hv * (1.0 if j == 0 else 0.72) * rng.uniform(0.85, 1.05)
        note = root + iv
        add(harp(mtof(note), v, 4.0 if bi >= N_BARS - 2 else 3.0), beat_to_sec(b) + jitter,
            pan=-0.25 + 0.1 * (j % 3), gain=0.55)

    # --- bass on downbeat (not in intro)
    if sec in ("A1", "B", "A2") or (sec == "outro" and bi < N_BARS - 1):
        bv = {"A1": .45, "B": .6, "A2": .65, "outro": .5}[sec]
        add(bass(mtof(bnote), bv), beat_to_sec(b0), pan=0.0, gain=0.55)

    # --- string pad
    if sec in ("A1", "B", "A2", "outro"):
        pv = {"A1": .18, "B": .38, "A2": .42, "outro": .3}[sec]
        if sec == "A1" and bi < 12:
            pv = .1
        voic = [root + 12 + t for t in tones[:3]]
        dur = beat_to_sec(b0 + 3) - beat_to_sec(b0) + 0.15
        if bi == N_BARS - 2:
            dur += 4
        add(pad([mtof(m) for m in voic], dur, pv), beat_to_sec(b0) - 0.05, pan=0.2, gain=0.9)

    # --- music box melody
    mv = {"intro": .55, "A1": .75, "B": .8, "A2": .85, "outro": .7}[sec]
    for (bb, dd, m) in MELODY[bi]:
        t0 = beat_to_sec(b0 + bb) + rng.normal(0, 0.004)
        v = mv * rng.uniform(0.9, 1.05) * (1.08 if bb == 0 else 1.0)
        add(music_box(mtof(m), v, 4.5 if dd >= 2 else 3.6), t0, pan=0.15, gain=0.6)
        if sec == "A2":  # shimmer an octave above
            add(music_box(mtof(m + 12), v * 0.28, 2.4), t0 + 0.012, pan=0.45, gain=0.5)
        if sec == "B" and dd >= 1.5:  # warm doubling a sixth below on long notes
            add(harp(mtof(m - 12), v * 0.35), t0, pan=-0.35, gain=0.5)

# ---------------------------------------------------------------- reverb (convolution with synthetic hall IR)
def make_ir(seconds=3.2, seed=0):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = r.normal(0, 1, n) * np.exp(-t / 0.75)
    # darken: one-pole lowpass whose cutoff falls over time (approximate via blend with smoothed copy)
    k = 40
    sm = np.convolve(ir, np.ones(k) / k, mode="same")
    w = np.clip(t / 1.2, 0, 1)
    ir = ir * (1 - w) * 0.55 + sm * (0.45 + w * 0.55)
    ir[: int(0.012 * SR)] = 0  # predelay
    return ir / np.sqrt(np.sum(ir ** 2))

def fftconv(x, h):
    n = len(x) + len(h) - 1
    N = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N)[: len(x)]
    return y

wetL = fftconv(mixL, make_ir(seed=1))
wetR = fftconv(mixR, make_ir(seed=2))
outL = mixL * 0.78 + wetL * 0.42
outR = mixR * 0.78 + wetR * 0.42

# gentle tone shaping: tame harsh top a bit
def smooth(x, k=3):
    return np.convolve(x, np.ones(k) / k, mode="same")
outL, outR = smooth(outL), smooth(outR)

# fade-in/out guard and normalize with soft limiter
peak = max(np.max(np.abs(outL)), np.max(np.abs(outR)))
outL /= peak; outR /= peak
drive = 1.4
outL = np.tanh(outL * drive) / np.tanh(drive)
outR = np.tanh(outR * drive) / np.tanh(drive)
fade = int(0.02 * SR)
for o in (outL, outR):
    o[:fade] *= np.linspace(0, 1, fade)
    o[-int(2.5 * SR):] *= np.linspace(1, 0, int(2.5 * SR)) ** 2
outL *= 0.89; outR *= 0.89

out = np.stack([outL, outR], axis=1)
pcm = (out * 32767).astype(np.int16)
dst = sys.argv[1] if len(sys.argv) > 1 else "assets/audio/rogy-rinu-waltz.wav"
os.makedirs(os.path.dirname(dst), exist_ok=True)
with wave.open(dst, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"wrote {dst}: {TOTAL:.1f}s, {N_BARS} bars")
