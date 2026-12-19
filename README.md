<h1 align="center">Vesper · The Clockwork Vault</h1>

<h3 align="center"><a href="https://vesper-clockwork.vercel.app/">✦　PLAY VESPER IN YOUR BROWSER　✦</a></h3>

![Vesper, a gilded puzzle box in a neon-lit workshop](art/vesper.jpg)

<p align="center"><a href="https://github.com/thatsavant/vesper/releases/download/v1.0.0/Vesper.html"><img width="32%" alt="Download game" src="art/play.svg"></a> <a href="https://github.com/thatsavant/vesper/releases/download/v1.0.0/Vesper-Solve.mp4"><img width="32%" alt="Watch the solve" src="art/watch.svg"></a> <a href="#how-it-was-made"><img width="32%" alt="Build journal" src="art/build.svg"></a></p>

<p align="center"><em>Four seals. A forgotten melody. One secret beneath the lid.</em></p>

<p align="center"><b>3.31 MB</b> offline game　·　<b>5</b> puzzle editions　·　<b>48</b> guided moves in the first solve　·　<b>96 s</b> cinematic</p>

Open **Vesper.html** in a WebGL 2 browser with graphics acceleration enabled. Chrome on Windows was the primary test environment. The game runs from a local file. No installation, server, account, CDN or internet connection is needed to play. The film contains spoilers.



![ THE FOUR SEALS ](art/locks.svg)

| ![Clockwork dial](art/meridian.jpg) | ![Violet flower switches](art/garden.jpg) |
|:---|:---|
| **01　The Meridian** · Turn three linked rings until their jewels meet at midnight. | **02　Night Garden** · Wake five flowers. Each touch changes the two beside it. |
| ![A path of illuminated brass pipes](art/pipes.jpg) | ![Brass tubes and crystal keys](art/chimes.jpg) |
| **03　The Lightworks** · Lead violet light across a maze of rotating brass pipes. | **04　Crystal Chimes** · Watch the keys glow and play the six notes back. |

![The Astral Crown on the lid](art/crown.jpg)

**The Astral Crown**　Each seal gives you an hour. The gold dots on the lid tell you how to use it.



![ AT THE WORKBENCH ](art/controls.svg)

![The playable vault](outputs/Vesper-Preview.jpg)

## Playing

Drag to rotate or tilt. Scroll to zoom. Select a face or one of the four seal symbols to inspect it. Click a ring or pipe to turn it clockwise. Right-click or Shift-click to reverse. The first interaction starts sound. Each puzzle has progressive hints.

| Input | Result |
|---|---|
| Arrows | Rotate the box or select a puzzle control |
| Enter or Space | Inspect or activate |
| 1–5 | Jump to a face from the overview, or play a crystal key |
| H / M / R | Hint / mute / reset the current mechanism or replay its tune |
| Esc | Close a hint, back out or leave the walkthrough |

**Walkthrough** opens an interactive demonstration from the start of your current edition. Play, pause, step with the arrow keys, scrub the timeline, select a chapter or change speed between 0.5×, 1× and 2×. Exit to restore your own attempt. Pausing stops advancement while ambient clockwork continues moving.

The browser stores the edition, solved seals, ring positions, lights, tiles, victory and mute setting under `vesper.clockwork.1` in localStorage when available. Partial note and hour sequences reset on reload. Moving the file or changing browsers can separate you from a previous save.



![ THE BUILD JOURNAL ](art/journal.svg)

## How it was made

The project was developed with OpenAI Codex from three visual references supplied by the creator. The common details were worn brass, violet glass and exposed clockwork. The design turns those details into controls. The same rules drive the playable version, the walkthrough and the filmed solve.

### 1. Build the workshop and the light

[The workshop](work/atelier.png) is the one generated background plate. [The original image prompt](work/atelier.txt) leaves an empty ebony bench between amber lamplight and a rainy purple window. The actual PNG is 1672 × 941. The chest, moving mechanisms and final automaton are geometry built in JavaScript.

[stage.js](work/stage.js) builds a separate 768 × 384 floating-point environment with twelve virtual light panels. Three.js prefilters the reflections for different surface roughnesses. A warm shadow-casting key, amber and violet rim lights, hemisphere fill and moving point lights connect the model to the background. A transparent floor shader draws the contact shadow and reflected color beneath the feet.

### 2. Machine the case in code

[smith.js](work/smith.js) provides reusable construction tools. A gear starts with a toothed outline and circular cutout. Extrusion gives it thickness and bevels. Spokes, rims and a central bearing finish it. Turning a profile around an axis produces the corner posts. Tubes along curves form the gold scrolls.

[case.js](work/case.js) assembles the 4.56 × 3.56 unit body, feet, posts, rim, hinged lid and five local puzzle planes. Fixed ornaments sharing a material are merged within each moving assembly. Rings, switches and the lid retain their own transforms. Decorative gears use scripted motion. The puzzle rules determine which rings actually drive each other.

![Machined gold and luminous glass, macro shot](art/detail.jpg)

### 3. Give metal and glass different behavior

A generated 512 × 512 surface map contains grain and 3,800 scratch strokes. Shader code samples it at two scales to perturb color, roughness and normals. The primary gold material uses metalness 0.94 and roughness 0.23. The brighter edge material uses 0.95 and 0.169. Canvas textures supply damask, numerals and seals.

The gemstones use custom GLSL for radial facets, view-dependent highlights, bright rims and interior light patterns. The renderer combines a depth-based approximation of ambient occlusion, five reduced-resolution bloom passes, tone mapping, grain and a vignette. It requests up to four samples for antialiasing and caps the main drawing buffer near 3.44 million pixels. The glass effects approximate optics in real time.

### 4. Make a click land on the right moving part

[play.js](work/play.js) casts a ray from the camera through the pointer. It finds the nearest front-facing puzzle plane and transforms the hit to local coordinates. [locks.js](work/locks.js) resolves that point into a ring radius, flower socket, tile, crystal key or clock angle. The same picking logic works as the viewport changes. Damped camera movement eases into the selected mechanism.

A turn advances the logical state immediately. The visible gear eases toward its target. A flash, a positional sound and a shower of sparks reinforce the same action. [magic.js](work/magic.js) uses one instanced draw for active glints, rings, trails and sparks, with room for 1,280 instances. Another 310 drifting dust points give the workshop motion.

### 5. Build the locks as small state machines

[logic.js](work/logic.js) holds the rules independently of rendering.

| Mechanism | Rule | First guided route |
|---|---|---:|
| The Meridian | Three 12-position rings. The outer drives the middle forward. The middle drives the inner backward. Align all three at twelve. | 13 |
| Night Garden | A tap flips one flower and both neighbors around a five-flower circle. Light them all. | 4 |
| The Lightworks | Rotate pipes on a 5 × 3 board. Each tile has a four-bit opening mask. A flood fill follows reciprocal connections from the left socket to the right. | 21 |
| Crystal Chimes | Watch and listen to six notes across five keys. A wrong note restarts the phrase. | 6 |
| The Astral Crown | Match each seal to its hour, then read the symbols in gold-dot order. | 4 |

The four side seals can be solved in any order. Completing the game and choosing Play Again advances through five authored editions. They change starting rotations, flower states, melodies and hour assignments. The walkthroughs take **48, 56, 44, 57 and 47 moves**. These counts describe the demonstrated routes. Reverse turns can shorten a solve.

### 6. Make the solution reversible

[guide.js](work/guide.js) generates a route by running the same move function as the player. It works from the outside ring inward, checks up to 32 flower combinations, orients a known connected pipe route, then enters the edition’s melody and hours. It saves a snapshot after each action.

Playback temporarily suspends saving. Seeking restores a snapshot and moves the camera and highlight to the relevant part. Leaving restores the player’s state. The first route has 49 positions including the starting state. All 48 actions match the film in order.

### 7. Synthesize the sound

[audio.js](work/audio.js) generates damped resonances for steel, wood, pins, glass and music-box tines. Web Audio supplies stereo panning, a synthesized room response and a compressor. The pendulum ticks every 0.6 seconds. Drag sounds vary with speed and direction. Each release has its own arpeggio.

The crystal pitches are E4, G4, B4, D5 and G5. The music drops in level as the keys play. Flashes and moving brass indicators carry the melody when muted.

<details>
<summary>8. Inside the final reveal · spoilers</summary>

![The articulated luna moth](art/wings.jpg)

The lid pivots about its rear hinge through roughly 105 degrees. [moth.js](work/moth.js) constructs a mechanical luna moth with four curved wings, gold veins, luminous eyespots, articulated antennae, a segmented abdomen and six legs. Cubic Bézier curves describe the wing contours. Mirrored wing assemblies hinge open, with separate motion for the forewings, hindwings and feelers. Spiraling light trails fade to drifting motes.

The first edition plays keys 1, 4, 2, 5, 3, 2. The crown reads star, moon, planet, sun, giving XI, VIII, VI, III.

</details>



![ THE FILMED SOLVE ](art/cinema.svg)

### 9. Direct the 96-second film

[director.js](work/director.js) defines 21 shots with 84 camera keys. Each shot tracks a point on the case or a moving puzzle face. [shoot.js](work/shoot.js) advances the game at fixed time steps and applies the moves from [cues.json](work/cues.json). The six demonstration notes precede the six player inputs. The renderer checks that all locks open.

[film-build.cjs](work/film-build.cjs) adds a 28-sample depth-of-field shader. [capture.cjs](work/capture.cjs) drives Chrome offline with Playwright and pipes frames to FFmpeg. The film uses a separate camera and titles, with no pointer or game interface. The delivered edit contains 2,880 frames at 2304 × 1080, 30 fps, H.264 with BT.709 color.

[film-score.cjs](work/film-score.cjs) synthesizes the original score *The Watchmaker’s Daughter* as a 48 kHz, 24-bit stereo WAV. Its 78 cues include the 48 moves, six demonstration notes, 18 camera sweeps, four releases, the lid and the wings. [finish.cjs](work/finish.cjs) adds seven chapters and 320 kb/s AAC audio. The final MP4 measured −15.8 LUFS integrated.

| Time | Chapter |
|---|---|
| 00:00 | The Clockwork Vault |
| 00:08.60 | The Meridian |
| 00:24.90 | Night Garden |
| 00:36.30 | The Lightworks |
| 00:56.36 | Crystal Chimes |
| 01:10 | The Astral Crown |
| 01:22.49 | Vesper Takes Flight |

### 10. Pack everything into one file

[build.cjs](work/build.cjs) bundles the game and Three.js with esbuild, minifies for ES2020, and embeds the JavaScript, PNG, Cinzel and Cormorant Garamond WOFF2 fonts, asset prompt and notices into [ui.html](work/ui.html). Sound synthesis replaces large audio downloads. The film remains a separate optional release asset.

| Shipped HTML component | Bytes |
|---|---:|
| Base64 workshop image | 2,430,376 |
| Bundled JavaScript, including Three.js | 795,073 |
| Base64 fonts | 51,252 |
| Markup, styles, notices and remaining text | 33,412 |
| **Total** | **3,310,113** |



![ SOURCE &amp; TOOLING ](art/source.svg)

## Rebuild and test

Use Node.js and npm. Development used Node 26.14.0, Three.js 0.180.0, esbuild 0.28.2 and Playwright Core 1.66.0. Run the following from the repository root.

```sh
cd work
npm install
npm run build
```

Open `outputs/Vesper.html` from the repository root. Dependency installation needs network access or a populated cache. The built game works offline.

For browser tests, install Chrome and set `CHROME_PATH` to its executable if it is outside the default Windows location. Run `npm test` inside `work`. The tests cover an offline solve, errors, saved progress, replay, seeking, pausing, leaving the walkthrough and automatic playback. Phone checks used desktop Chrome touch emulation. Other devices and GPUs may perform differently.

For the film, also put FFmpeg with libx264 on PATH or set `FFMPEG_PATH` to the executable. Run `npm run film` inside `work`. This renders the full film and replaces the local MP4. Allow space for intermediate video and audio. Procedural particles vary across renders. The game received a final orientation correction for the reveal after the film was recorded.

[Third-party notices](THIRD-PARTY.txt) cover Three.js and the two fonts. The original reference pictures are excluded from this repository.
