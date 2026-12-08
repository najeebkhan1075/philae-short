# USS Philae - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,081,340 samples = 64.195 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.3 LU, max momentary -8.7 LUFS, max short-term -12.3 LUFS
- Stems: voice -13.9 LUFS, music -24.7 LUFS, sfx -32.8 LUFS (voice gain +5.85 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 4.39 dB, active (>0.1 dB) on 15.66 % of samples, >0.5 dB on 7.35 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.3 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.2 LUFS
    LRA high:  -13.0 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-5.80 | -12.5 | -22.2 | -37.1 | -22.2 | 9.7 | 9.5 | 2.8 |
| setting | 5.80-16.00 | -13.5 | -24.0 | -30.4 | -23.2 | 9.7 | 10.0 | 4.2 |
| action | 16.00-20.59 | -14.0 | -24.0 | -31.4 | -24.7 | 10.7 | 15.1 | 4.2 |
| burst (dropout) | 20.59-25.41 | -13.9 | -23.7 | -31.7 | -23.0 | 9.1 | 10.0 | 5.3 |
| return | 25.41-41.05 | -14.6 | -26.6 | -36.1 | -26.3 | 11.6 | 13.0 | 8.2 |
| bowl | 41.05-55.32 | -14.1 | -26.0 | -29.8 | -26.1 | 11.9 | 11.8 | 6.7 |
| consequence | 55.32-58.65 | -13.1 | -23.7 | -34.0 | -23.3 | 10.1 | 9.0 | 6.3 |
| callback | 58.65-64.19 | -14.5 | -25.5 | -38.5 | -25.3 | 10.8 | 10.5 | 5.0 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -9.9, setting -9.6, action -5.9, return -9.0, bowl -9.6, consequence -5.8, callback -10.4, dropout -5.9.

Rides (music only, dB): 3.55-4.05 s -3.0, 51.20-51.65 s -4.0, 64.90-65.40 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under 'thirty-three men climbed out.' |
| 4.45 | 134 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.40 | 252 | full band: theme A3-A4 (cymbal) under eighteen safe dives, routine |
| 12.45 | 374 | action march: the next dive, then Falcon lowering and divers docking (theme repeats) |
| 13.30 | 399 | action: snare roll crescendo into the dead stop on the valve failure |
| 14.25 | 428 | DEAD STOP on the valve failure - music silent through the loss, respectful |
| 18.70 | 561 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes as the 33 wait and hope |
| 43.00 | 1290 | analogy: music-box theme A1 over the cup-on-bottle analogy |
| 46.75 | 1402 | trips to daylight: march returns, 6 whistlers, theme A1-A4 |
| 51.69 | 1551 | DEAD STOP on the jammed cable - held breath after midnight |
| 53.90 | 1617 | hauled by hand: warm pad returns, all thirty-three survived |
| 60.85 | 1826 | callback: Sailfish sails, relaxed swung version, vibes, walking pizzicato bass, brushes |
| 65.15 | 1955 | final Bb chord on hope answered, rings out to the end |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.9 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | sea air: breeze, gulls, water (hook-setting) | -29 | -29.0 | -42.9 | +0.00 |
| 2 | 1.090 | 32.7 | bell_knock | rescue bell knocks on the hull (hook) | -8 | -14.0 | -27.9 | +0.00 |
| 3 | 4.203 | 126.1 | cat_bell | phone-home signal bell (gentle, far) | -16 | -22.0 | -35.9 | +0.20 |
| 4 | 5.801 | 174.0 | family_murmur | mission-team murmur as Rosetta arrives | -10 | -16.0 | -30.0 | +0.00 |
| 5 | 11.440 | 343.2 | warning_clank | separation clank + slow fall whoosh | -7 | -13.0 | -26.9 | +0.00 |
| 6 | 17.875 | 536.2 | doors_smash | harpoons fail: metallic clicks, no anchor | -5 | -11.0 | -24.9 | +0.00 |
| 7 | 20.589 | 617.7 | amb_blast (bed, integrated) | space rumble bed (harpoons failed, gentle) | -18 | -18.0 | -31.9 | +0.00 |
| 8 | 20.589 | 617.7 | impact_boom | failure moment: soft thud, then quiet | -12 | -18.0 | -31.9 | +0.00 |
| 9 | 25.413 | 762.4 | amb_farm2 (bed, integrated) | warm air returns (shadow-battery-analogy-wake-up) | -30 | -30.0 | -43.9 | +0.00 |
| 10 | 25.413 | 762.4 | release_clank | luckily: soft relief clink | -10 | -16.0 | -29.9 | +0.00 |
| 11 | 31.229 | 936.9 | fall_whistle | battery race: faint electronic ticks | -6 | -12.0 | -25.9 | +0.00 |
| 12 | 35.522 | 1065.7 | exploded_hit | science + data beam: soft electronic chime | -6 | -12.0 | -25.9 | +0.00 |
| 13 | 41.054 | 1231.6 | squeeze_creak | phone slips behind sofa creak | -9 | -15.0 | -28.9 | +0.00 |
| 14 | 42.068 | 1262.0 | hands_strain | phone drops: soft whoosh + thud | -10 | -16.0 | -29.9 | +0.00 |
| 15 | 52.305 | 1569.2 | empty_pop | wake-up pop + relief | -5 | -11.0 | -24.9 | +0.00 |
| 16 | 52.305 | 1569.2 | empty_swell | sunlight swell as Philae wakes | -10 | -16.0 | -29.9 | +0.00 |
| 17 | 52.305 | 1569.2 | house_wreck | woke and called: signal whoosh + soft thud | -5 | -11.0 | -24.9 | +0.00 |
| 18 | 55.323 | 1659.7 | chickens_gone | quiet murmur, Philae found in crack | -13 | -19.0 | -33.2 | +0.00 |
| 19 | 55.323 | 1659.7 | survived_clank | found at last: quiet brass clanks | -11 | -17.0 | -30.9 | +0.00 |
| 20 | 58.648 | 1759.4 | crater_steps | soft steps as Rosetta ends nearby | -16 | -22.0 | -35.9 | +0.00 |
| 21 | 59.448 | 1783.4 | theatre_step | quiet deck step 2/3 on Sailfish | -16 | -22.0 | -35.9 | +0.20 |
| 22 | 60.248 | 1807.4 | theatre_step | quiet deck step 3/3 on Sailfish | -16 | -22.0 | -35.9 | +0.00 |
| 23 | 63.295 | 1898.8 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.9 | +0.30 |
