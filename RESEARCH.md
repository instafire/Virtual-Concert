## Studio 4 choreography notes

**136 moves are available.** Each of the five new tabs contains 20 motions, including original combinations and variations. The Originals tab keeps all 36 earlier moves. Social and improvisational dance traditions have many regional versions and no finite master list.

Every new song spans 20 bars of four beats. At the default speed each bar features a new move. Tap a tile to stay on that move. Choose **Use current audio** to start a set over the current track without switching the media, shot, timing, formation, speed or lighting. The colored play button switches to the corresponding instrumental, lighting, formation, synchronized timing, lead matching, normal speed and cue screen. It keeps your vocalist. Start at half speed to study a sequence, then use the track loop control to keep practicing.

### Hip-hop • Block Party • 96 BPM

1. ATL stomp
2. Wop
3. Smurf
4. Party machine
5. Walk it out
6. Lean & rock
7. Pepper seed
8. Prep
9. Happy feet
10. Monastery
11. Bankhead bounce
12. Snake
13. Butterfly
14. Bounce rock
15. Heel bounce
16. Basketball
17. Loose leg
18. Cross & groove
19. Kick step
20. Skate pull

### Pop • Prism • 120 BPM

1. Shoulder shimmy
2. Disco point
3. Hook step
4. Face frame
5. Hand heart
6. Chest slide
7. Hip square
8. Hair flip
9. Runway walk
10. Mirror snap
11. Ripple reach
12. Arm halo
13. V pose
14. Wrist flick
15. Heart sweep
16. Knee pop
17. Step clap
18. Switch pose
19. Chorus jump
20. Encore turn

### Jazz • After Hours • 128 BPM

1. Jazz square
2. Jazz walk
3. Chassé
4. Pas de bourrée
5. Kick line
6. Fan kick
7. Mambo
8. Ball change
9. Grapevine
10. Pivot turn
11. Pirouette
12. Chaîné turns
13. Jazz hands
14. Hitch kick
15. Pencil turn
16. Stag leap
17. Plié sweep
18. Side tilt
19. Lindy step
20. Jazz drag

### Hard rock • Voltage • 136 BPM

1. Headbang
2. Air guitar
3. Power slide
4. Windmill strum
5. Duckwalk
6. Scissor jump
7. Fist pump
8. Pogo
9. Air drums
10. Power stance
11. Riff lean
12. Hair circle
13. Double kick
14. Crowd clap
15. Bass groove
16. Stage march
17. Rocker shuffle
18. Anthem sway
19. Amp jump
20. Final chord

### Breaking • Floor Wars • 108 BPM

1. Indian step
2. Salsa rock
3. Kick toprock
4. Outlaw step
5. Side rock
6. Cross drop
7. Knee drop
8. Hook drop
9. Six-step
10. Three-step
11. CC kick
12. Kick-outs
13. Coffee grinder
14. Floor shuffle
15. Leg thread
16. Baby freeze
17. Chair freeze
18. Backspin
19. Windmill
20. Handstand split

## Movement research and adaptation

The following references informed the movement vocabulary and the rhythm and staging choices. The implementation uses original joint targets and timing curves. No source video, soundtrack or motion capture is bundled with these routines.

**Hip-hop.** [Dance With Ceech’s ATL Stomp breakdown](https://dancewithceech.com/blog/mastering-the-atl-stomp-rhythm-of-the-south) describes a pair of kicks, a hop, a two-foot landing and a side change. The routine uses a short lateral shift and a bent-knee landing. [Phoenix Starr’s step index](https://www.youtube.com/watch?v=lUaAVD1iC_c) and [STEEZY’s running man lesson](https://www.steezy.co/de/posts/how-to-do-the-running-man) provide more context for the social steps.

**Pop.** The focus here is stage and music-video choreography. The [Dance World Cup genre notes](https://www.dwc-asiancup.com/en/rules-and-regulations/Supplementary%20note%20to%20the%20definitions%20of%20dance%20genres_20251106.pdf#page=16) and the Pink K-Pop Dance descriptions for [shoulder isolations](https://www.youtube.com/watch?v=iGV5ZMzoarw) and [chest and hip isolations](https://www.youtube.com/watch?v=Gk3CYByyMhI) informed the separate shoulder accents, hip shifts, stops and audience-facing poses. Earlier popping moves remain under Originals.

**Jazz.** The [Texas Dance Educators’ Association terminology sheet](https://www.tdea.org/uploads/2/4/2/8/24284097/1st_semester_terminology_with_definitions.pdf#page=1) and [jazz vocabulary sheet](https://www.chino.k12.ca.us/cms/lib/CA01902308/Centricity/Domain/1797/JazzVocabulary_Fall2016.pdf#page=1) informed the jazz square, traveling chassé, pas de bourrée and turns. The engine compresses travel to a dancer’s space on the stage. Pas de bourrée uses a quick back and side placement followed by a slower front step.

**Hard rock.** The movement vocabulary comes from concert performance. [MusicRadar’s stage moves](https://www.musicradar.com/news/10-classic-guitarist-stage-moves) informed the broad strum, crouched duckwalk, knee slide and jump accents. The guitar, bass and drum gestures are mimed.

**Breaking.** [Breaking 101](https://www.redbull.com/ca-en/breaking-101-your-guide-to-a-cultural-phenom) and [the elements of breaking](https://www.redbull.com/int-en/understand-the-basic-elements-of-breaking) cover upright entries, drops, floor patterns, power and freezes. The set moves through these phases. Arm support targets, changes to the knee direction and full-body rotation create stylized floor patterns. Six-step, windmill and freeze mechanics are simplified for the rig and short musical phrases. Use the Cypher formation or the Dance floor camera to inspect them.

## How it works

The first 36 IDs are stable. The `perform` function in `src/genres.js` evaluates the next 100 moves using a musical clock and a side for each limb. `src/score.js` decides which move each dancer performs and blends transitions. `src/motion.js` solves arms and legs and protects the microphone pose. The lead uses upright variations during drops, power slide and floorwork. Support targets approximate contacts without rigid-body simulation. Feet can slide or clip during extreme transitions.

`songs.py` is the optional offline synthesizer for the new instrumentals and waveform data. Run it in the source root with Python, NumPy, SciPy and FFmpeg available. The finished music is included, so only the normal Node build is required to play.

