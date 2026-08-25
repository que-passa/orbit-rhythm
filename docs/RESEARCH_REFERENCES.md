# Verified Research References

Checked 2026-08-22. This file intentionally separates **what the source establishes** from **what we infer for this project**.

## 1. Native Instruments Circular — closest visual/experiential reference

Primary/manual:

- https://www.native-instruments.com/ni-tech-manuals/circular-user-guide/en/welcome-to-circular
- https://blog.native-instruments.com/circular/
- https://www.native-instruments.com/en/pricing/circular/

Verified facts:

- Circular is a Kontakt/Kontakt Player polyphonic sequencer.
- It has four independently modulated layers.
- Each layer has step sequencing with sound, parameter, and step-duration control.
- Per-step parameters include velocity, note probability, pitch, note length, and effects.
- Independent sequence/step duration enables polyrhythmic/polymetric results.

Why it matters here:

- strongest visual-language reference for concentric/evolving musical layers;
- useful precedent for presenting multiple layers as one living object;
- our project should test whether precision editing can remain on the circular surface rather than requiring a conventional step editor.

## 2. Patterning 3 — mature circular drum-machine precedent

Primary:

- https://www.olympianoiseco.com/apps/patterning-3/
- https://www.olympianoiseco.com/blog/audio-midi-and-ableton-export/

Verified facts:

- Patterning 3 is explicitly a circular drum machine.
- It supports per-track step lengths/polymetric and polyrhythmic work.
- Current versions support macOS/AUv3 and MIDI functionality/export.

Why it matters:

- mature evidence that radial editing can support serious drum production;
- useful reference for parameter editing around a circle and pro export expectations;
- also a warning: this project must differentiate through generation + override semantics, not only visual layout.

## 3. Harmony Bloom — circular generative MIDI visualization

Primary/commercial page:

- https://isotonikstudios.com/product/harmony-bloom-by-mario-nieto/

Verified facts:

- VST/AU MIDI generator with central circular visualization;
- supports polyrhythmic generation, probability, quantized/free offsets, note counts, randomization, DAW tempo sync, and MIDI capture/export;
- individual notes can be activated/deactivated.

Why it matters:

- close precedent for “circular visualization + professional generator”;
- project differentiation should focus on legible causality, stable morphing, and local overrides that survive generator changes.

## 4. Torso Electronics T-1 — pro constraint-based sequencing

Primary:

- https://torsoelectronics.com/t1
- https://torsoelectronics.com/downloads/t-1/manual/T-1%20User%20Manual.pdf
- https://torsoelectronics.com/t1/technical-specifications
- https://torsoelectronics.com/notes/t1-2.1-is-out-and-a-new-manual-to-go-with-it

Verified facts:

- T-1 is an algorithmic sequencer aimed at developing/evolving ideas.
- It includes Euclidean generation and controls such as Steps, Pulses/Rotate, Division, Repeats, Probability, Timing, Scale, etc.
- Torso emphasizes generation, variation, and live hands-on shaping.
- Pulses sets trigger count with Euclidean distribution across Steps; CTRL+Pulses **Rotate** shifts the pattern without changing internal structure (docs checked 2026-08-22: https://docs.torsoelectronics.com/t1/parameter-reference/shape/pulses-rotate/).

Why it matters:

- strong reference for professional “specify a musical system, then perform it” behavior;
- parameter vocabulary is useful, but this project aims to make causality more spatial/visible;
- Rotate/Pulses show that performable feel comes from **every control tick changing structure predictably**, not from continuous UI over sparse discrete updates.

## 5. Ableton Live 12 MIDI Tools — generator as professional workflow

Primary:

- https://www.ableton.com/en/live-manual/12/midi-tools/
- https://www.ableton.com/en/packs/midi-tools/

Verified facts:

- Live 12 distinguishes Transformations from Generators.
- Native Rhythm generator exposes Steps, Pattern, Density, Step Duration, Split probability, Shift, velocity/accent controls.
- bundled Euclidean Max for Live generator can generate up to four voices and exposes rotation plus pattern parameters.
- Philip Meyer’s MIDI Tools include Polyrhythm, Phase Pattern, and Stages for non-manual sequence generation/manipulation.

Why it matters:

- confirms pro users already accept parameter-driven MIDI generation;
- this project’s opportunity is to make the generator itself the continuously playable object rather than a tool beside a piano roll.

## 6. Bitwig Operators — probability, recurrence, conditions, flattening

Primary:

- https://www.bitwig.com/userguide/bws44-504/operators/
- https://www.bitwig.com/userguide/latest/operator_functions/

Verified facts:

- Operators include Chance, Repeats, Occurrence, and Recurrence.
- Chance is random and governed by a clip Seed.
- Recurrence provides event-specific loop-cycle logic.
- Expand can print generative/conditional behavior into permanent events.
- Consolidate can flatten random behavior, and a replayable seed can produce deterministic printed outcomes.

Why it matters:

- excellent precedent for random vs deterministic probability and “rules → materialized editable events”;
- future export behavior should borrow this conceptual separation even if the UI is very different.

## 7. Loop2Kit — current pro radial sequencer reference

Primary:

- https://www.pitchinnovations.com/products/loop2kit

Verified facts:

- modern sampler plugin with a radial sequencer;
- aimed at professional DAW workflows;
- supports automatic audio analysis, playable kits, round robins, and pattern creation/rearrangement.

Why it matters:

- confirms radial sequencing remains an active professional design direction;
- useful competitive visual reference, but its core product problem is loop-to-kit transformation rather than live generative rhythm constraints.

## 8. Orbeat — recent circular drum-machine implementation

Current App Store page:

- https://apps.apple.com/de/app/orbeat-drum-machine/id6783843640

Verified facts from current listing:

- circular drum machine with concentric lanes;
- current version supports up to twelve lanes;
- includes Euclidean and probability generation, swing, per-step velocity, polymeter, WAV export, AUv3, and MIDI features.

Why it matters:

- very recent evidence of the “drum machine in the round” design space;
- reinforces need to avoid becoming only a circular multi-lane step sequencer.

## 9. Orbital Sequencer — bounded dimension/randomization reference

Current product page:

- https://s1gnsofl1fe.gumroad.com/l/orbital-sequencer

Verified facts:

- MIDI-only sequencer available in native plugin and legacy Max for Live formats;
- intended to sit before an instrument and generate MIDI.

Why it matters:

- secondary reference for professional generative MIDI tooling and bounded parameter-driven sequence exploration.

## 10. Euclidean/maximally-even rhythm research

Primary/academic:

- Godfried Toussaint, “The Euclidean Algorithm Generates Traditional Musical Rhythms,” Bridges 2005: https://www.archive.bridgesmathart.org/2005/bridges2005-47.html
- PDF (author site): https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf
- Demaine et al., “The Distance Geometry of Music”: https://arxiv.org/abs/0705.4085
- Gómez, Taslakian & Toussaint, “Structural properties of Euclidean rhythms”: https://doi.org/10.1080/17459730902819566

Verified findings relevant to this project:

- Euclidean rhythms distribute a fixed number of onsets as evenly as possible across a cycle.
- later work describes evenness geometrically with onsets treated as points on a circle.
- Bjorklund’s pulse-spacing construction is the usual algorithmic form; equivalent families appear via Bresenham-style line discretization / Christoffel words (secondary literature).

Why it matters:

- useful mathematical endpoint for the project’s Distribution control (even pole);
- deterministic closed form — good fit for configuration identity;
- not sufficient as the whole generator.

## 10a. Rhythm similarity, variation, and morphing (algorithm research, checked 2026-08-22)

Primary/academic:

- Toussaint et al., “Measuring musical rhythm similarity: Transformation versus feature-based methods” (JIMS): https://www-cgrl.cs.mcgill.ca/~godfried/publications/Rhythm%20Similarity-Transformation-Versus-Features-JIMS.pdf
- Vogl / MTG-related line: “Target-Based Rhythmic Pattern Generation and Variation with Genetic Algorithms” (SMC 2015): http://mtg.upf.edu/system/files/publications/SMC2015_submission_61.pdf and https://doi.org/10.5281/zenodo.851031
- Follow-on drum-variation interface comparing algorithms: https://mtg.upf.edu/system/files/publications/18336.pdf
- Bernardes / related morphing precedent: “Representing and Automating Rhythmic Pattern Transformations” (ICMC 2011, Rhythmorpher — high-level parameter interpolation, not audio crossfade): https://quod.lib.umich.edu/i/icmc/bbp2372.2011.065/--representing-and-automating-rhythmic-pattern-transformations?rgn=main;view=fulltext

Verified findings:

- **Transformation distances** (edit distance, directed-swap, Hamming on onset grids) quantify how hard it is to morph one rhythm into another; these correlate with perceived similarity better than ad-hoc reshuffles.
- Genetic / population search can produce variations near a target pattern, but fitness evaluation is stochastic across runs unless carefully seeded — weak fit as the **primary live knob** model.
- High-level parameter morphing (density, swing, meter descriptors) can interpolate between patterns more musically than crossfading audio or randomly regenerating steps.

Project inference (not source claims):

- Busy/Density should be invertible unit morphs whose cost is bounded in swap/edit distance — not rematerialize-from-pins.
- Mutate can borrow “bounded distance from current pattern” ideas; avoid opaque GA for the main exploration surface.
- Groove should move along an evenness continuum toward Euclidean/clustered endpoints with small structural steps (aligns with `CONTROL_SYSTEM_RESEARCH.md`).

## 10b. Useful libraries (reference implementations, checked 2026-08-22)

| Library | What it establishes | Fit for this project |
|---|---|---|
| [`euclidean-rhythms`](https://www.npmjs.com/package/euclidean-rhythms) (Bjorklund; cites Toussaint) | Deterministic `pulses × steps →` binary pattern | Good **evenness endpoint** / test oracle; not a full generator |
| [`total-serialism`](https://www.npmjs.com/package/total-serialism) (`euclid` / `fastEuclid`, transforms) | Procedural number-sequence toolbox for algorithmic composition | Useful for experiments/oracles; do not replace constraint+pin morph model |
| [`tone-rhythm`](https://www.npmjs.com/package/tone-rhythm) | Maps duration notation → Tone.js transport times | Scheduling helper only; not rhythm *generation* semantics |

**Do not adopt** a library as the product brain if it clears-and-regenerates patterns or hides causality. Prefer small, testable functions we own, with libraries as oracles for Euclidean endpoints.

## 11. Audiotool Nexus — future integration

Primary:

- https://developer.audiotool.com/
- https://developer.audiotool.com/js-package-documentation/
- https://developer.audiotool.com/js-package-documentation/documents/Overview.html
- https://developer.audiotool.com/js-package-documentation/documents/Getting_Started.html

Verified facts:

- `@audiotool/nexus` v0.0.17 supports JS/TS interaction with multiplayer projects and project modification.
- current browser setup uses `127.0.0.1:5173` for OAuth examples and `project:write` scope.
- Nexus document updates are real-time but Audiotool explicitly states they are not synchronized to the studio playhead; current docs cite an example 150–300 ms server latency from central Europe.

Why it matters:

- local Web Audio should own live playback timing;
- Nexus should later be used for committing/capturing project state, not as the real-time note clock.

## 12. VST rotary-knob UI — steal-worthy precedents (checked 2026-08-23)

Primary sources (manuals / vendor pages / designer statements). Separates **established behavior** from **project inference**.

### 12a. FabFilter Pro-Q / Pro-C — interaction gold standard

Primary:

- https://www.fabfilter.com/help/pro-q/using/knobs
- https://www.fabfilter.com/help/pro-c/using/knobs

Verified facts:

- Knobs light up on hover; a parameter value display pops up with name + current value.
- Three control modes: vertical drag (speed-sensitive precision), mouse wheel on hover, double-click text entry.
- Shift = fine tune; Ctrl/Cmd+click = reset to default (Pro Tools uses host defaults).
- Linked knobs can move together with Alt (or host equivalent).

Why it matters:

- best documented “pro plugin knob grammar”; users already expect this feel;
- **steal interaction**, not necessarily FabFilter’s flat visual skin.

### 12b. Valhalla DSP — minimal visual language

Primary:

- https://valhalladsp.com/2017/05/25/minimalism-in-plugin-guis/

Verified facts (designer statement):

- Knobs as circles + short pointer segments + sans-serif labels; plugin name as poster-scale text.
- Explicit rejection of decorative screws/3D hardware theater; Swiss-poster / 2D clarity.
- Contextual help lives in a single tooltip area that changes with the selected parameter.

Why it matters:

- closest aesthetic fit for a product whose **hero is already a circle**; knobs must not compete with the orbit;
- contextual help bar pattern is reusable for Density/Busy/Groove causality copy.

### 12c. Softube Saturation Knob / Soundtoys Decapitator — hero-knob hierarchy

Primary:

- https://www.softube.com/us/plug-ins/saturation-knob (one big knob + mode switch)
- Soundtoys Decapitator manual (Drive sized for heavy use): https://www.soundtoys.com/wp-content/uploads/Decapitator-Manual.pdf

Verified facts:

- Softube: product is literally “one big knob and a little switch” (Keep High / Neutral / Keep Low).
- Soundtoys: Drive is intentionally oversized because it is the control that will see the most use.

Why it matters:

- size = importance; **Busy** (and ring **Density**) should read as primary; Resol/Vary secondary.

### 12d. Baby Audio Parallel Aggressor — big wheels + meter guidance

Primary:

- https://babyaud.io/parallel-aggressor-plugin

Verified facts:

- Large circular “Spank” / “Heat” wheels set engine intensity.
- Side meters give a target band (“peak somewhere before the orange line”).
- Style-injection buttons alter algorithm character without burying the primary wheel.

Why it matters:

- pairs a large rotary with **legible feedback** about “how far is enough”;
- useful for over-constrained Density / Busy states (we already tint values; meters/arcs could go further).

### 12e. Output Portal — circular macro performance + value stage

Primary:

- https://support.output.com/en/articles/10297849-main-page
- https://support.output.com/en/articles/10297870-macros

Verified facts:

- Main page: circular XY handle moves two macros at once; appearance reacts to engine state.
- Large **value readout panel** shows the parameter currently being adjusted.
- Macros assignable with visible range/depth; bipolar/unipolar options.

Why it matters:

- strongest precedent for **circular direct manipulation of macros** (Rotate / multi-macro performance);
- steal the “big number while dragging” stage, not the granular engine aesthetics.

### 12f. Xfer Serum 2 — everyday macro knob grammar

Primary:

- https://xferrecords.com/web-manual/serum-2/using-knobs-and-sliders

Verified facts:

- Drag vertically *or* horizontally; Shift fine-tunes; scroll wheel adjusts; double-click for exact entry.
- Right-click menu: reset, MIDI learn, lock-on-preset-load, modulation assign.
- Pop-up shows current value while dragging.

Why it matters:

- industry-default gesture set; macros are always present and performable;
- lock-on-load is a useful mental model for pinned overrides vs exploratory macros.

### 12g. CONVEX (ArtsAcoustic case study) — ring + graphic parameter encoding

Primary:

- https://www.chriscorrado.com/convex/

Verified facts (designer case study; product unfinished):

- Evolved from skeuomorphic to minimal/functional for clarity.
- Controls use illuminated rings and **graphic representations of parameters** (e.g. width, density) plus legible numerics.
- Fully vector UI for scalable sharpness.

Why it matters:

- reinforces velocity/chance encoding already in our product vocabulary: the knob itself can visualize *what* it means, not only a pointer angle.

### 12h. What not to copy blindly

- Softube Console-class photoreal Bakelite / hardware theater: tactile nostalgia, but fights our living circular object.
- Dense u-he Diva-style panel skins: beautiful, high cognitive load; third-party skins exist specifically to restore clarity.
- Equal-size knob grids with no hierarchy: common in mid plugins; reads as a mixer, not a generative instrument.

### Project inference (not source claims)

Highest-value “steal” stack for this kit:

1. **FabFilter/Serum gestures** (vertical drag + shift fine + wheel + dbl-click + reset).
2. **Valhalla restraint** (knobs stay simple so the orbit stays hero).
3. **Soundtoys/Softube sizing** (Busy/Density larger than secondary ring params).
4. **Output value stage** while dragging (name + big value + short causality hint).
5. **CONVEX/Baby Audio feedback rings** (arc/meter that encodes meaningful range, not just 0–1 fill).

## 13. Rotary-knob **visual design** (checked 2026-08-23)

Focused on look: form language, light, arcs, type, color, hierarchy — not gestures (see §12).

### 13a. Valhalla — Swiss-poster knob anatomy (primary visual north star)

Primary: https://valhalladsp.com/2017/05/25/minimalism-in-plugin-guis/

Verified:

- Knob = circle + short line-segment pointer + sans-serif label.
- GUI should feel screen-printable: few colors, lots of space; not wood/metal/screws.
- Explicit philosophy: a plugin is pixels of light on a 2D surface, not a fake 3D object.
- Color revisions informed by color-blind accessibility feedback.

Steal:

- thin pointer over thick plastic face;
- reduce competing materials so the orbit stays the only “object.”

### 13b. Ableton-style dial anatomy — orientation via wedge

Primary: http://jmrhoades.com/knobs/ (Ableton Live–styled dial construction)

Verified:

- Dial shape defined by a ~45° bottom wedge gap in the outer border → orients min/max.
- Outer border doubles as **state color** (active/inactive/drag).
- Inner disc is decorative (affordance); **needle** carries position + can be the hit target.

Steal:

- make the travel arc’s dead zone (gap) intentional and readable;
- use rim/arc color for state, not only an accent glow on drag.

### 13c. FabFilter — luminosity + hierarchy without hardware chrome

Primary:

- https://www.fabfilter.com/help/pro-ds/using/knobs (knobs light up on hover)
- FabFilter forum (Frederik, 2021 Timeless 3): darker UIs for eye fatigue / DAW fit; fewer main knobs; secondary as curved sliders; FX knobs get a **separate visual style** for purpose: https://prod.fabfilter.com/forum/topic/6607/feature-request-uis-colors

Verified:

- Hover luminosity as discoverability (not constant chrome).
- Visual hierarchy: primary knobs large/few; secondary different control *shape*; purpose-coded styles for special knobs.
- Long-session preference for darker, calmer surfaces.

Steal:

- idle = quiet; hover/active = brighter rim/arc/pointer;
- Give Rotate / Busy a distinct visual treatment from Resol / Vary.

### 13d. Vital — color rings as meaning layers around the dial

Secondary reviews summarizing product UI (cross-check with in-app behavior when implementing):

- https://pluginerds.com/matt-tytel-vital-synth-review/
- https://musicproductionwiki.com/articles/vital-synth-review

Established pattern (widely documented):

- Modulation assignment draws a **colored ring** around the target knob; color tracks the source; ring fill shows depth/polarity.

Steal for this project (inference):

- map ring identity color onto the knob’s value arc when a layer is selected;
- optional second ring for “macro deforming this param” — don’t overload the face with texture.

### 13e. Teenage Engineering OP-1 — color-coded caps + constraint

Primary/design analyses:

- https://modulelabsdesign.com/design-review/2017/9/17/j2297awc8p7ablpszbav89mxwmbwq6
- https://blakecrosley.com/guides/design/teenage-engineering

Verified:

- Four knobs with multi-colored tops that match on-screen parameter colors.
- Housing stays quiet (cool grey) so color coding pops.
- Playful animated screen feedback paired with sparse physical controls.

Steal:

- mute the chassis; **color the active meaning** (selected ring ↔ matching knob accents);
- don’t decorate every knob equally.

### 13f. CONVEX — illuminated rings + parameter-as-glyph

Primary: https://www.chriscorrado.com/convex/

Verified:

- Path: skeuomorphic → abstract for clarity.
- Illuminated rings + graphic encodings for parameters like width/density + numeric values.
- 100% vector controls for scale sharpness.

Steal:

- Density knob face hint (dot count / evenness glyph) rather than another metal gradient;
- keep assets vector (matches our SVG orbit).

### 13g. Baby Audio / Studio Gummi — character vs calm

Primary:

- https://babyaud.io/super-vhs-multi-fx-plugin / reviews: plastic knobs, neon accents, VHS cassette framing
- https://babyaud.io/parallel-aggressor-plugin: large wheels + orb meters + theme switch (black/gray/white)
- https://studiogummi.com/works/noizzer: one oversized macro knob as centerpiece; dark theme; bold minimal icons

Verified:

- Character UIs (Super VHS) sell vibe via material parody; utility UIs (Parallel Aggressor) sell with big wheels + meter orbs.
- Hero macro sizing is a recurring Studio Gummi choice.

Steal carefully:

- hero size + meter orbs = yes;
- cassette / neon / plastic parody = no (would fight the circular rhythm object).

### 13h. Skeuomorphic craft rules (only if we ever go tactile)

Primary craft notes:

- Martin Finke plugin GUI: rotating metal texture vs **fixed** lighting/reflections/outer rim — do not rotate a single baked bitmap: https://www.martin-finke.de/articles/audio-plugins-007-gui/
- Daniel Muntean TAL-PHA skin study: 4px modular grid; knobs turn without breaking light/shadow consistency: https://danielmuntean.com/pha-redesign
- Knobster / filmstrip rationale: naive CSS `rotate()` on a lit knob looks wrong because light sources don’t rotate: https://github.com/revivalizer/knobster

Verified:

- Believable 3D knobs need layered lighting (static) + rotating face/pointer (dynamic), or prerendered strips.
- Grid + proximity chunking still apply even when photoreal.

Project stance: **do not adopt full filmstrip Bakelite** for v1; if depth is needed, prefer soft neumorphic face with **fixed** highlight + rotating pointer only (hybrid).

### 13i. Visual anti-patterns for this product

- Equal chrome on every knob (reads as mixer channel strip).
- Glow on idle (competes with hit-fire accents on the orbit).
- Photoreal wood/Bakelite panels beside the circular sequencer.
- Tiny illegible tick marks + unlabeled icons (violates product UX: avoid dense unlabeled iconography).
- Rotating a pre-lit bitmap with CSS transform (cheap “3D” that looks broken).

### Project inference — visual steal stack for our knobs

Current kit already has: 270° arc track, pointer, soft radial face, uppercase tracked labels, accent on drag.

Recommended visual direction (inference):

1. **Valhalla/Ableton line language** — thinner pointer, clearer bottom gap, quieter face (less plastic gradient).
2. **State in the arc** — idle muted track; hover brighter; dragging = accent fill; over-constrained = warning hue on arc not only text.
3. **Hierarchy** — Busy/Density larger diameter + thicker value stroke; Resol/Vary smaller/thinner.
4. **Ring color coupling** — selected ring’s color tints that ring’s knobs’ value arcs (TE/Vital).
5. **Meaning glyphs (optional)** — Groove/Chance/Density hint marks inside dial (CONVEX), not on the orbit.
6. **No second hero material** — keep knobs 2D-instrument, orbit remains the only sculptural object.

## Research gaps that still need a dedicated pass

**Blocking for generator evaluation (2026-08-22):** implement configuration identity + invertible Busy morphs before tuning musical heuristics. See DECISIONS “Persistent / repeatable exploration.”

The most useful next research is not “more circular sequencers.” It is:

1. algorithms for incremental pattern generation with pinned constraints **and invertible density morphs**;
2. perceptual/cyclic rhythm similarity metrics (edit / directed-swap / Hamming) for resolution remapping and Mutate bounds;
3. parametric/generative systems outside music where local overrides survive procedural changes (CAD, procedural graphics, constraint editors);
4. radial direct-manipulation HCI, especially dense target selection and drag/rotate conflict;
5. probability visualization at small sizes;
6. whole-object performance transforms that preserve ring identity;
7. Euclidean↔cluster continuum with unit-step morphs (library oracles: `euclidean-rhythms`, `total-serialism` fastEuclid).

See also `CONTROL_SYSTEM_RESEARCH.md` (2026-08-22): diagnosis of continuous-control dead zones and a proposed split between continuous phase transforms vs accumulator-based structural morphs (Busy/Groove), informed by T-1 Pulses/Rotate and Euclidean↔cluster unit-step interpolation experiments.
