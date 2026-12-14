# BEYOND THE CODE — The Story of Saicharan
## Reference Analysis & Clean Rebuild Blueprint

> **Status:** Planning & Architecture Only (No application files modified)  
> **Project Title:** `BEYOND THE CODE — The Story of Saicharan`  
> **Primary Visual References:**  
> - Reference Video: [`public/WhatsApp Video 2026-12-13 at 2.56.19 PM.mp4`](public/WhatsApp%20Video%202026-12-13%20at%202.56.19%20PM.mp4)  
> - Primary Particle Portrait Reference: [`public/portrait.webp`](public/portrait.webp)  
> - Baseline Comparison Capture: [`verification/portrait-comparison.png`](verification/portrait-comparison.png)

---

## 1. Reference Video Breakdown

**Source Inspected:** `public/WhatsApp Video 2026-12-13 at 2.56.19 PM.mp4` (~61 seconds observed, `00:00` to `01:01`).

The reference video demonstrates how a single continuous particle system can carry an autobiographical narrative without hard cuts. Below is the structural breakdown of its visual choreography, stripped of its original branding, color palette, UI chrome, and captions.

### 1.1 Chronological Sequence & Visual Mechanics

| Timestamp | Visual Phase | Observed Mechanics, Composition & Camera Behavior |
| :--- | :--- | :--- |
| **`00:00 – 00:01`** | **Opening Darkness & First Particles** | Begins in near-black void. Faint, sparse particles fade in at frame center, sketching rough cranial and shoulder planes before density builds. |
| **`00:01 – 00:08`** | **Human-Like Particle Formation** | Particles tighten into a recognizable 3D-feeling human bust (head and shoulders), centered in frame. Denser, brighter clusters define the forehead, cheekbones, nose bridge, and shoulders, while sparse edge particles drift softly. Subtle slow yaw/breathing keeps the bust alive. |
| **`00:08 – 00:18`** | **Transformation into Brain Structure** | Around `00:08–00:09`, shoulder and lower-torso particles dissolve outward/upward while cranial particles compress and sweep upward-left into a side-profile brain silhouette (`00:09–00:10`), then glide back toward center (`00:11–00:18`). Internal density forms cortical folds, glowing synaptic hotspots, and soft outward filaments. |
| **`00:18 – 00:26`** | **Particle Dispersion & Proto-Nodes** | At `00:19`, the brain structure releases radially into 3D space. Particles scatter across the full viewport before swirling into a central luminous core with an orbiting ring (`00:20–00:25`), while secondary hubs (lower-left orbital ring, upper-right geometric node) emerge along dotted trajectory lines as camera perspective widens. |
| **`00:26 – 00:36`** | **Interconnected Network Formation** | Camera pushes into a crisp wireframe polyhedral/icosahedral node (`00:27–00:36`) anchored along a diagonal spine line with glowing satellite particles. Around `00:33–00:36`, a dense particle stream sweeps in from the right edge to bridge into the next macro layer. |
| **`00:36 – 00:47`** | **Constellation Expansion** | Camera pulls back (`00:37–00:40`) to reveal a multi-cluster constellation network: geometric wireframe nodes, concentric orbital rings (`00:42–00:47`), and glowing hubs linked by curved dotted particle trails with subtle depth parallax. |
| **`00:48 – 00:52`** | **Isolation to Final Spark** | The full constellation clears away (`00:48`), isolating a single luminous central spark floating in dark space (with a faint distant point in the upper right). |
| **`00:52 – 01:01`** | **Spark Re-Connection & Ending Transition** | At `00:53–00:59`, that single spark projects a dotted filament trail back into the constellation, which blooms back into a unified multi-cluster galaxy (`01:00–01:01`) and settles into the resting state. |

### 1.2 Pacing, Camera & Storytelling Takeaways
- **Pacing (~61s total):** Unhurried, contemplative rhythm. Roughly 8s establishing human identity, 10s on cognition, 18s transitioning from dispersion to structured nodes, 11s expanding into constellations, 5s stripping down to a single spark, and 9s resolving.
- **Camera Choreography:** Transitions are driven as much by camera scale shifts (intimate bust -> slight drift -> wide pull-back -> node close-up -> macro constellation pull-back -> tight isolation) as by particle morphing.
- **Storytelling Progression:** Identity -> Mind -> Exploration -> Systems/Connection -> Creation -> Singular Spark.
- **Explicit Exclusions:** Do **not** copy the reference video's warm gold/amber particle color, slate-blue background tint, top-left branding, bottom-center subtitles/captions, node labels, or ending prompt UI.

---

## 2. Particle Photograph Breakdown

**Primary Visual Reference:** `public/portrait.webp` (benchmarked against the current render in `verification/portrait-comparison.png`).

`public/portrait.webp` establishes the exact aesthetic standard for the entire rebuild:

1. **True Pure Black Background (`#000000`):** Zero navy/slate gradient, zero radial vignette halo, zero ambient fog, and zero CSS starfield dots. Negative space is absolute black.
2. **Monochromatic Silver-White Palette:** Strictly achromatic luminance—ranging from crisp `#FFFFFF` highlights to neutral silver-gray midtones (`#B8BCC4`, `#6E737B`) and `#000000` shadows. Zero blue, gold, or chromatic tint.
3. **High-Density Facial & Hair Fidelity:** Extremely high particle density resolves fine anatomical contours: iris/pupil catchlights, eyelids, nose bridge, lips, mustache/stubble texture, ears, and layered curly hair, as well as the subtle pattern on the shirt collar.
4. **Fine Interconnected Filament Structures:** Along the curly hair strands, ear rims, jacket collar, and shoulders, particles align along crisp luminous threads and rim-light ridges rather than appearing as uniform random stippling.
5. **Subtle 3D Depth & Rim Separation:** Strong silver-white rim lighting traces the crown of the hair, outer ears, and collar/shoulder silhouettes, separating the subject cleanly from the black void while interior facial planes step smoothly in depth and brightness.
6. **Natural Escaping Silhouette Particles:** Sparse micro-particles drift gently off the hair crown, collar ridges, and shoulders into the surrounding darkness, giving organic edge softness without blurring facial detail.
7. **Controlled Highlights (No Excessive Bloom):** Bright rim highlights remain razor-sharp and localized. There is no washed-out Gaussian bloom or additive blow-out obscuring facial planes.

### Gap Observed in Current Render (`verification/portrait-comparison.png`)
- Current render sits on a blue radial gradient with CSS star dots instead of `#000000`.
- Shader tints particles icy blue (`vec4(0.85, 0.91, 1.0, ...)`).
- At 41,000 particles (18,000 on mobile), the portrait looks stippled/grainy, losing eye catchlights, hair curl filaments, and crisp collar detail, while additive blending slightly washes out brighter facial planes.

---

## 3. Final Visual Design Rules

All six cinematic scenes **must** strictly enforce the following non-negotiable rules:

- **Background:** Pure black (`#000000`) at all times.
- **Particle Color:** Strictly monochromatic silver-white (achromatic neutral luminance steps from dim silver-gray to crisp pure white).
- **Forbidden Colors:** No gold, yellow, orange, blue, purple, cyan, or multicolored particles anywhere in the experience.
- **Forbidden Background Treatments:** No radial/linear gradients, no vignette halos, no noise textures, and no CSS/canvas decorative starfields.
- **Forbidden In-Scene Typography & UI:** No visible text, captions, subtitles, headings, logos, labels, `"FIG. 01"` captions, or HUD elements inside the cinematic scenes.
- **Forbidden Geometry:** No unrelated illustrations, solid 3D meshes, or stock floating-dot presets.
- **Pure Particle Storytelling:** Every transition, emotion, and spatial cue must be communicated solely through particle density, luminance, velocity, filament connectivity, and camera movement.

*(Note: Any portfolio navigation or post-intro interactive UI—if introduced in a future phase—must exist outside/after the 6-scene cinematic sequence so the cinematic canvas remains 100% pure.)*

---

## 4. Six-Scene Storyboard

**Total Estimated Runtime:** ~60 seconds (`00:00` – `01:00`), designed for a deep British English voiceover paced conversationally with deliberate breathing room between lines.

> **Narration Architecture Rule:** Narration audio and cue timings live in a standalone configuration/audio layer (`config/narration.ts`), completely decoupled from the WebGL particle renderer. **No captions or text are rendered inside the cinematic scenes.**

### Scene 1 — Emergence (`00:00 – 00:10`, ~10s)
- **Starting State:** Absolute `#000000` black void (`0.0s – 0.6s`). A faint cluster of silver-white particles ignites along the outer rim contour (hair crown and collar ridge).
- **Ending State:** Full high-density silver-white portrait of Saicharan matching `public/portrait.webp`—crisp eyes, facial contours, curly hair filaments, jacket collar, and subtle escaping silhouette micro-particles.
- **Particle Behavior:** Particles materialize in luminance tiers—rim highlights and key facial landmarks condense first (`0.6s – 4.0s`), followed by fine midtone facial planes and hair curl filaments (`3.0s – 6.5s`). Once formed (`6.5s – 10.0s`), particles hold anatomical fidelity with near-zero micro-drift (`~0.002` units) and gentle escaping rim motes.
- **Camera Behavior:** Centered front-facing perspective (`FOV ~40°`), starting slightly wide and executing a very slow, subtle push-in (`z: 4.8 -> 4.35`) with subtle ±2° micro-parallax/breathing.
- **Transition to Scene 2:** Lower shoulder and collar particles begin unbinding and drifting upward while facial particles soften their contrast and lift toward the cranial volume.
- **Narration Placement:** `00:02.5 – 00:08.5` (after visual emergence begins). Theme: quiet self-introduction—presence before titles or code. Conversational pause from `00:08.5 – 00:10.5` as the portrait unbinds.

### Scene 2 — The Mind (`00:10 – 00:20`, ~10s)
- **Starting State:** Unbinding portrait bust; shoulders dissolve while cranial/facial particles rise and compress.
- **Ending State:** A detailed 3D volumetric silver-white brain formation—clearly readable silhouette with folded cortical ridges (gyri/sulci density gradients), luminous internal neural pathways/filaments, and pulsing synaptic clusters.
- **Particle Behavior:** Particles stream along curved 3D curl-noise arcs from portrait coordinates into cortical folds (`10.0s – 14.0s`). Once settled (`14.0s – 20.0s`), fine internal filament lines link dense synaptic hubs, pulsing softly in monochromatic silver-white waves like firing thought cascades.
- **Camera Behavior:** Smooth orbital glide (~18°–25° yaw toward a 3/4-profile angle to showcase the brain's silhouette and cortical depth) with gentle vertical framing lift.
- **Transition to Scene 3:** Internal synaptic pulses accelerate slightly (`18.8s – 20.0s`), building radial outward pressure before releasing into space.
- **Narration Placement:** `00:12.0 – 00:18.5`. Theme: shifting from surface identity to curiosity, pattern-seeking, and how ideas form before a single line is written.

### Scene 3 — Exploration (`00:20 – 00:29`, ~9s)
- **Starting State:** Pressurized 3D brain formation at the brink of release.
- **Ending State:** Wide 3D spatial field of drifting silver-white particle currents, depth-layered motes, and early proto-clusters beginning to orbit invisible attractors.
- **Particle Behavior:** Controlled outward radial burst (`20.0s – 22.5s`)—not a chaotic confetti explosion, but sleek laminar streams and curl-noise ribbons sweeping into foreground and background depth. Larger/softer out-of-focus foreground motes drift past the lens while sharp distant clusters coalesce (`25.0s – 29.0s`).
- **Camera Behavior:** Smooth dolly pull-back (`z: 4.3 -> 6.8`) with a slow banking drift, giving genuine 3D spatial scale and parallax across depth layers.
- **Transition to Scene 4:** Curl-noise turbulence dampens; scattered particles feel gravitational pull toward discrete anchor hubs, aligning along curved trajectory streams.
- **Narration Placement:** `00:21.5 – 00:27.5`. Theme: stepping out into the unknown—experimenting, breaking problems apart, and exploring across disciplines.

### Scene 4 — Connection (`00:29 – 00:39`, ~10s)
- **Starting State:** Dispersed 3D particle streams converging toward scattered proto-hubs.
- **Ending State:** An intricate, multi-layered 3D network of silver-white focal nodes, geometric polyhedral/orbital cores, and crisp interconnected filament bridges spanning the frame.
- **Particle Behavior:** Particles lock onto primary hub nodes and stream along connecting edges as traveling silver-white pulses. Fine `lineSegments` / filament threads fade in strictly along true node-to-node topology (`31.0s – 36.0s`), creating structural tension and clarity without glowing neon blur.
- **Camera Behavior:** Intimate glide/push-in past a foreground geometric hub (`29.0s – 34.0s`), then smooth lateral pan along a primary filament bridge (`34.0s – 39.0s`) revealing deeper interconnected layers behind it.
- **Transition to Scene 5:** The local network spine zooms outward, revealing that this intricate cluster is one module within a much larger macro architecture.
- **Narration Placement:** `00:30.5 – 00:37.5`. Theme: disparate ideas and technologies locking together—turning isolated experiments into cohesive systems.

### Scene 5 — Creation (`00:39 – 00:51`, ~12s)
- **Starting State:** Close-range view of a dense interconnected network cluster.
- **Ending State:** A grand, balanced architecture of interconnected constellations—each major constellation cluster representing a distinct pillar of Saicharan's projects and achievements, linked by luminous silver-white trajectories and surrounded by fine orbital micro-particles.
- **Particle Behavior:** Network nodes expand and stratify into 5–7 distinct constellation clusters arranged in 3D depth (varying scale, ring/polyhedral sub-structures, and dense star-like cores). Subtle directional particle pulses travel along inter-constellation arcs, illustrating active creation and shared lineage across works.
- **Camera Behavior:** Wide cinematic pull-back (`z: 5.5 -> 9.2`) with slow, stately orbital rotation (~10° total), framing the entire constellation architecture cleanly inside `#000000` space.
- **Transition to Scene 6:** Outer constellation clusters gradually dim and dissolve into fine trailing mist (`49.5s – 51.0s`), drawing all remaining energy inward toward a single focal point.
- **Narration Placement:** `00:40.5 – 00:48.5`. Theme: the body of work—systems, products, and ideas brought to life, each constellation a chapter built with intent.

### Scene 6 — The Next Spark (`00:51 – 01:00`, ~9s)
- **Starting State:** Dissolving macro constellations streaming inward into silence.
- **Ending State:** Pure `#000000` darkness holding one singular, crisp, luminous silver-white particle in the center—quietly breathing, ready for what comes next (with an optional subtle micro-halo of 3–5 ultra-faint embers before settling to the single pure spark).
- **Particle Behavior:** 99.9% of particles either spiral inward into the central singularity or fade cleanly to zero alpha (`51.0s – 55.5s`). From `55.5s – 60.0s`, one hero particle remains—sharp core, controlled silver-white radiance, subtle slow harmonic pulse.
- **Camera Behavior:** Slow, steady push-in toward the singular remaining spark (`z: 9.2 -> 5.0`), coming to complete stillness by `58.5s`.
- **Transition / Post-Scene State:** Holds cleanly on the single luminous spark in `#000000` darkness. *(Any external portfolio continuation or replay trigger sits outside the cinematic scene loop.)*
- **Narration Placement:** `00:52.5 – 00:58.0` (measured, unhurried closing line with a quiet pause on the final particle from `00:58.0 – 01:00.0`). Theme: everything built so far is only the beginning—looking forward to the next spark.

---

## 5. Technical Inspection of Existing Project

### 5.1 Stack & Current Baseline
- **Framework:** Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript `6.0.3`, Tailwind CSS `4.3.5` ([`package.json`](package.json)).
- **3D / Animation / Icons:** `three` `0.187.0`, `@react-three/fiber` `9.8.2`, `@react-three/drei` `10.7.9`, `framer-motion` `15.0.2`, `lucide-react` `1.91.0`.
- **Checks:** `npm run typecheck` (`tsc --noEmit`) and `npm run lint` (`eslint .`) currently exit with code `0`.

### 5.2 Existing Implementation Audit

| Area | Current Implementation | Identified Problems & Unnecessary Complexity |
| :--- | :--- | :--- |
| **Scene Container & Chrome** | [`components/CinematicScene.tsx`](components/CinematicScene.tsx), [`app/globals.css`](app/globals.css), [`components/OpeningTypography.tsx`](components/OpeningTypography.tsx), [`components/StoryEntryButton.tsx`](components/StoryEntryButton.tsx) | Split-screen hero layout (`hero-copy` left, `.art` circle at `left: 69%`), blue radial gradient (`.cinema`), CSS `.stars` dot grid, `"FIG. 01 — PARTICLE STUDY"` caption, header/footer HUD, and scene title overlays directly violate the pure-black, text-free cinematic identity. |
| **Timeline & Animation Loop** | [`lib/timeline.ts`](lib/timeline.ts), [`components/CinematicScene.tsx`](components/CinematicScene.tsx) | Hardcoded to 4 phases over 12s (`starts = [0, 2.3, 5.8, 10]`). Runs a React `requestAnimationFrame` loop (`2.5x` speed when `!guided`) competing with R3F's `useFrame` loop, and includes `phase` in the `useEffect` dependency array—tearing down and recreating the RAF listener on every phase change. |
| **WebGL / Three.js Particle Shader** | [`components/ParticleField.tsx`](components/ParticleField.tsx) | Uses `OrthographicCamera` (flattens 3D perspective/dolly depth). Hardcoded 2-transition vertex shader (`gather` & `release` `smoothstep` curves between `position`, `identity`, and `destination`). Fragment shader tints particles blue (`vec4(0.85, 0.91, 1.0, ...)`). Static cap of `41000` desktop / `18000` compact (`<500px`) is too sparse for `portrait.webp` fidelity. `frameloop={props.playing ? "always" : "demand"}` lacks manual `invalidate()` on seek when paused. `powerPreference: "low-power"` throttles desktop GPUs. |
| **Network Lines** | [`components/ParticleNetwork.tsx`](components/ParticleNetwork.tsx) | Only links the first `220` particles (`network.subarray(0, 660)`) using an `O(N^2)` pairwise distance loop at initialization, renders flat blue-tinted `lineSegments` (`vec4(0.68, 0.8, 0.96, ...)`) tied to `seconds >= 7.8`, with no curvature, depth attenuation, or multi-scene support. |
| **Portrait Sampling & Formations** | [`lib/portrait.ts`](lib/portrait.ts), [`components/ParticlePortrait.tsx`](components/ParticlePortrait.tsx), [`lib/particles.ts`](lib/particles.ts) | `ParticlePortrait` decodes and downscales `portrait.webp` (`<= 920px`) on the main thread at runtime and runs `samplePortrait` synchronously, causing startup main-thread work and re-running on resize across the `500px` threshold. `40`-strip `spatialOrder` sorting creates horizontal banding during morphs. `z` depth is purely luminance-based (`0.49 * sqrt(broad)`), causing bright cheeks/nose to protrude unnaturally relative to dark hair. `createFormation` generates an unrelated mathematical torus/rib cloud. |
| **SSR Still Fallback** | [`components/ParticleStill.tsx`](components/ParticleStill.tsx) | Generates a `19,000`-point inline `<svg>` of 6 `<path>` strings on the server (`createFormation(19000)`), bloating SSR HTML with a torus shape unrelated to the pure-black opening. |
| **Mobile & Reduced Motion** | [`components/CinematicScene.tsx`](components/CinematicScene.tsx), [`app/globals.css`](app/globals.css) | Mobile simply halves particle count (`18000`) and shifts `.art` to `top: -8px; left: 65%`, degrading portrait legibility. Reduced-motion disables WebGL entirely (`{motion && ...}`) and jumps to `phase = 3`, hiding the story instead of presenting static clean keyframes. |

---

## 6. Rebuild Architecture Proposal

A clean, modular architecture separating **data/choreography**, **deterministic formation generation**, **GPU rendering**, and **narration audio**.

### 6.1 Proposed Directory Structure
```text
src / app (Next.js App Router)
├── app/
│   ├── layout.tsx               # Pure #000000 body, metadata
│   ├── page.tsx                 # Full-bleed cinematic stage entry
│   └── globals.css              # Minimal #000000 reset & accessibility styles
├── config/
│   ├── scenes.ts                # 6-scene declarative timeline, camera & motion curves
│   └── narration.ts             # Decoupled audio tracks, cue timestamps & SR transcripts
├── engine/
│   ├── formations/
│   │   ├── types.ts             # Formation & FilamentTopology contracts
│   │   ├── prng.ts              # Deterministic seeded PRNG (Mulberry32) + 3D noise
│   │   ├── portraitSampler.ts   # Multi-scale edge/ridge + hair-filament sampler (offline/worker)
│   │   ├── brainBuilder.ts      # Cortical gyri/sulci volumetric & synaptic cluster generator
│   │   ├── networkBuilder.ts    # Spatial hub + k-NN filament topology generator
│   │   ├── constellationBuilder.ts # Multi-cluster project constellation generator
│   │   └── sparkBuilder.ts      # Singularity collapse & final hero particle state
│   ├── TimelineController.ts    # Single authoritative clock + audio sync & seek events
│   └── deviceTier.ts            # GPU/viewport tiering (High/Medium/Low) & WebGL probe
├── components/
│   ├── CinematicStage.tsx       # Full-bleed #000000 stage, WebGL boundary, fallback host
│   ├── ParticleCanvas.tsx       # R3F PerspectiveCamera + single useFrame loop
│   ├── ParticleCloud.tsx        # Custom ShaderMaterial (morphing, curl arc, silver-white)
│   ├── FilamentLayer.tsx        # GPU-synced silver-white structural/constellation filaments
│   ├── NarrationPlayer.tsx      # Headless Web Audio / <audio> sync (zero visual overlays)
│   └── Canvas2DFallback.tsx     # Graceful #000000 silver-white fallback if WebGL fails
└── public/
    ├── portrait.webp
    ├── formations/              # Precomputed binary/JSON portrait formation assets
    └── audio/                   # Deep British English narration stems (per-scene or master)
```

### 6.2 Core Technical Priorities

1. **GPU-Accelerated Silver-White Rendering (`ParticleCloud.tsx` & `FilamentLayer.tsx`):**
   - Switch to `PerspectiveCamera` (`fov: 40`, `near: 0.1`, `far: 50`) so camera push-ins, pull-backs, and depth layers exhibit true 3D parallax.
   - **Particle Budget & Adaptive Point Compensation:**
     - **Desktop High:** `140,000 – 160,000` particles
     - **Mid / Laptop:** `90,000 – 110,000` particles
     - **Mobile / Low-Power:** `45,000 – 65,000` particles
     - Fragment/vertex shader compensates `gl_PointSize` using `dpr` and viewport height so portrait density looks crisp across devices without excessive overlap.
   - **Controlled Monochromatic Shading:** Fragment shader computes a tight high-intensity core + subtle soft shoulder (`exp(-r*r * k)`) in pure silver-white `vec3(luminance)` with tone-mapped/capped alpha accumulation (`NormalBlending` or premultiplied alpha with clamped intensity) to eliminate additive blow-out on dense facial areas and collar edges.

2. **Reusable Formation Contract & Precomputed Portrait (`engine/formations/`):**
   - Unified `FormationData`:
     - `positions: Float32Array` (`N * 3`)
     - `meta: Float32Array` (`N * 4`: `[luminance, sizeScale, clusterRole, seed]`)
     - `filaments?: Uint32Array` (paired node indices for Scene 1–2 micro-filaments and Scene 4–5 network/constellation edges)
   - **Portrait Fidelity Upgrade:** Precompute the portrait point cloud (via a build-time/CLI generator script from `public/portrait.webp`) using full native resolution, combining:
     - Multi-scale ridge detection (hair curls, eyelashes, collar seams, rim contour).
     - Luminance-weighted stratified sampling so midtone facial planes stay smooth while rim highlights stay razor-sharp.
     - True anatomical depth estimation (ellipsoidal head/shoulder depth prior blended with local ridge relief) rather than raw luminance-as-Z.
   - Load precomputed `.bin` buffers cleanly (`fetch` + `ArrayBuffer` zero-copy typed views), or fall back to a Web Worker so the main thread never freezes.

3. **Smooth Particle-to-Particle Morphing:**
   - **Active-Pair Attribute Binding:** At any timestamp `t`, `TimelineController` resolves the active `(sceneA, sceneB, progress)`. Only two formation buffers (`aFromPos`/`aFromMeta` and `aToPos`/`aToMeta`) are bound to the GPU geometry, swapping references only at scene boundaries (zero per-frame CPU buffer uploads, zero WebGL1/Safari texture-float compatibility pitfalls).
   - **Organic 3D Curl-Noise Trajectories:** Vertex shader computes per-particle staggered progress (`smoothstep(delay, delay + span, progress)`) driven by deterministic `seed`, plus a bell-curved 3D curl-noise offset (`sin(localT * PI)`) so morphs flow through 3D space rather than sliding along flat straight lines.
   - **3D Morton-Code Spatial Ordering:** Sort formation indices via 3D Morton (Z-order) curves + luminance-band stratification before export so adjacent indices travel coherent, non-crossing 3D paths without horizontal strip banding.

4. **Deterministic Positioning & Single Authoritative Clock:**
   - All procedural formations (`brainBuilder`, `networkBuilder`, `constellationBuilder`) use seeded Mulberry32 PRNG—guaranteeing reproducible visuals across reloads and automated Playwright/screenshot checks.
   - `TimelineController` lives outside React state for frame-by-frame time (`clockSeconds`), notifying React only on coarse scene-index changes (`0..5`), eliminating competing RAF loops and `useEffect` re-subscriptions.

5. **Decoupled Scene & Narration Architecture:**
   - `config/scenes.ts` controls visuals purely via data (start time, duration, formation ID, camera keyframes, curl turbulence amplitude, filament opacity).
   - `config/narration.ts` maps scene IDs and time offsets to British English narration audio clips/stems and ARIA/screen-reader transcripts. Audio playback syncs to `TimelineController` (supporting play/pause, seek, and graceful muted/autoplay handling if browser blocks unmuted audio prior to interaction).

6. **Graceful WebGL Fallback & Reduced Motion:**
   - **WebGL Fallback (`Canvas2DFallback.tsx`):** If WebGL2/WebGL1 creation fails or `webglcontextlost` is unrecoverable, render a lightweight deterministic Canvas2D silver-white particle projection on `#000000` (using a ~6,000-particle stride over the same precomputed formation arrays).
   - **Reduced Motion (`prefers-reduced-motion: reduce`):** Keep the `#000000` visual stage and silver-white formations active, disable continuous curl-noise drift/camera orbit, and transition between static keyframe formations via gentle opacity crossfades (or step navigation), keeping narration audio intact.

---

## 7. Existing Code Reuse vs. Replacement Matrix

### 7.1 Worth Reusing (Refactored)
| Existing File / Symbol | What to Keep | How It Evolves |
| :--- | :--- | :--- |
| [`lib/particles.ts`](lib/particles.ts) (`randomSource`) | Deterministic LCG PRNG concept | Upgrade to Mulberry32 in `engine/formations/prng.ts` for stronger 3D distribution. |
| [`lib/portrait.ts`](lib/portrait.ts) (`samplePortrait`) | Integral-image + ridge-detection + rim-dispersion math | Move into offline/worker `portraitSampler.ts`; add Morton-code sorting, anatomical depth prior, and higher particle counts (`150k`). |
| [`components/ParticleField.tsx`](components/ParticleField.tsx) (`WebGLBoundary`, `webglcontextlost` listeners) | Error boundary and context-loss resilience pattern | Port into `CinematicStage.tsx` / `ParticleCanvas.tsx` with automatic Canvas2D fallback activation. |
| [`components/CinematicScene.tsx`](components/CinematicScene.tsx) (`matchMedia` reduced-motion listener) | Clean reduced-motion subscription pattern | Adapt to drive static keyframe mode instead of hiding the story. |
| [`package.json`](package.json), [`tsconfig.json`](tsconfig.json), [`app/layout.tsx`](app/layout.tsx) | Next.js 16 + React 19 + R3F + Three.js + TS config | Retain core stack; update `layout.tsx` background/metadata for pure `#000000`. |

### 7.2 Should Be Replaced
| Existing File | Reason for Replacement |
| :--- | :--- |
| [`app/globals.css`](app/globals.css) | Contains blue radial gradients, `.stars` background, split-screen `.art` layout, and HUD/typography styles that conflict with the pure `#000000` visual rules. |
| [`components/CinematicScene.tsx`](components/CinematicScene.tsx) | Couples 4-scene 12s playback with header/footer/dialog UI, inline scene titles, and a competing RAF loop with a `phase` dependency bug. |
| [`components/OpeningTypography.tsx`](components/OpeningTypography.tsx) & [`components/StoryEntryButton.tsx`](components/StoryEntryButton.tsx) | Embed visible typography and CTA buttons inside the opening stage; prohibited inside the 6 cinematic scenes. |
| [`components/ParticleStill.tsx`](components/ParticleStill.tsx) | Outputs a 19,000-node inline SVG of a mathematical torus on SSR; wrong visual subject and heavy HTML payload. |
| [`components/ParticleField.tsx`](components/ParticleField.tsx) | Orthographic 2-target blue-tinted shader capped at 41k particles cannot support 6-scene perspective morphing or `portrait.webp` fidelity. |
| [`components/ParticleNetwork.tsx`](components/ParticleNetwork.tsx) | Static 220-node `O(N^2)` blue `lineSegments` tied to `seconds >= 7.8`; replace with GPU-synced silver-white `FilamentLayer`. |
| [`components/ParticlePortrait.tsx`](components/ParticlePortrait.tsx) | Blocks main thread with runtime image decoding/sampling and recreates buffers reactively on resize. |
| [`lib/timeline.ts`](lib/timeline.ts) & `createFormation` in [`lib/particles.ts`](lib/particles.ts) | 4-scene 12s timeline and torus rib formation are superseded by the 6-scene storyboard and dedicated formation builders. |

---

## 8. Performance & Testing Strategy

### 8.1 Performance Targets
- **Frame Rate:** Locked `60 FPS` on modern desktop GPUs; steady `>= 45–60 FPS` on mid-tier mobile (`30 FPS` floor with automatic tier downscale if frame time exceeds `22 ms` over a 30-frame rolling window).
- **Startup / TTI:** Zero main-thread portrait sampling during page load via precomputed binary formation assets (`public/formations/*.bin`), targeting `< 150 ms` JS initialization and immediate first-frame fade-in from `#000000`.
- **Memory Budget:** Keep GPU geometry footprint under `~35 MB` on desktop (2 bound formation buffers of `150k` × 7 floats ≈ `8.4 MB` active + cached `ArrayBuffer`s in system RAM). Dispose unused Three.js geometries/materials cleanly on unmount.
- **Draw Calls:** Maximum `2` WebGL draw calls during normal playback (`1` `<points>` cloud + `1` `<lineSegments>` filament layer).

### 8.2 Testing & Verification Plan
1. **Unit Tests (Vitest / Node test runner):**
   - Verify deterministic PRNG and all 6 formation builders produce exact byte-identical `Float32Array` outputs for fixed seeds, zero `NaN`/`Infinity` values, and expected bounding volumes.
   - Verify `TimelineController` scene boundaries, seeking (`0s -> 60s`), clamping, and narration cue alignment.
2. **Static & Build Checks:**
   - `npm run typecheck` (`tsc --noEmit`), `npm run lint`, and `npm run build` clean with zero warnings/errors.
3. **Visual Regression & Pixel Compliance (Playwright + Headless Chromium with SwiftShader/WebGL):**
   - Capture keyframes across all 6 scenes (`t = 5s, 15s, 24s, 34s, 45s, 57s`).
   - **Automated Color-Rule Audit:** Sample rendered PNG pixel buffers to assert `#000000` background dominance and strict achromaticity (`max(|R-G|, |G-B|, |R-B|) <= threshold`), guaranteeing zero blue/gold/colored pixels.
   - **Portrait Parity Audit:** Side-by-side comparison of Scene 1 (`t = 7s`) against `public/portrait.webp`.
   - **Mobile & Reduced-Motion Checks:** Verify `390x844` mobile viewport framing, `prefers-reduced-motion: reduce` static keyframe behavior, and WebGL failure fallback (`Canvas2DFallback`).

---

## 9. Phased Implementation Plan

1. **Phase 1 — Foundation & Deterministic Formation Pipeline**
   - Implement `prng.ts`, `portraitSampler.ts` (offline precomputation CLI generating `public/formations/portrait.bin` from `portrait.webp` + Morton ordering), and procedural builders (`brainBuilder.ts`, `networkBuilder.ts`, `constellationBuilder.ts`, `sparkBuilder.ts`).
   - Add unit tests confirming determinism, bounds, and zero `NaN`s.
2. **Phase 2 — Core GPU Particle & Filament Engine**
   - Build `ParticleCanvas.tsx`, `ParticleCloud.tsx` (custom silver-white GLSL shaders with 3D curl-noise morphing and controlled luminance), and `FilamentLayer.tsx`.
   - Tune Scene 1 portrait rendering visually against `public/portrait.webp` until facial contours, hair curls, collar rim, and escaping motes match target quality.
3. **Phase 3 — 6-Scene Choreography & Camera Timeline**
   - Author `config/scenes.ts` and `TimelineController.ts` with smooth camera keyframes and morph curves across all 6 scenes (`00:00 – 01:00`).
4. **Phase 4 — Decoupled Narration & Audio Synchronization**
   - Author `config/narration.ts` and `NarrationPlayer.tsx` synced to `TimelineController`, supporting British English voiceover stems, user-gesture audio unlock, and clean mute/seek sync without rendering any in-scene text.
5. **Phase 5 — Mobile Tiering, Fallbacks & Accessibility**
   - Integrate `deviceTier.ts`, `Canvas2DFallback.tsx`, and `prefers-reduced-motion: reduce` static keyframe stepping.
6. **Phase 6 — Verification & Performance Polish**
   - Run automated pixel-achromaticity, Playwright multi-scene visual checks, mobile frame-time profiling, `typecheck`, `lint`, and production `next build`.
