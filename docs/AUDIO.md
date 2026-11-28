# Game sound and music

Mosaic Shift adds original **Kiln Light** music, dry ceramic slide clicks, and a short completion chime through the existing local Web Audio player. Sound and Music default to on after interaction and independently retain saved mutes under `vihar-games:mosaic-shift:audio:v1`. Rejected selections and restored arrangements stay quiet. Pause, hiding, focus loss, Exit, and navigation stop playback; unmount releases all audio resources. Audio scheduling never drives puzzle moves or active time.

All 24 playable games default to sound and music on. Saved mute choices are preserved. Playback begins after a player interacts, following browser autoplay rules. Missing, damaged, or blocked settings recover to the enabled defaults without preventing play.

Chess, Carrom, and Tic Tac Toe use the shared local Web Audio player in `src/lib/game-audio.ts`. Their original loops are Neem Shade, Veranda Evening, and Notebook Waltz. The speaker button opens independent Sound and Music switches. Chess cues accepted moves, captures, checks, undo and results; Tic Tac Toe cues marks, new rounds and results. Restored positions do not replay old effects.

Carrom's Veranda Evening combines pentatonic plucks, a soft Sa/Pa bass and tabla-style taps. Recorded physics contacts trigger strength-sensitive striker, coin, cushion and pocket sounds during animation; overdue contacts are skipped after delayed frames. Accepted pockets, combos, fouls, queen pickup, cover, return and results have distinct musical cues. Sound events do not change physics or the computer's search. Both switches default to on and retain deliberate saved mutes.

Carrom's centred board uses short Indian-flavoured callouts with explicit rule labels. A queen travels from the centre to the correct player's score area, awaits cover there, and returns to its actual free board position after a missed cover or foul. Ownership comes from the resolved match, including practice and same-shot covers. Queen travel and callouts pause together, and reduced-motion preferences remove travel. Browser verification covers both colours, 320/390px portrait, landscape, muted audio persistence, actual audio output and pause/resume.

Sudoku uses its own soft bell cues and slow journal loop, with separate switches, volume and Mute all. Paperwing retains its combined speaker control, airmail waltz and paper effects. Dune Dash and Monsoon Blocks retain independent switches and their original desert/glass soundtracks.

Silk Trail uses original **Mulberry Thread** plucked music, a synthesized mulberry leaf rustle, and one dry wooden end note. Sound and Music have independent switches under `vihar-games:silk-trail:settings:v1`. Audio starts after deliberate interaction and active play, pauses with the garden, and releases sources, scheduling timers, and its context on Exit or navigation. The seeded game generator is independent of audio noise and scheduling.

Each game's preferences stay on this device under its own storage key. Chess, Carrom, Tic Tac Toe and Sudoku use `vihar-games:<game>:audio:v1`; the arcade games keep their existing settings keys. Audio stops on pause, hidden tabs, focus loss, Exit or navigation. Unmounting releases sources, listeners, scheduling timers and the audio context. Audio scheduling never drives game simulation or active-time accounting.

`npm run check` covers preference defaults and saved mutes, independent switches, cleanup, delayed clocks, suspended-context races, device failure, all game engine tests, lint, types and the production build. Browser checks also cover gameplay controls and narrow-screen navigation.

## Lantern Logic audio

Lantern Logic supplies original **Paper Lantern** slow pentatonic plucks, a short synthesized graphite brush for edits, and one warm bell on completion. Sound and Music default to on after interaction; independent mute choices persist in `vihar-games:lantern-logic:settings:v1`. Pause, hidden tabs, lost focus, host interruption, Exit, and navigation stop all scheduled sources. Unmount releases the context and scheduling timer. Audio never drives marks or active time. Preference defaults, independent mute switches, device failures, delayed clocks, and cleanup are covered by Lantern Logic's tests.

The fourteen additional local games use the shared Web Audio player, with a separate score, tempo and stored sound/music switches for each game.
