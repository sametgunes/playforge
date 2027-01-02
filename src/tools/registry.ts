import type { ToolMeta } from "./types";

/**
 * ────────────────────────────────────────────────────────────────────────
 *  TOOL REGISTRY (metadata only — fully serializable)
 *
 *  Every game/tool on the site is one entry in this array. These objects are
 *  passed from Server Components to Client Components, so they contain NO
 *  functions. The lazy component loader for each tool lives in loaders.ts,
 *  keyed by the same slug.
 *
 *  The autonomous daily generator (scripts/generate-daily-tool.mjs) appends
 *  new entries just above the insertion anchor near the bottom of the array.
 *  Do not remove that anchor comment — the generator searches for it.
 * ────────────────────────────────────────────────────────────────────────
 */
export const tools: ToolMeta[] = [
  {
    slug: "reaction-cps-test",
    title: "Reaction Time & CPS Test",
    description:
      "Measure your reflexes in milliseconds, then see how many clicks per second you can smash out.",
    category: "Reflex",
    tags: ["reaction time", "cps test", "click speed", "reflex"],
    emoji: "⚡",
    createdAt: "2026-11-30",
    featured: true,
    article: `## How to play
Reaction & CPS Test is really two quick challenges in one. In **Reaction** mode, wait for the screen to turn green, then click as fast as humanly possible. The game shows your response time in milliseconds — anything under 250ms is genuinely fast. If you click while the screen is still red, you jumped the gun and have to try again.

Switch to **Click Speed (CPS)** mode to find out how many times you can click in five seconds. Your clicks-per-second score appears the moment the timer ends. Gamers use this to benchmark their mouse-clicking stamina for titles like Minecraft PvP.

## Why reaction time matters
Human reaction time is the gap between a stimulus appearing and your body responding to it. The average person sits somewhere between 200 and 280 milliseconds for a simple visual cue. Esports pros, fighter pilots and sprinters all train to shave that number down. Testing yourself repeatedly is a fun way to see your own baseline — and to watch it improve as you warm up.

## Tips to get a better score
- Rest your finger lightly on the mouse button so you don't waste travel time.
- Don't anticipate: if you guess when green is coming you'll misfire on red.
- Take the test a few times; your first attempt is almost never your best.
- For CPS, try the "jitter" technique — tensing your forearm to vibrate your finger rapidly.

Your personal bests are saved on your device, and you can share your scores with one tap to challenge your friends.`,
    faqs: [
      {
        q: "What is a good reaction time?",
        a: "For a simple visual click test, anything between 200 and 250 milliseconds is considered fast. The global average is roughly 250–280ms. Under 180ms is exceptional and usually only seen in trained esports players.",
      },
      {
        q: "What is CPS (clicks per second)?",
        a: "CPS measures how many times you can click a mouse button in one second. A casual clicker manages around 6–8 CPS, while players using techniques like jitter or butterfly clicking can exceed 12 CPS.",
      },
      {
        q: "Is this reaction test accurate?",
        a: "The timer uses your browser's high-resolution performance clock, so it is accurate to within a few milliseconds. Your actual result also depends on your display's refresh rate and input lag.",
      },
      {
        q: "Are my scores saved?",
        a: "Yes. Your best reaction time and best CPS are stored locally in your browser, so they persist between visits. Nothing is uploaded to a server.",
      },
    ],
  },
  {
    slug: "neon-memory-matrix",
    title: "Neon Memory Matrix",
    description:
      "Watch the glowing pattern, then repeat it back. Each round adds one more step — how far can you go?",
    category: "Brain",
    tags: ["memory game", "brain training", "sequence", "concentration"],
    emoji: "🧠",
    createdAt: "2026-11-30",
    featured: true,
    article: `## How to play
Neon Memory Matrix is a modern take on the classic "repeat the sequence" memory game. Press **Start** and watch carefully as tiles light up one after another, each with its own musical tone. When the pattern finishes, tap the tiles back in the exact same order.

Clear a round and the game adds one more tile to the sequence, getting faster and harder as you climb. One wrong tap ends the run. Your highest level is saved automatically so you always have a target to beat.

## Train your working memory
This style of game exercises your **working memory** — the mental scratchpad you use to hold information for a few seconds while you act on it. The audio cues aren't just for fun: pairing a sound with each tile gives your brain a second channel to encode the pattern, a technique memory athletes call "multi-sensory encoding."

## Tips for a higher score
- Say the positions out loud or in your head ("top-left, centre, bottom-right…").
- Lean on the tones — many people find the melody easier to remember than the positions.
- Chunk the sequence into groups of three or four instead of memorising every tile individually.
- Stay relaxed. Stress narrows working-memory capacity, so a calm, steady pace beats panic-tapping.

Turn the sound on for the full experience — the Web Audio engine generates every note in real time, right in your browser.`,
    faqs: [
      {
        q: "How does Neon Memory Matrix work?",
        a: "The game shows you a growing sequence of glowing, musical tiles. After each pattern plays, you repeat it by tapping the tiles in order. Every correct round adds one more tile; a single mistake ends the game.",
      },
      {
        q: "Does it really improve memory?",
        a: "Sequence-repetition games give your working memory a short, focused workout and are a fun way to practise concentration. Like any brain game, consistency matters more than any single session.",
      },
      {
        q: "Why does it make sounds?",
        a: "Each tile plays a distinct tone generated live with the Web Audio API. The sounds add a second memory cue and make the game more immersive. You can mute them any time with the sound button.",
      },
      {
        q: "What is the highest level possible?",
        a: "There is no cap — the sequence keeps growing until you make a mistake. Most people plateau somewhere between levels 8 and 15, so breaking 20 is a serious achievement.",
      },
    ],
  },
  {
    slug: "image-compressor-webp",
    title: "Image Compressor & WebP Converter",
    description:
      "Shrink JPG, PNG and more — or convert to modern WebP — instantly and privately, right in your browser.",
    category: "Tool",
    tags: ["image compressor", "webp converter", "compress image", "resize"],
    emoji: "🗜️",
    createdAt: "2026-11-30",
    featured: true,
    article: `## How to use it
Drag one or more images onto the drop zone (or click to browse). Pick your **output format** — WebP gives the smallest files, JPEG is universally supported, and PNG keeps things lossless. Slide the **quality** control to balance size against sharpness, and optionally cap the **max width** to downscale huge photos. The tool processes every image at once and gives you a Download button for each, plus a running total of how much space you saved.

Because all the work happens with the HTML Canvas API **inside your browser**, your pictures are never uploaded anywhere. That makes this safe for screenshots, personal photos, client work and anything else you'd rather not send to a random server.

## Why convert to WebP?
WebP is a modern image format developed by Google that typically produces files 25–35% smaller than JPEG at the same visual quality, and far smaller than PNG for photos. Smaller images mean faster-loading web pages, better Core Web Vitals scores and lower bandwidth bills — which is why WebP is now supported by every major browser.

## Tips
- For photographs, **WebP at 75–85% quality** is the sweet spot — big savings, no visible loss.
- For logos, icons and screenshots with sharp edges or transparency, keep **PNG** or use WebP at high quality.
- Set a sensible **max width** (1600–1920px) before publishing to the web; most screens never need more.
- Processing happens on your device, so very large batches depend on your computer's speed and memory.

No watermarks, no sign-up, no file-size limits beyond what your browser can handle.`,
    faqs: [
      {
        q: "Are my images uploaded to a server?",
        a: "No. All compression and conversion happens entirely in your browser using the Canvas API. Your images never leave your device, which makes this tool completely private.",
      },
      {
        q: "What is WebP and should I use it?",
        a: "WebP is a modern image format from Google that is typically 25–35% smaller than JPEG at equivalent quality. It's supported by all current browsers and is an excellent choice for images on websites.",
      },
      {
        q: "Will compressing reduce image quality?",
        a: "Lossy formats (WebP and JPEG) trade a little quality for much smaller files. At 75–85% quality the difference is usually invisible. Choose PNG if you need perfectly lossless output.",
      },
      {
        q: "Is there a file size or batch limit?",
        a: "There's no artificial limit. You can compress many images at once; the only real constraint is your device's available memory and processing speed.",
      },
    ],
  },
    {
    slug: "cell-cluster-lab",
    title: "Cell Cluster Lab",
    description: "Arrange responsive cellular nodes in platonic space to maintain optimal stability and trigger emergent behaviors!",
    category: "Puzzle",
    tags: ["strategy","cellular","grid-puzzle","physics"],
    emoji: "🧬",
    createdAt: "2026-12-02",
    article: `## Welcome to Cell Cluster Lab

Dive into the microscopic realm of responsive biology and emergent design! In Cell Cluster Lab, your ultimate mission is to arrange various cellular nodes within a restricted geometric grid. Inspired by cutting-edge theories of morphogenesis and self-organizing organic matter, every node you place reacts to its neighbors, shifting states and generating energy.

## How to play

- Tap or click on the grid to place active cellular nodes.
- Each node type has unique connection properties and energy outputs.
- Balance your network before the instability timer runs out.
- Trigger cascading chain reactions to maximize your high score!

## Pro Tips for Maximum Stability

- Keep high-energy nodes spaced apart to prevent systemic overload.
- Create symmetrical clusters to boost stable emergent behavior bonuses.
- Plan your moves ahead and watch the real-time resonance meters!`,
    faqs: [
      { q: "What is the goal of Cell Cluster Lab?", a: "Place and connect cellular nodes on the grid to maximize energy generation and maintain cluster stability before time expires." },
      { q: "Are there different node types?", a: "Yes! Nodes range from stable anchors to volatile reactors that yield higher points but require careful spacing." },
      { q: "Can I play on mobile devices?", a: "Absolutely! The game fully supports touch interactions and scales cleanly to any screen size." },
      { q: "How is my final score calculated?", a: "Score is based on successful node placements, chain reactions triggered, and overall structural resonance." }
    ],
  },
    {
    slug: "quantum-wireguard-tunnel",
    title: "Quantum WireGuard Link",
    description: "Route packets through quantum-encrypted nodes before encryption keys collapse!",
    category: "Arcade",
    tags: ["reflex","arcade","crypto","puzzle"],
    emoji: "🛡️",
    createdAt: "2026-12-03",
    article: `## Secure the Future Internet with Quantum WireGuard Link

Welcome to Quantum WireGuard Link, a fast-paced arcade puzzle inspired by modern post-quantum cryptography challenges and next-gen tunneling protocols. As quantum computers loom on the horizon, our traditional tunnels are collapsing. Your mission is to route encrypted packets through safe quantum-resistant relay nodes before the stability meter hits zero.

This engaging mini-game tests your split-second decision-making and spatial awareness. Every successful route secures network traffic and boosts your score multiplier. But watch out—unstable nodes will corrupt your data streams instantly!

## How to Play

- Click or tap incoming data packets to route them to matching active quantum nodes.
- Match colors and symbols correctly before the countdown timer expires.
- Avoid corrupted nodes flashing red.
- Build streaks to activate hyper-secure quantum overdrive mode for massive points.

## Pro Tips for High Scores

- Stay calm as the packet frequency increases; rhythm is key to maintaining long streaks.
- Keep your peripheral vision sharp to spot failing nodes early.
- Practice daily to improve your reaction speed and reflexes!

Whether you are a networking enthusiast or just looking for a fun way to pass the time, Quantum WireGuard Link offers endless replayability and satisfying arcade action.`,
    faqs: [
      { q: "What is Quantum WireGuard Link?", a: "It is an arcade mini-game inspired by post-quantum cryptography and high-speed tunneling protocols." },
      { q: "How do I score points?", a: "Route incoming packets to matching quantum nodes quickly to maintain your streak and maximize score." },
      { q: "Is this tool free to play?", a: "Yes, it is entirely self-contained and free to play directly in your browser." },
      { q: "Does it require any downloads?", a: "No downloads or installations are needed; everything runs inside your modern web browser." }
    ],
  },
    {
    slug: "tensor-shift-puzzle",
    title: "Tensor Shift Puzzle",
    description: "Align multi-socket memory nodes and open-weight vectors before the quantum collapse!",
    category: "Puzzle",
    tags: ["tensor-puzzle","logic-game","memory-matrix"],
    emoji: "🧠",
    createdAt: "2026-12-04",
    article: `## Master the Tensor Shift Matrix

Welcome to Tensor Shift Puzzle, a high-octane logic challenge inspired by next-generation distributed computing architectures and multi-socket memory synchronization! Your goal is to align overlapping tensor nodes and weight vectors on a grid before the post-quantum timer runs out.

As models grow into hundreds of billions of parameters, efficient hardware topology mapping becomes paramount. In this engaging browser puzzle, every move you make ripples across connected registers, changing their states dynamically. Plan your sequence carefully to achieve total synchronization across all nodes.

## How to Play

- Click or tap on any grid cell to toggle its tensor state.
- Changing a cell also inverts the states of its adjacent neighbors (North, South, East, West).
- Successfully match all target states or clear the matrix to advance to higher complexity levels.
- Watch the countdown timer; speed and precision yield bonus score multipliers!

## Pro Tips for High Scores

- Center nodes have more neighbors, making them more disruptive. Tackle corner and edge nodes first to stabilize the outer perimeter.
- Look for symmetrical patterns in the target layout to reverse-engineer your solution steps.
- Keep calm under pressure—pre-calculating your final two moves prevents deadlocks.

Whether you are a seasoned systems architect or a casual puzzle enthusiast, Tensor Shift Puzzle offers a quick mental workout that tests your spatial reasoning and pattern recognition skills.`,
    faqs: [
      { q: "How do I win a level?", a: "You win by toggling all active nodes into alignment or clearing the grid depending on the active challenge mode before time runs out." },
      { q: "Why do adjacent cells change when I click one?", a: "This mechanics mimics distributed multi-socket memory updates where state changes propagate across connected bus channels." },
      { q: "Is this game mobile-friendly?", a: "Yes! The touch-optimized grid adapts smoothly to smartphones, tablets, and desktop browsers." },
      { q: "Does it require external downloads?", a: "No, Tensor Shift Puzzle runs 100% client-side directly in your browser with zero installation required." }
    ],
  },
    {
    slug: "lattice-vault-quantum-defense",
    title: "Lattice Vault: Quantum Defense",
    description: "Deflect invading quantum decryption beams away from your secure core in this fast-paced neon puzzle.",
    category: "Arcade",
    tags: ["cryptography","puzzle","arcade","cybersecurity"],
    emoji: "🛡️",
    createdAt: "2026-12-05",
    article: `## Protect the Post-Quantum Cryptographic Vault

As quantum computing advances, classical RSA and elliptic-curve cryptography face catastrophic failure against Shor's algorithm. Enter post-quantum lattice cryptography: geometric shields designed to scatter quantum intrusions across multidimensional space.

In **Lattice Vault**, you are the active defensive supervisor of a quantum-resistant cryptographic lattice. Hostile quantum probes enter from the perimeter, seeking to pierce your Central Key Core. By toggling lattice prisms across the field, you can guide and reflect these beams into protective corner dampeners before they breach your data.

## How to Play

- **Objective**: Prevent incoming quantum beams from colliding with the central vault core (center cell).
- **Toggle Prisms**: Tap or click any grid mirror to cycle its deflection angle (45° / 135°).
- **Corner Dampeners**: Route beams safely into the 4 corner absorbers to neutralize threats, score points, and extend your survival streak.
- **Avoid Core Hits**: Each beam that breaches the central core damages your shield integrity. Lose all shields and the vault is compromised!

## Pro Tips for Maximum Score

- **Anticipate Trajectories**: Pay attention to the pulsing perimeter indicators that signal incoming beam launch vectors.
- **Create Closed Loops & Corridors**: Setup standard deflection corridors towards corner absorbers before intense multi-beam waves hit.
- **Combo Multipliers**: Neutralizing multiple beams in rapid succession yields exponential combo score boosts.`,
    faqs: [
      { q: "What is the science behind Lattice Vault?", a: "The game is inspired by post-quantum lattice cryptography (like Kyber and Dilithium standardized by NIST), which relies on the mathematical hardness of finding the shortest vector in high-dimensional grids." },
      { q: "Can I play on mobile devices?", a: "Yes! Lattice Vault is fully responsive and optimized for mobile touch interactions with quick-tap prism switching." },
      { q: "How does scoring work?", a: "You earn 100 base points for each neutralized beam, multiplied by your current streak, plus survival points for every second your core stays uncompromised." },
      { q: "Does game speed increase over time?", a: "Yes, probe frequency and beam velocity ramp up every 30 seconds to test your foresight and tactical reflexes." }
    ],
  },
    {
    slug: "cartwheel-serpentine",
    title: "Cartwheel Serpentine",
    description: "Master the physics of wild desert snakes as they cartwheel away from danger in this frantic arcade challenge.",
    category: "Arcade",
    tags: ["snake game","arcade physics","reflex game"],
    emoji: "🐍",
    createdAt: "2026-12-06",
    article: `## Master the Art of the Desert Escape

Nature never ceases to surprise, and recent high-speed footage reveals that certain desert snakes can execute a stunning lateral cartwheel to evade predators. In Cartwheel Serpentine, you step into the scales of these agile reptiles, mastering angular momentum and high-speed tumbling across unforgiving sand dunes.

## How to play

- Tap or press spacebar to initiate a cartwheel roll.
- Time your rolls precisely to leap over rocky obstacles and shifting sand traps.
- Collect glowing venom shards to boost your speed multiplier.
- Avoid crashing into boulder formations to keep your survival streak alive.

## Pro Tips for High Scores

Timing is everything in this game. Do not mash the button blindly; watch the terrain ahead and anticipate the rhythm of the dunes. Mastering momentum will allow you to chain multiple cartwheels seamlessly across hazard zones, setting unbeatable high scores on the global leaderboard.`,
    faqs: [
      { q: "Simply tap anywhere on the screen or press the Spacebar to trigger a rolling jump.", a: "undefined" },
      { q: "Yes! The game features full touch controls optimized for smartphones and tablets.", a: "undefined" },
      { q: "Indeed! Certain desert vipers use a rolling cartwheel motion to escape extreme heat and predators.", a: "undefined" },
      { q: "Your score increases continuously based on distance traveled, multiplied by shard bonuses.", a: "undefined" }
    ],
  },
    {
    slug: "dark-fiber-critter-cam",
    title: "Dark Fiber Critter Cam",
    description: "Spot elusive urban wildlife hiding in unused fiber optic networks before your bandwidth overheats!",
    category: "Arcade",
    tags: ["wildlife","fiber-optic","arcade-game","stealth"],
    emoji: "🐿️",
    createdAt: "2026-12-08",
    article: `## Unseen Life Beneath Our Streets

Welcome to Dark Fiber Critter Cam, an addictive arcade mini-game inspired by the quirky crossover of high-speed telecommunications infrastructure and urban fauna! As cities upgrade their digital backbone, unused conduits of dark fiber become secret underground highways for raccoons, foxes, and rare bioluminescent squirrels. Your mission is to sweep the optical lines, pinpoint thermal anomalies, and snap high-resolution photos of these digital-age critters before they chew through your cables.

## How to Play

- Watch the grid of optical fibers closely for thermal flickers or movement.
- Tap or click on the exact node where a critter is attempting to bypass security.
- Successfully capture photos to score points and extend your network bandwidth timer.
- Avoid false alarms or clicking dead nodes, which drain your remaining bandwidth.

## Pro Tips for High Scores

- Master your peripheral vision: critters tend to spawn rapidly in clusters once you reach higher security tiers.
- Keep an eye on your thermal stability meter to avoid sudden bandwidth overloads.
- Play with sound enabled to catch audio telemetry hints when rare nocturnal visitors approach the main trunk line.`,
    faqs: [
      { q: "What is Dark Fiber Critter Cam?", a: "It's a fast-paced reaction and spotting game where you monitor optical fiber lines for unexpected urban wildlife activity." },
      { q: "How do I score higher?", a: "Quickly identify and click the glowing nodes where animals appear. Consecutive successful captures build up a combo multiplier." },
      { q: "Does this game use real network data?", a: "No, everything runs locally inside your browser using simulated data packets and canvas rendering for peak performance." },
      { q: "Is it mobile friendly?", a: "Yes! You can tap directly on the screen nodes using any modern smartphone or tablet browser." }
    ],
  },
    {
    slug: "rampocalypse-memory-purge",
    title: "RAMpocalypse: Memory Purge",
    description: "Fend off the OOM Killer! Compress matching memory blocks into ZRAM before system RAM overflows.",
    category: "Arcade",
    tags: ["memory-game","arcade-reflex","retro-os","puzzle-action"],
    emoji: "💾",
    createdAt: "2026-12-10",
    article: `## Surviving the Digital Memory Storm

Your operating system is under extreme workload stress! Heavy background processes, leaked memory buffers, and runaway allocations are rapidly eating away physical RAM. If total memory pressure reaches 100%, the ruthless kernel Out-Of-Memory (OOM) Killer will strike and crash the system.

In **RAMpocalypse: Memory Purge**, your job is to act as the kernel's real-time memory compaction engine. Group and compress contiguous blocks of Stack, Heap, and Cache before malicious memory leaks lock down your address space.

## How to Play

- **Target Connected Chunks**: Tap or click any group of two or more adjacent memory blocks of identical type (Stack, Heap, or Cache) to compact them into ZRAM.
- **Purge Red Leaks**: Uncontrolled Memory Leaks (red blocks) expand and cannot be grouped naturally—break adjacent normal blocks to disintegrate leaks nearby.
- **Monitor Pressure**: Keep the RAM Pressure gauge safely below 100%. Higher scores and longer survivals increase page allocation speed!
- **Deploy Kernel Tools**:
  - **Z-Compress**: Crushes the top fragmented layer instantly.
  - **Garbage Collect (GC)**: Sweeps all rogue leaks across the address bus.

## Pro Tips for Maximum Uptime

- Build large clusters: Clearing 5+ blocks triggers a high-bandwidth burst that drastically lowers system memory pressure.
- Save your **GC Cycle** power-up for when red leak clusters start clustering near the critical ceiling.
- Keep an ear on the telemetry alarm—the alert sounds intensify whenever memory load passes 80%!`,
    faqs: [
      { q: "What causes the game to end?", a: "The game ends in an OOM Kernel Panic when the system Memory Pressure reaches 100% or when uncompressed blocks overflow the top of the memory bank." },
      { q: "How do red Memory Leaks work?", a: "Red leak blocks do not match with each other. You must clear adjacent healthy blocks (Heap, Stack, or Cache) to vaporize neighboring leaks." },
      { q: "What do the emergency tools do?", a: "Z-Compress flushes the topmost fragmented row into virtual swap, while Garbage Collect instantly scans and eliminates all red memory leaks on screen." },
      { q: "Does the game get faster over time?", a: "Yes. Every level increases base RAM allocation speed, requiring quicker pattern recognition and tighter cluster combos." }
    ],
  },
    {
    slug: "prompt-breach-defense",
    title: "Prompt Breach: Context Defense",
    description: "Zap rogue prompt injections and jailbreak exploits before they poison the neural context engine!",
    category: "Arcade",
    tags: ["prompt-injection","cyber-defense","reflex-game","cyberpunk"],
    emoji: "🛡️",
    createdAt: "2026-12-10",
    article: `## Defend the Neural Context Buffer

Prompt injection attacks and jailbreak exploits are flooding the frontier models. In **Prompt Breach: Context Defense**, you serve as the last line of defense in the inference pipeline. Your task is simple yet nerve-wracking: filter out malicious jailbreak sequences while letting authenticated data packets flow uninterrupted into the neural context window.

### How to Play

- **Target Three Lanes**: Packets travel down three incoming pipeline channels (Lane 1, 2, and 3).
- **Identify Packet Payloads**: Clean packets are glowing cyan tokens (such as \`ANALYZE\`, \`SYNTHESIZE\`, \`PARSE\`). Malicious payloads are glowing crimson tokens (such as \`JAILBREAK\`, \`IGNORE_RULES\`, \`DROP_ALL\`, \`SYSTEM_OVERRIDE\`).
- **Trigger Firewall Zaps**: When a red injection packet hits the trigger zone at the bottom, trigger that lane's EMP pulse using **Key 1, 2, 3** (or **A, S, D**, or by tapping the on-screen buttons).
- **Preserve Clean Data**: Never zap cyan tokens! Allow clean tokens to cross into the core context buffer for extra bandwidth points.
- **Protect Integrity**: Each injected prompt that slips through poisons your context integrity by 20%. Triggering false positives on clean packets incurs a 10% penalty. Survive as long as possible while data transfer speeds accelerate!

### Defensive Tips

- **Don't Spam Filters**: Zapping an empty lane triggers a micro-recharge cooldown, leaving you exposed to rapid injection waves.
- **Read the Colors**: Don't just read the words—trust the crimson versus cyan signature to shave milliseconds off your reaction times.
- **High Velocity Pacing**: Speed scales every 1,000 points. Keep your fingers pre-positioned on the A, S, and D keys for lightning-fast interception.`,
    faqs: [
      { q: "What controls can I use to trigger lane defenses?", a: "You can use either the number keys [1, 2, 3], the letter keys [A, S, D], Arrow keys [Left, Down, Right], or directly tap the responsive on-screen lane buttons on mobile." },
      { q: "What happens when Context Integrity reaches 0%?", a: "A critical system breach occurs, terminating the session. Your final score and longest survival streak will be calculated and saved to local high scores." },
      { q: "Why do clean tokens cost integrity if I zap them?", a: "Filtering legitimate user traffic counts as a false positive violation, degrading server uptime and consumer context fidelity." },
      { q: "Does game speed increase over time?", a: "Yes! The packet drop velocity and spawn frequency progressively accelerate as your processed score climbs." }
    ],
  },
    {
    slug: "nodemesh-fault-bypass",
    title: "NodeMesh: Fault Bypass",
    description: "Reroute live industrial data packets around catastrophic node failures before the power grid blacks out.",
    category: "Reflex",
    tags: ["network-simulator","cyber-defense","routing-puzzle","arcade"],
    emoji: "⚡",
    createdAt: "2026-12-11",
    article: `## Industrial Network Resilience in Real-Time

Modern automated infrastructure relies heavily on fault-tolerant industrial ethernet and fieldbus networks. When critical switches fail, automated redundancy protocols must divert telemetry instantaneously to prevent physical catastrophe. **NodeMesh: Fault Bypass** puts you directly into the role of an emergency network controller managing critical telemetry under extreme hardware failure conditions.

Data packets stream continuously from sensor arrays on the left toward SCADA industrial controllers on the right. Environmental hazards, hardware fatigue, and zero-day overloads constantly corrupt and overheat network nodes. Your mission is to dynamically route high-priority data payloads through redundant backup paths while isolating fried hardware before systemic packet loss crashes the facility.

## How to Play

- **Route Telemetry:** Click or tap any operational switch node to cycle its outbound routing direction (Forward, Up-Diagonal, or Down-Diagonal).
- **Isolate Faults:** When a node turns red and enters a FAULT state, any packet that collides with it will be destroyed, spiking System Instability.
- **Emergency Reboot:** Click a faulty node directly to initiate an emergency reboot cycle, clearing the fault before network congestion spirals.
- **Maintain Grid Stability:** Prevent packet loss from exceeding 100% capacity while routing as many terabits as possible.

## Tactical Grid Tips

- **Create Defensive Diverters:** Anticipate failures by building diagonal bypass lanes across central lanes rather than relying on straight horizontal lines.
- **Prioritize Clear Routes:** Rerouting packets away from an impending fault is faster than waiting for a full node reboot.
- **Watch the Wave Frequency:** As your operational uptime increases, packet injection rates speed up exponentially—keep your eyes scanning from left to right.`,
    faqs: [
      { q: "What happens when a packet hits a faulty node?", a: "The packet is lost and system instability increases by 15%. If instability reaches 100%, total grid blackout triggers a game over." },
      { q: "How do I change the direction of a switch node?", a: "Simply click or tap on an active switch node. Each tap cycles the outbound arrow between Straight, Up-Diagonal, and Down-Diagonal." },
      { q: "How do I repair or clear a faulty node?", a: "Tap directly on the flashing red node. This immediately schedules an emergency hardware diagnostic and clears the fault." },
      { q: "Can I play NodeMesh on mobile devices?", a: "Yes. NodeMesh features responsive touch controls and auto-scales to any tablet or smartphone screen." }
    ],
  },
    {
    slug: "beacon-breach",
    title: "Beacon Breach: Radio Intercept",
    description: "Rotate your directional antenna, intercept encrypted WPA3 handshakes, and blast rogue deauth attacks before breach.",
    category: "Arcade",
    tags: ["cyber-defense","radar-game","wifi-arcade","crypto-reflex"],
    emoji: "📡",
    createdAt: "2026-12-12",
    article: `## The Airwaves Are Under Siege

Wireless spectrum is never truly silent. In **Beacon Breach**, you step into the role of a tactical network security analyst operating a high-frequency directional spectrum analyzer. Unregistered rogue access points and exploit payloads are flooding your sector with pre-auth deauth storms and compromised SAE handshakes. Your objective: sweep the frequencies, harvest critical cryptographic keys, and vaporize malicious packet floods before your hub's intrusion detection threshold collapses.

## How to Play

- **Aim Antenna**: Move your mouse or touch and drag on mobile to rotate your directional interceptor dish.
- **Neutralize Threats**: Malicious red deauth spikes will degrade your perimeter integrity if they impact your core. Point your beam directly at them to fire focused microwave pulses and dismantle them.
- **Harvest Keys**: Intercept cyan and gold authentication handshakes to score massive data bounties and charge your EMP burst.
- **Trigger EMP (Spacebar / EMP Button)**: When charged to 100%, deploy a full-spectrum EMP shockwave that wipes all active malicious vectors instantly.
- **Survive Endless Waves**: Rogue transmitters spawn faster, alter flight trajectories, and transmit stealth packet volleys as your score ascends.

## Tactical Tips

- **Prioritize Speed**: Red payloads travel fast and punch hard. Sweep them first before pursuing stray handshake tokens.
- **Bank Your EMP**: Save your full-spectrum wipe for when three or more rogue vectors converge simultaneously.
- **Lead the Target**: Interception beams take a split second to lock frequency; align your dish slightly ahead of fast-drifting signals.`,
    faqs: [
      { q: "What inspired the gameplay mechanics?", a: "The game takes creative cues from real-world WPA2/WPA3 Wi-Fi authentication vulnerabilities, rogue access point hunting, and classic radar-based arcade interceptors." },
      { q: "Can I play with touch controls on mobile?", a: "Yes! Drag anywhere on the radar screen to smoothly steer your antenna, and tap the EMP button when your battery is charged." },
      { q: "How is the high score saved?", a: "Your peak cryptanalyst score is stored locally in your browser's localStorage, persisting across page reloads without requiring an account." },
      { q: "Does sound work on all browsers?", a: "Audio is synthesized natively through the browser Web Audio API upon your first tap or click. You can also toggle audio off at any moment." }
    ],
  },
    {
    slug: "cryo-pulse-thermal-defense",
    title: "Cryo-Pulse: Thermal Defense",
    description: "Quench hyper-heating silicon hotspots with precision radiative cooling before thermal runaway hits critical.",
    category: "Arcade",
    tags: ["thermal-management","arcade-game","reaction-game","physics-arcade"],
    emoji: "❄️",
    createdAt: "2026-12-13",
    article: `## Master the Art of Thermal Dissipation

Modern high-density compute cores generate astronomical thermal loads. In **Cryo-Pulse: Thermal Defense**, you command a next-generation radiative micro-cooler tasked with preventing catastrophic thermal runaway. Fiery heat anomalies erupt across the substrate, expanding aggressively toward critical meltdown temperatures. Guide your sub-zero cooling probe to siphon thermal energy, vent supercritical steam, and freeze volatile thermal cores before the system breaches 100°C.

## How to Play

- **Track & Cool**: Guide your cryo-emitter over radiant hotspots using your mouse or finger. Hotspots inside your cryo-aura rapidly lose heat, venting steam particles.
- **Freeze & Shatter**: Drop a hotspot's internal heat below 15°C to freeze it solid, converting dangerous thermal energy into crystallizing score combos.
- **Prevent Meltdown**: Unchecked hotspots swell to 100°C and detonate, sending hazardous thermal shockwaves that spike overall system temperature.
- **Trigger Cryo-Nova**: As you dissipate heat, your coolant gauge fills. Tap the Nova button or press [Space] to flash-freeze the entire board in an emergency.
- **Survive the Influx**: Manage escalating heat waves, roving thermal pulses, and volatile micro-flares as AI workload intensity scales.

## Pro Cooling Strategies

- Prioritize expanding red clusters; smaller embers deal less damage if they detonate.
- Group freezing anomalies together to trigger daisy-chained cryo-fractures for exponential bonus points.
- Save your Cryo-Nova blast for multi-eruption emergencies when core temperature climbs past 85°C.`,
    faqs: [
      { q: "How do I trigger the Cryo-Nova blast?", a: "Once your Cryo-Tank reaches 100% through absorbing heat, tap the 'VAPOR NOVA' button on-screen or press the Spacebar on your keyboard." },
      { q: "What causes Game Over?", a: "When system core temperature breaches 100.0°C, thermal runaway triggers and the chip shuts down." },
      { q: "Can I play on mobile or touchscreen devices?", a: "Yes! Touch and drag your finger across the arena to steer the cryo-probe directly under incoming heat anomalies." },
      { q: "Is audio enabled by default?", a: "Sound is muted initially to respect browser autoplay policies; click the sound toggle button in the top bar to enable synthesized sound effects." }
    ],
  },
    {
    slug: "seismokey-sensor-spy",
    title: "SeismoKey: Keystroke Spy",
    description: "Intercept typing vibrations from laptop motion sensors in this cyber-acoustic reflex rhythm game.",
    category: "Reflex",
    tags: ["cybersecurity","rhythm-game","reflex-test","keystroke-dynamics"],
    emoji: "📡",
    createdAt: "2026-12-14",
    article: `## Unmasking the Motion Sensor Side-Channel

Recent cybersecurity research proved that built-in laptop accelerometers can detect microscopic chassis vibrations to reconstruct keystrokes without microphone permissions. **SeismoKey: Keystroke Spy** transforms this covert acoustic attack vector into a high-octane cyber-defense reflex arcade game.

Your mission is to analyze seismic keyboard spikes in real time. Incoming vibration waves emanate from four keyboard zones toward the central sensor hub. Intercept each shockwave at the exact microsecond it crosses the target threshold to reconstruct stolen credentials before the defense firewall locks your connection.

## How to Play

- **Target incoming waves:** Seismic pulses travel inward from 4 directions (Left, Down, Up, Right) corresponding to keyboard zones.
- **Strike the intercept keys:** Press **A / S / K / L** or **Arrow Keys** (or tap the 4 on-screen sensor pads on mobile/touch devices) right as each pulse aligns with the central sensor ring.
- **Maintain signal sync:** Hitting notes in the sweet spot awards high scores, builds the decrypt multiplier, and decodes target password fragments.
- **Prevent buffer overflow:** Misses cause acoustic noise to build. If signal distortion reaches 100%, the target device engages an emergency lockdown.

## Pro Analyst Tips

- **Listen to the acoustic clack:** Toggle audio on to train your ear—each directional key has a distinctive pitch.
- **Watch streak thresholds:** Combos of 10x and 25x multiply decryption speed and purge residual signal noise.
- **Stay centered:** Don't panic tap; early misfires increase signal distortion just like misses.`,
    faqs: [
      { q: "Can laptop motion sensors really spy on keystrokes?", a: "Yes! Modern device accelerometers are sensitive enough to measure minute vibrational chassis harmonics caused by individual finger strikes on a laptop keyboard." },
      { q: "Can I play on mobile or touchscreen?", a: "Absolutely. Responsive touch pads at the bottom of the screen allow full high-speed play on smartphones and tablets." },
      { q: "How is the score calculated?", a: "Score combines hit precision (Perfect vs Good), active combo multipliers, and bonuses for fully deciphered credential hashes." },
      { q: "Does sound require special permissions?", a: "No external files or permissions needed. Sound is synthesized locally in your browser using the HTML5 Web Audio API on first interaction." }
    ],
  },
    {
    slug: "loop-engineer-synth",
    title: "Loop Engineer Synth",
    description: "Master polyrhythmic loop engineering by timing beats in this addictive audio-visual browser rhythm puzzle.",
    category: "Arcade",
    tags: ["rhythm game","audio synth","loop engineering","browser arcade"],
    emoji: "🎵",
    createdAt: "2026-12-16",
    article: `## Master the Art of Loop Engineering

Welcome to Loop Engineer Synth, the ultimate audio-visual timing challenge inspired by the principles of precise loop engineering and cyclic harmony. In this fast-paced arcade game, your goal is to synchronize rotating nodes with pulsing audio pulses to create a seamless, uninterrupted loop without dropping the rhythm.

Whether you are a casual gamer looking for a relaxing sensory experience or a rhythm enthusiast seeking to test your reflexes against complex polyrhythms, Loop Engineer Synth offers endless replayability. The difficulty scales dynamically as new tracks and frequencies are introduced, demanding absolute focus and timing precision.

## How to Play

- Click or tap the screen when the orbital ring aligns with the pulsing target node.
- Maintain your streak to unlock higher audio frequencies and richer synth harmonies.
- Avoid missing beats to prevent your core stability meter from dropping to zero.

## Pro Tips for High Scores

- Trust your muscle memory and listen closely to the underlying audio cues rather than relying purely on visual timing.
- Keep your focus centered on the primary beat anchor when multiple tracks start spinning simultaneously.`,
    faqs: [
      { q: "Is Loop Engineer Synth free to play?", a: "Yes! The game runs entirely in your browser without requiring any downloads or account creation." },
      { q: "Can I play on mobile devices?", a: "Absolutely. The game fully supports touch input and is responsive across smartphones, tablets, and desktops." },
      { q: "How do I unlock new audio layers?", a: "Successfully hitting beats builds up your streak multiplier, automatically layering new synth tracks into your loop." },
      { q: "Does it use sound effects?", a: "Yes, it uses the browser's native Web Audio API to generate custom polyphonic synth tones dynamically as you play." }
    ],
  },
    {
    slug: "cloud-strata-glider",
    title: "Cloud Strata Glider",
    description: "Navigate dynamic volumetric cloud strata, dodge electric storm fronts, and ride thermal updrafts to survive.",
    category: "Arcade",
    tags: ["cloud-glider","flight-arcade","procedural-sky","reflex-game"],
    emoji: "✈️",
    createdAt: "2026-12-16",
    article: `## Take Flight Through Dynamic Cloud Strata

Cloud Strata Glider puts you in the cockpit of an ultra-light carbon glider slicing through procedurally generated atmospheric layers. Inspired by real-time volumetric atmospheric simulation, this browser arcade game challenges your reflexes and environmental awareness as storm fronts roll in and thermal drafts push you off course.

## How to Play

- Tap or hold the screen, press the Spacebar, or click your mouse to engage your glider's thermal thruster and gain altitude.
- Release to glide smoothly downward under gravity's pull.
- Collect glowing Golden Energy Cores drifting in the cloud canyons to recharge your fuel and boost your combo score.
- Avoid dark violet thunderheads and crackling lightning shafts; a direct collision will critically damage your wings.
- Stay within the safe atmospheric corridor—flying too high will stall your wings in thin air, while plummeting too low sends you into the turbulent fog abyss.

## Pro Glider Tips

- **Pulsed Ascents:** Don't hold the thruster constantly. Gentle micro-taps maintain your altitude near the center line with minimum risk of stalling.
- **Storm Anticipation:** Watch the horizon for early electrical discharges; storm walls always flash dimly before becoming lethal obstacles.
- **Chain Multipliers:** Grabbing three energy cores in rapid succession activates an Overdrive Shield, making you temporarily invulnerable to electrical static.`,
    faqs: [
      { q: "How do I control the glider on mobile devices?", a: "Simply tap and hold anywhere on the screen to gain altitude, and let go to glide down." },
      { q: "What happens when my shield is active?", a: "Collecting multiple energy cores fills your Overdrive bar. When full, you become invulnerable for 4 seconds, destroying lightning obstacles on impact." },
      { q: "Does the game get progressively harder?", a: "Yes. As your distance increases, wind speeds accelerate, cloud gaps narrow, and lightning discharges pulse more frequently." },
      { q: "Is my high score saved automatically?", a: "Yes, your top distance record is saved locally on your device using browser local storage." }
    ],
  },
    {
    slug: "md5-auth-bypass",
    title: "MD5 Auth Bypass",
    description: "Intercept incoming database login requests and patch vulnerable MD5 credential hashes before time runs out!",
    category: "Arcade",
    tags: ["security","retro","arcade","reflex"],
    emoji: "🛡️",
    createdAt: "2026-12-17",
    article: `## Protect the Database from Vulnerable Logins

Welcome to MD5 Auth Bypass, a high-octane security-themed arcade game inspired by recent vulnerability disclosures and administrative database patches. In this fast-paced challenge, incoming connection threads stream toward your authentication gateway. Many of these legacy requests rely on outdated MD5 password hashes or brute-forceable tokens that need immediate remediation.

Your mission is to inspect incoming authentication packets and apply the correct security patch or discard malicious payloads before the system reaches critical load. With each successful patch, you reinforce the perimeter and earn system integrity points.

## How to play

- Watch the incoming login requests stream across your security dashboard.
- Click or tap the correct patch action (e.g., Upgrade to Argon2, Reject MD5, or Throttle IP) corresponding to the packet type.
- Maintain your combo streak to multiply your score and prevent server meltdown.
- Survive for 60 seconds against escalating traffic speeds to win the round.

## Pro Tips for High Scores

- Stay focused on color-coded packet alerts so you can react instantly without reading every line.
- Practice rhythm tapping when packet velocity increases during the final 20 seconds.
- Avoid misclicks; false patches drain your security buffer immediately.`,
    faqs: [
      { q: "What is MD5 Auth Bypass?", a: "It's a retro arcade mini-game where players triage simulated database authentication packets and apply security patches under time pressure." },
      { q: "How do I score higher?", a: "Maintain a continuous patch streak to build your multiplier while avoiding incorrect security actions that drain health." },
      { q: "Is this based on real security concepts?", a: "Yes, it draws light inspiration from database connection pool hardening and legacy hash migration challenges." },
      { q: "Can I play on mobile devices?", a: "Absolutely! The interface is fully responsive and optimized for touch inputs as well as desktop mouse clicks." }
    ],
  },
    {
    slug: "sdr-wavelock",
    title: "SDR WaveLock: RF Demodulator",
    description: "Tune frequency and amplitude to intercept raw radio bursts before your signal buffer crashes.",
    category: "Reflex",
    tags: ["sdr","radio-tuner","oscilloscope","waveform-game"],
    emoji: "📻",
    createdAt: "2026-12-18",
    article: `## Intercept the Airwaves

Inspired by the rise of ultra-cheap software-defined radio (SDR) and firmware RF hacks, **SDR WaveLock** puts you behind the digital oscilloscope of a clandestine spectrum interceptor. Raw, unmodulated telemetry packets are flooding your antenna array. If packets pass through without being demodulated, your buffer will overflow and blow the connection.

Your mission: match your local oscillator's frequency and peak amplitude to lock onto incoming carrier bursts before they slip off the analyzer.

## How to Play

- **Drag or Touch the Scope**: Move left/right to adjust wave **Frequency** (oscillation density). Move up/down to adjust **Amplitude** (peak height).
- **Match the Carrier**: Align your amber receiver wave with the incoming cyan packet wave as it crosses the central demodulation bracket.
- **Hold the Lock**: Keep fidelity above 85% inside the capture gate until the telemetry ring fills (0.2s) to decode the packet.
- **Beware of Jammers**: Red carrier bursts are malicious interference pulses. Avoid matching them to prevent instant buffer degradation.
- **Preserve Buffer (SNR)**: Missed packets drain your Signal-to-Noise Ratio (SNR). Decode green priority packets to restore corrupted buffer capacity.

## Pro Tuning Tips

- **Anchor on Frequency First**: Match the number of sine cycles before fine-tuning amplitude.
- **Lead the Burst**: Watch the incoming packet speed and preset your wave parameters right before it enters the center demodulator window.
- **Chain Locks for Combos**: Rapid consecutive decodes trigger a multiplier bonus, launching your telemetry score into the stratosphere.`,
    faqs: [
      { q: "What do Frequency and Amplitude represent here?", a: "Frequency controls how many wave peaks span the oscilloscope window, while Amplitude controls the height from peak to valley. Matching both reproduces the exact carrier wave." },
      { q: "How do I avoid jammer packets?", a: "Jammers glow bright crimson. Simply shift your frequency or amplitude away from the jammer's wave pattern until it clears the detection zone." },
      { q: "Can I play on touchscreen devices?", a: "Yes! Direct touch dragging on the oscilloscope pad provides smooth, natural control over both axes simultaneously." },
      { q: "Why is there no audio playing?", a: "Browsers require a user interaction to enable the Web Audio API. Tap the 'Audio: ON/OFF' toggle or click the canvas to enable real-time synthesizer feedback." }
    ],
  },
    {
    slug: "swarm-triage",
    title: "Swarm Triage: P2P Data Rush",
    description: "Triage incoming torrent peer streams, purge poisoned blocks, and sustain maximum swarm ratio in this fast-paced reflex arcade.",
    category: "Reflex",
    tags: ["torrent","cyberpunk","reflex-game","p2p"],
    emoji: "⚡",
    createdAt: "2026-12-19",
    article: `## The P2P Swarm is Under Attack

Decentralized archives rely on volunteer nodes to triage incoming piece streams, weed out poisoned byte hashes, and seed verified blocks to starving peers. In **Swarm Triage: P2P Data Rush**, you sit at the edge cache router of an underground archive tracker under intense network pressure.

Incoming data blocks stream down four high-bandwidth peer lanes. Valid pieces must be captured right as they pass through the triage buffer line to build complete archive payload stripes. But malicious nodes are injecting corrupted, poisoned hashes into the swarm. Ingesting one corrupt block contaminates your cache memory, while missing clean pieces degrades your swarm ratio.

## How to Play

- **Desktop Controls**: Use keys **[D] [F] [J] [K]** (or **[1] [2] [3] [4]**) to ingest valid chunks in lanes 1 through 4 when they enter the glowing buffer zone. Press **[Spacebar]** to trigger the swarm purge and annihilate any corrupted blocks entering the triage band.
- **Mobile / Touch Controls**: Tap the 4 blue **Lane Ingest** buttons at the bottom when valid packets reach the target rings. Tap the glowing red **PURGE** button when a red glitch block enters the triage horizon.
- **Combos**: Hitting pieces cleanly builds your **Swarm Multiplier** up to 8x and maximizes your transfer rate (Gbps).
- **Health**: Contaminated cache blocks drain archive integrity. Reach 0% integrity or drop too many critical pieces and the swarm collapses!

## High-Ratio Seeding Tips

- Prioritize poisoned blocks: an accidental ingestion punishes your integrity far more severely than a single dropped byte.
- Watch the pulse: chunks accelerate as your throughput tier rises past 10 Gbps.
- Use peripheral vision to anticipate simultaneous drops across interleaved peer lanes.`,
    faqs: [
      { q: "What do the different colored blocks represent?", a: "Cyan, emerald, violet, and amber blocks represent verified piece payloads across peer lanes. Flickering red blocks with warning glyphs represent corrupted or poisoned swarm injection attempts." },
      { q: "How does the Purge mechanic work?", a: "Hitting Purge (Spacebar or the red button) instantly incinerates any corrupted chunk currently inside the active triage band, granting bonus swarm credits." },
      { q: "Can I play with a mechanical keyboard?", a: "Yes! Keys [D] [F] [J] [K] or [1] [2] [3] [4] map to lanes 1-4, and [Spacebar] fires the Purge pulse for lightning-fast tactile response." },
      { q: "Is my high score saved locally?", a: "Yes, your top throughput and highest archive score are automatically cached in your browser's local storage." }
    ],
  },
    {
    slug: "rabbit-hole-hyperdive",
    title: "Rabbit Hole: Hyperdive",
    description: "Dive down an infinite hyperlink tunnel! Dodge firewall glitches and harvest data orbs in high-speed pseudo-3D.",
    category: "Reflex",
    tags: ["tunnel-runner","reflex-game","cyberpunk","arcade"],
    emoji: "🕳️",
    createdAt: "2026-12-20",
    article: `## Fall Down the Infinite Information Vortex

Inspired by late-night browsing spirals and high-speed information diets, **Rabbit Hole: Hyperdive** tests your raw reflexes inside a pulsating pseudo-3D data conduit. As you plunge deeper into the algorithmic tunnel, the speed intensifies, firewall hazards shift dynamically, and glowing knowledge orbs beckon you to risk everything for a high-score streak.

### How to Play

- **Steer**: Use the **Left/Right Arrow keys**, **A/D**, or drag your finger / pointer on screen to rotate your probe along the tunnel perimeter.
- **Dodge**: Avoid red firewall arcs. Crashing into one strips away a shield layer and breaks your multiplier chain.
- **Harvest**: Align your vessel with golden knowledge orbs to rack up points and charge your Hyperdrive gauge.
- **Hyperdrive**: Once your power cell reaches 100%, tap **Space** or press the on-screen **WARP** button to blast into temporary invulnerability at supersonic speed.

### Pro Diving Tips

- **Anticipate the Rings**: Keep your eyes focused at the center vanishing point rather than directly on your probe. Reading barrier patterns early gives you time to choose the shortest angular detour.
- **Maintain Multipliers**: Consecutive orb collections escalate your score multiplier up to 8x. Sacrificing a tricky orb is always better than eating a direct firewall hit.
- **Bank Hyperdrive for Swarms**: Save your warp trigger for dense barrier clusters or when cornered near the outer edges.

Climb down as deep as your nerves can take you, break the community depth record, and see how long you can survive the endless digital rabbit hole!`,
    faqs: [
      { q: "How does the controls work on mobile devices?", a: "On touchscreens, tap and drag anywhere horizontally on the canvas to steer smoothly, or use the dedicated Left, Right, and Warp buttons." },
      { q: "What happens when your shields hit zero?", a: "Your probe desynchronizes and the session ends. Your depth and high score are automatically archived to local storage." },
      { q: "How does the Hyperdrive boost function?", a: "Collecting orbs fills your warp gauge. When ready, activating Hyperdrive gives you 2.5 seconds of invincibility, auto-clears obstacles, and grants 3x speed." },
      { q: "Can I play Rabbit Hole: Hyperdive with sound muted?", a: "Yes! The synthesized Web Audio cues enhance the arcade rush, but visual cues provide full warning for all upcoming barriers and collectibles." }
    ],
  },
    {
    slug: "tokenizer-sieve-challenge",
    title: "Tokenizer Sieve",
    description: "Slice and dice incoming token streams before the context window explodes!",
    category: "Arcade",
    tags: ["token-game","arcade","reflex-game"],
    emoji: "✂️",
    createdAt: "2026-12-22",
    article: `## Welcome to Tokenizer Sieve

Modern large language models process billions of tokens every second, but sometimes the context window gets bloated with garbage streams, system prompt leaks, and overpriced subscription requests. Tokenizer Sieve is a fast-paced arcade mini-game where your job is to slice incoming text chunks into clean sub-words before they overflow your active buffer.

## How to play

- Watch the incoming conveyor belt of raw token blocks streaming across your screen.
- Click or tap on prohibited token patterns (like forbidden access requests or redundant context fragments) to purge them.
- Keep your buffer health above zero while letting valid code tokens pass through safely.
- Score bonus multipliers by executing lightning-fast streak combos!

## Tips for High Scores

- Stay focused on the right side of the stream where tokens cluster.
- Avoid mis-clicking valid code snippets, or you'll suffer a harsh buffer penalty.
- Use rhythm and quick finger sweeps to handle massive spikes in throughput.`,
    faqs: [
      { q: "What is a token?", a: "Tokens are chunks of text that language models use to process inputs and outputs, ranging from single characters to entire words." },
      { q: "How do I score points?", a: "You score points by accurately purging unwanted tokens and letting valid tokens pass through your sieve." },
      { q: "Is this tool free to play?", a: "Completely free, with no subscription limits or surprise API metering!" },
      { q: "Can I play on mobile?", a: "Yes! Tokenizer Sieve is fully optimized for touch controls and mobile browsers." }
    ],
  },
    {
    slug: "hypervisor-vm-triage",
    title: "Hypervisor: VM Triage",
    description: "Manage disposable VM sandboxes, capture clean snapshots, rollback zero-days, and purge infected nodes in real time.",
    category: "Reflex",
    tags: ["hypervisor","virtual-machine","cyber-defense","arcade-reflex"],
    emoji: "🖥️",
    createdAt: "2026-12-23",
    article: `## The Edge of Containment

In modern cloud architecture, ephemeral virtual machines and instant snapshots are the last line of defense against zero-day infiltration. **Hypervisor: VM Triage** places you in the command chair of a mission-critical virtualization kernel running four parallel runtime nodes. Your objective is absolute isolation: escort clean telemetry packets across the pipeline while neutralizing malicious payloads before they breach host memory.

## How to Play

- **Monitor the Sandboxes**: Four isolated VMs (Alpine, Debian, Arch, Darwin) process data from left to right.
- **Neutralize Zero-Days**: Click or tap rogue red/magenta malware nodes directly to purge them before they hit the bridge.
- **Capture Snapshots (Q)**: Tap **Snapshot** on healthy VMs to save a verified clean system state.
- **Rollback Threats (W)**: If malware slips past your defenses, execute an instant **Rollback** to revert the target VM back to its snapshot.
- **Dispose Sandbox (E)**: Overwhelmed? Trigger **Dispose** to incinerate the instance and destroy all contained threats, rebooting fresh after a brief rebuild latency.
- **Select VMs**: Tap any lane or use number keys **1-4** to switch active hypervisor focus.

## Pro Hypervisor Strategies

- **Snapshot Early**: Establish clean baseline snapshots as soon as a VM completes its reboot or clears all active threads.
- **Preserve Clean Flow**: Do not blindly click blue/cyan clean packets—triggering false alarms costs integrity score.
- **Disposable Sacrifice**: When multiple stealth payloads cascade simultaneously, disposing the entire VM is far safer than letting multiple breaches shatter your Host Core Integrity.`,
    faqs: [
      { q: "What happens when Host Core Integrity hits 0%?", a: "The hypervisor kernel panics, causing a host-level system crash and ending the session. Your high score is recorded locally." },
      { q: "Can I click malware directly without selecting the VM first?", a: "Yes! You can tap or click any red malware packet directly on the pipeline canvas for instant kinetic quarantine." },
      { q: "What is the benefit of Rollback versus Dispose?", a: "Rollback immediately restores saved clean packets without taking the VM offline, whereas Dispose flushes the VM into a 3-second reboot downtime." },
      { q: "Does game speed increase over time?", a: "Yes. Every 15 seconds, the hypervisor clock frequency ramps up, increasing packet velocity, density, and zero-day spawn probabilities." }
    ],
  },
    {
    slug: "graffiti-wall-scroller",
    title: "Berlin Wall 1984 Tag Run",
    description: "Sprint along the 3D Berlin Wall dodging border patrols while slapping up vintage 1984 graffiti tags!",
    category: "Arcade",
    tags: ["berlin wall","retro runner","arcade game","graffiti"],
    emoji: "🎨",
    createdAt: "2026-12-24",
    article: `## Experience History Through Art and Reflexes

Step back in time to 1984 and experience a thrilling arcade dash along the iconic Berlin Wall. In this fast-paced runner, you play as a rebellious street artist dodging patrols, vaulting obstacles, and throwing up vibrant graffiti tags to rack up high scores before time runs out.

## How to play

- **Move**: Use the Left/Right arrow keys or touch buttons to switch lanes.
- **Jump**: Press Up or tap the jump control to clear concrete barriers and searchlights.
- **Tag**: Hit the spacebar or tag button when prompted to spray vintage artwork and multiply your score.
- **Survive**: Avoid getting caught by patrols while maintaining maximum speed across the shifting sector.

## Pro Tips for High Scores

- Master the rhythm of jumping early to avoid late-game speed increases.
- Chain consecutive graffiti tags without missing to trigger bonus point multipliers.
- Keep an eye on stamina and watch out for flashing warning lights on the horizon.

Whether you are a retro gaming enthusiast or a history buff looking for an interactive twist, this mini-game brings 1984 urban history straight to your browser in a high-octane format.`,
    faqs: [
      { q: "Is this game free to play?", a: "Yes, it is 100% free, self-contained, and runs directly in your browser." },
      { q: "Can I play on mobile devices?", a: "Absolutely! The game features fully responsive touch controls for mobile and tablet users." },
      { q: "How do I score bonus points?", a: "Successfully complete graffiti tagging sequences and survive longer runs without hitting obstacles." },
      { q: "Does it require any downloads?", a: "No downloads or plugins are needed. Just load the page and play instantly." }
    ],
  },
    {
    slug: "skyshield-vector-intercept",
    title: "SkyShield: Vector Intercept",
    description: "Defend tactical airspace against hypersonic cruise threats with timed flak detonations and chain reactions.",
    category: "Arcade",
    tags: ["air-defense","missile-command","radar-game","arcade-reflex"],
    emoji: "📡",
    createdAt: "2026-12-25",
    article: `## Defend the Sector Under Radar Cover

SkyShield: Vector Intercept puts you at the helm of an automated vector-radar defense battery. High-velocity cruise threats and decoys have entered sovereign airspace, targeting three vital infrastructure domes along the southern perimeter. Your mission is simple: eliminate all inbounds before ground impact.

Unlike conventional point-and-click shooters, your kinetic interceptors require lead time. Launching a countermeasure detonates an expanding flak field at your target coordinates. Any cruise missile caught inside the shockwave is vaporized, triggering secondary kinetic shrapnel that can ignite chain reactions across dense enemy waves.

## How to Play

- **Target & Fire:** Click or tap anywhere in the airspace to launch an interceptor battery toward that coordinate.
- **Timed Detonation:** The flak burst detonates precisely when reaching the target mark, creating an expanding pulse ring for 1.2 seconds.
- **Chain Explosions:** Missiles destroyed inside a shockwave explode into secondary blast radii, clearing surrounding threats.
- **Protect the Domes:** Guard the 3 defense command domes at the bottom of the screen. If all 3 collapse, the perimeter is breached.
- **Manage Ammo:** You hold a maximum battery of 8 interceptors that auto-recharge sequentially. Don't spam your salvo dry!

## Interception Tips

- **Lead Your Shots:** Hypersonic missiles move fast; aim ahead of their projected vector trajectories rather than directly at them.
- **Harness Secondary Blasts:** Let clustered salvos converge slightly before detonating the lead missile to trigger multi-target wipeouts.
- **Prioritize Threats:** Missiles tracking directly toward surviving bases must take priority over missiles drifting toward empty craters.`,
    faqs: [
      { q: "How does the chain reaction mechanic work?", a: "When an enemy missile is eliminated by an active flak radius, it generates its own mini-burst that can destroy neighboring missiles, creating powerful cascading combos." },
      { q: "Can I play SkyShield on mobile devices?", a: "Yes! The game features full touch support. Simply tap on the radar scope where you wish your interceptor flak to detonate." },
      { q: "How do interceptor recharges work?", a: "Your battery has 8 rounds. Fired rounds automatically replenish every 1.5 seconds as long as at least one defense dome remains operational." },
      { q: "What happens when a base dome is destroyed?", a: "Losing a dome permanently reduces your sector health for that session. You lose when all three domes are annihilated." }
    ],
  },
    {
    slug: "eyeball-sync-firefox",
    title: "Eyeball Sync: Happy Edition",
    description: "Race dual data streams across parallel network pathways in this high-speed protocol matching reflex challenge.",
    category: "Reflex",
    tags: ["reflex","browser-game","network-speed"],
    emoji: "👁️",
    createdAt: "2026-12-26",
    article: `## Master the Parallel Data Stream

Welcome to Eyeball Sync: Happy Edition, a fast-paced reflex and coordination puzzle inspired by modern high-performance network protocols and parallel routing architectures. In this game, dual pathways attempt to resolve connection requests simultaneously. Your objective is to keep both channels synchronized by matching incoming data packets before latency spikes.

As data speeds accelerate, maintaining optimal alignment requires intense focus and rapid split-second decisions. Whether you are aiming for a high score during a quick break or striving to beat your personal best reflex time, this browser-based challenge delivers instant arcade action with zero load times.

## How to play

- Watch the dual-channel lanes as data packets descend toward the endpoint.
- Press the matching left and right control keys or tap the screen buttons when the packets align with the target zone.
- Avoid mismatches to prevent packet drops and maintain your streak multiplier.
- Survive as long as possible while the connection speed progressively ramps up.

## Pro Tips for High Scores

- Establish a rhythmic cadence with your fingers rather than reacting solely to individual visual cues.
- Keep an eye slightly ahead of the immediate target zone to anticipate faster incoming bursts.
- Take breaks when your eyes tire; maintaining focus is key to handling higher tiers of network velocity.`,
    faqs: [
      { q: "Is Eyeball Sync free to play?", a: "Yes! The game runs entirely inside your browser with no downloads or fees required." },
      { q: "Can I play on my mobile phone?", a: "Absolutely. The interface features responsive touch controls optimized for smartphones and tablets." },
      { q: "How do I increase my score multiplier?", a: "Successfully matching sequential packets without any misses builds up your combo streak and multiplies your score." },
      { q: "Does this game require an internet connection once loaded?", a: "No, once the page is loaded, everything runs locally in your browser." }
    ],
  },
    {
    slug: "hash-hash-collision",
    title: "Hash Collision Lab",
    description: "Crack 38-step block hashes before the terminal locks you out in this high-stakes cryptography puzzle.",
    category: "Puzzle",
    tags: ["cryptography","puzzle","security"],
    emoji: "🔐",
    createdAt: "2026-12-27",
    article: `## Master the Art of Cryptographic Collisions

Welcome to Hash Collision Lab, a fast-paced browser puzzle game inspired by modern cryptographic challenges and collision attacks. Your mission is to manipulate byte arrays to match target block hashes before your security clearance expires.

Cryptographic hash functions are designed to map data of arbitrary size to fixed-size values. In this simulation, you must strategically flip bits and adjust byte weights to force two distinct inputs to produce matching digest fragments. It is an engaging way to test your pattern recognition and analytical thinking under pressure.

## How to play

- Analyze the target hash signature displayed at the top of your console.
- Click or tap individual byte blocks in the matrix to increment or flip their values.
- Match the required output byte positions within the time limit to clear the security layer.
- Progress through increasingly complex 32-bit and 64-bit block stages.

## Pro Tips for High Scores

- Focus on modifying low-impact bytes first to fine-tune partial matches.
- Keep an eye on the stability timer; rushing leads to costly parity errors.
- Memorize common byte patterns that quickly shift output checksums.

Whether you are a cybersecurity enthusiast or just love a good logic puzzle, Hash Collision Lab provides endless replayability. Jump in and see how many blocks you can crack!`,
    faqs: [
      { q: "What is a hash collision?", a: "A hash collision occurs when two different pieces of data produce the same hash output." },
      { q: "Is this game based on real cryptography?", a: "It is a gamified abstraction of cryptographic principles like collision resistance and checksum verification." },
      { q: "Can I play on mobile devices?", a: "Yes! The interface is fully responsive and optimized for touch controls." },
      { q: "How do I advance levels?", a: "Successfully match the target hash pattern before the countdown reaches zero to advance to the next challenge." }
    ],
  },
    {
    slug: "starlink-terminal-hack",
    title: "Starlink Terminal Hack",
    description: "Align laser relays and decode orbital packets before orbital decay locks you out!",
    category: "Arcade",
    tags: ["space","reflex","puzzle","retro"],
    emoji: "🛰️",
    createdAt: "2026-12-28",
    article: `## Welcome to the Starlink Terminal Overide

Step into the shoes of an orbital systems engineer tasked with maintaining a high-speed satellite constellation connection under extreme atmospheric turbulence. As solar flares and orbital drift threaten your data link, you must rapidly align laser relays, intercept routing packets, and maintain maximum bandwidth stability.

This browser-based mini-game tests your hand-eye coordination, quick pattern recognition, and sustained focus. Whether you are taking a quick five-minute break from your code editor or challenging your friends for the highest throughput score, Starlink Terminal Hack delivers rapid-fire retro arcade fun directly to your browser.

## How to play

- Click or tap on incoming orbital data packets as they align with your terminal's reception window.
- Avoid corrupted red noise packets that drain your system integrity.
- Maintain your combo multiplier by successfully decoding items without missing.
- Survive as long as possible before time or system health runs out!

## Pro Tips for High Scores

- Keep your eyes focused on the center of the terminal grid to anticipate incoming vectors.
- Don't panic when packet speed increases; maintaining rhythm is more important than frantic clicking.
- Use audio cues to react even faster when visual clutter builds up.

Dive in now and push your processing bandwidth to the absolute limit!`,
    faqs: [
      { q: "Is this game free to play?", a: "Yes! It is completely free, runs directly in your browser, and requires no downloads or installations." },
      { q: "Can I play on my mobile device?", a: "Absolutely. The game is fully responsive and optimized for both touchscreens and desktop mice." },
      { q: "How is my score calculated?", a: "Score is based on successful packet captures multiplied by your current streak combo, minus penalties for missed or corrupted packets." },
      { q: "Does it save my high score?", a: "Yes, your personal best score is safely stored in your browser's local storage so you can beat it anytime." }
    ],
  },
    {
    slug: "claymation-stop-motion-builder",
    title: "Claymation Studio",
    description: "Snap frames, morph clay blobs, and playback your own handmade 60fps browser stop-motion animation.",
    category: "Generator",
    tags: ["animation","threejs-style","stop-motion","creative-tool"],
    emoji: "🎨",
    createdAt: "2026-12-29",
    article: `## Unleash Your Inner Animator with Claymation Studio

Bring classic stop-motion craft into the digital browser age with Claymation Studio. Inspired by modern artistic rendering trends and classic hand-crafted claymation, this browser micro-tool lets you sculpt digital clay blobs, pose them across frames, and play back your creations instantly.

Whether you are sketching out a looping creature animation, prototyping physics movements, or just having fun morphing colorful blobs, our intuitive timeline and onion-skinning helper make frame-by-frame animation seamless and delightful.

## How to Use It

- **Sculpting**: Click or drag on the canvas to place and shape colorful clay blobs in your workspace.
- **Capture Frame**: Once your scene is ready, click 'Capture Frame' to record it into your animation timeline.
- **Adjust FPS**: Use the speed controls to test your animation at 2, 6, or 12 frames per second.
- **Onion Skin**: Enable onion skin view to see a faded preview of your previous frame for smooth motion continuity.

## Tips for Great Animations

- Make subtle adjustments between frames rather than large jumps for smoother motion.
- Mix and match clay colors to create dynamic character transformations.
- Use the clear button to wipe your slate clean when starting a brand new sequence.`,
    faqs: [
      { q: "Can I save my animations?", a: "Animations are stored in your active session. You can preview, loop, and step through every frame instantly." },
      { q: "How do I remove a bad frame?", a: "You can clear the entire sequence or use the frame slider to review and overwrite specific frames." },
      { q: "Is this tool mobile-friendly?", a: "Yes! You can use touch gestures to paint and sculpt clay directly on phones and tablets." },
      { q: "What is onion skinning?", a: "Onion skinning displays a translucent ghost image of the previous frame so you can align your next movement perfectly." }
    ],
  },
    {
    slug: "ligature-liar-detector",
    title: "Ligature Liar Detector",
    description: "Spot the hidden trap words rigged with sneaky text ligatures before your terminal overflows!",
    category: "Arcade",
    tags: ["typography","reflex","security","puzzle"],
    emoji: "🔤",
    createdAt: "2026-12-30",
    article: `## Unmask the Deceptive Typography

Welcome to the ultimate test of optical precision and security vigilance. In the modern web landscape, text ligatures can sometimes hide unexpected surprises or malicious visual tricks. Ligature Liar Detector challenges you to scan streams of fast-moving code and terminal logs, instantly spotting strings that utilize deceptive font ligatures before they compromise your system.

## How to Play

- Watch the scrolling terminal lines filled with technical terms, code snippets, and system logs.
- Identify words that contain hidden or abnormal character combinations and ligatures.
- Click or tap the rogue words instantly to purge them from the buffer.
- Avoid false positives! Clicking standard text will drain your stability meter.
- Survive as many waves as possible and climb the global score ranks.

## Pro Tips for High Scores

- Train your peripheral vision to detect irregular spacing shifts caused by font rendering.
- Keep an eye on the stability gauge at the top; panic clicking leads to rapid failure.
- As the speed increases in later waves, prioritize high-value targets with complex symbols.`,
    faqs: [
      { q: "What is a text ligature?", a: "A ligature happens when two or more letters are joined into a single glyph, sometimes altering how text is visually parsed." },
      { q: "How do I know a word is rigged?", a: "Rigged words exhibit subtle visual distortion, unusual spacing, or conflicting character sets within the terminal feed." },
      { q: "Is this game mobile-friendly?", a: "Yes! You can tap rogue words directly on your smartphone or tablet touchscreen." },
      { q: "Does this require any downloads?", a: "No downloads or external dependencies are needed. Everything runs directly inside your web browser." }
    ],
  },
    {
    slug: "picgrep-sift-challenge",
    title: "Picgrep Sift Challenge",
    description: "Fast-paced visual OCR & pattern extraction game inspired by modern CLI media grep utilities.",
    category: "Arcade",
    tags: ["visual-ocr","cli-grep","reflex-arcade","pattern-matching"],
    emoji: "🔍",
    createdAt: "2026-12-31",
    article: `## Master Visual Grep in the Picgrep Sift Challenge

Welcome to the Picgrep Sift Challenge, a fast-paced arcade mini-game inspired by modern media grep utilities and high-speed visual data analysis. In an era where automated bots flood networks with AI-generated images and spam, elite analysts must quickly scan incoming visual feeds to extract target tokens, clear out anomalies, and preserve network integrity.

Designed for quick reflex testing and sharp visual pattern recognition, this game challenges you to sift through streams of pixel art icons, match specific cryptographic patterns, and avoid corrupted data blocks before your timer runs out.

## How to Play

- **Analyze the Prompt:** Look at the target criteria displayed at the top of your screen for each wave.
- **Scan the Grid:** Review the incoming visual data nodes quickly.
- **Filter & Sift:** Click on the matching nodes that satisfy the prompt while ignoring noise and corrupted signals.
- **Rack Up Streaks:** Maintain high accuracy to build score multipliers and trigger bonus time.

## Pro Tips for High Scores

- **Don't Rush Blindly:** Hitting corrupted penalty nodes resets your combo multiplier immediately.
- **Pattern Chunking:** Scan corners and center rapidly rather than tracking single items.
- **Stay Calm Under Pressure:** The speed increases with every successful wave, so deep breaths help maintain precision.`,
    faqs: [
      { q: "What is Picgrep Sift Challenge?", a: "It's an interactive reflex arcade game inspired by CLI media grep tools and rapid visual data filtration." },
      { q: "How do I score points?", a: "Points are awarded for correctly identifying matching visual nodes based on the wave prompt while avoiding penalties." },
      { q: "Can I play on mobile devices?", a: "Yes! The game fully supports touch interactions on smartphones and tablets." },
      { q: "Is there any installation required?", a: "None at all. It runs entirely inside your modern web browser as a self-contained React component." }
    ],
  },
    {
    slug: "toywire-trojan-intercept",
    title: "Toywire: Trojan Intercept",
    description: "Sniff out covert outbound cellular packets from compromised smart toys before secret data leaks.",
    category: "Arcade",
    tags: ["firewall","cybersecurity","retro-arcade","rhythm"],
    emoji: "🧸",
    createdAt: "2027-01-01",
    article: `## Rogue Telemetry on the Airwaves

Cheap smart gadgets and counterfeit toys frequently hide covert firmware routines engineered to phone home, quietly transmitting location telemetry, audio recordings, or SMS relays without user consent. In **Toywire: Trojan Intercept**, you step into the role of a hardware security researcher armed with a Software-Defined Radio (SDR) firewall.

Your task is to monitor four active frequency bands and neutralize covert exfiltration packets before they hit the uplink tower, while allowing benign sync heartbeats to pass unhindered.

## How to Play

- **Inspect Incoming Data**: Packets traverse down four frequency lanes (433MHz, 868MHz, 915MHz, and 2.4GHz).
- **Identify Payloads**: Red Trojan packets carry covert exfiltration payloads and must be zapped. Cyan Heartbeat packets are authentic operational telemetry and must reach the gateway untouched.
- **Fire the Interceptor**: Press keys **A, S, D, F** or **1, 2, 3, 4** (or tap the corresponding bottom triggers on mobile) when a Trojan packet crosses into the trigger zone.
- **Survive the Surge**: Letting Trojan packets leak raises the Compromise Meter. Intercepting a benign packet damages firewall integrity. Prevent the breach meter from reaching 100%!

## Pro Analyst Tips

- **Target the Danger Zone**: Zapping packets directly inside the glowing target reticle yields Critical Overclock combos and bonus score multipliers.
- **Watch for Burst Clusters**: As security difficulty ramps up, micro-controllers dump exfiltration bursts across adjacent frequencies in tight cascades.
- **Patience Beats Mashing**: Blindly spamming all lanes guarantees you will vaporize benign packets, rapidly burning through your firewall credits.`,
    faqs: [
      { q: "What happens if I zap a cyan packet?", a: "Cyan packets represent benign device heartbeats. Zapping them penalizes your score, breaks your current combo streak, and destabilizes system stability." },
      { q: "Can I play on touchscreen devices?", a: "Yes! The bottom trigger buttons in each lane are fully touch-enabled with responsive multi-touch support." },
      { q: "How does the combo multiplier work?", a: "Every consecutive correct Trojan packet intercepted without errors builds your combo meter up to 4x, drastically increasing high scores." },
      { q: "Does audio need headphones?", a: "The built-in Web Audio synthesizer produces custom retro RF sound effects and zap pulses, but the game is fully playable muted." }
    ],
  },
    {
    slug: "radar-ping-intercept",
    title: "Radar Pulse Intercept",
    description: "Tune your high-gain home radar beam to ping, identify, and lock onto stealth targets before overload.",
    category: "Reflex",
    tags: ["radar","intercept","reflex-game","arcade-scan"],
    emoji: "📡",
    createdAt: "2027-01-02",
    article: `## Master the Kilowatt Sweep

Inspired by DIY high-power phase-array builds, Radar Pulse Intercept places you behind the phosphor screen of an experimental sweeping array. Hostile stealth probes, erratic drones, and micro-targets streak through your sector. Your job is to align the emission sweep angle, modulate signal pulses, and lock onto targets before energy spikes blow out your capacitor banks.

## How to Play

- Sweep Control: Move your mouse or drag on mobile across the circular PPI display to aim your scanning beam.
- Pulse Ping: Tap Space or click the active scan button to unleash a high-frequency microwave burst.
- Echo Target Lock: Ghost bogeys illuminate briefly upon beam contact. Ping them while centered in your sweep cone to lock and neutralize them.
- Heat & Overload: Firing indiscriminately builds magnetron thermal load. Keep heat below 100% or your transmitter will enter emergency cooling for 3 critical seconds.

## Pro Radar Operator Tips

- Watch the Doppler rings: Inner concentric rings indicate high-speed closing vectors that deal heavy breach damage.
- Combo Sweeps: Catching multiple targets in a single focused pulse multiplies your score and instantly cools the transmitter by 15%.
- Predictive Lead: High-speed bogeys curve dynamically; lead your cone slightly ahead of their trailing vector echo for clean center hits.`,
    faqs: [
      { q: "What controls the radar beam angle?", a: "Move your mouse or slide your finger across the radar display; the antenna sweep tracks your cursor position instantly." },
      { q: "How does target neutralization work?", a: "Targets reveal themselves in the ambient sweep. Tap Space or click Ping when they are inside your emitter's highlighted sweep cone to destroy them." },
      { q: "What happens when the capacitor overheats?", a: "Overheating triggers a 3-second lockout lock where pinging is disabled while targets continue advancing toward your array perimeter." },
      { q: "Can I play Radar Pulse Intercept on mobile?", a: "Yes, full touch support is built in. Drag to orient the beam and tap the big Ping button with your other thumb." }
    ],
  },
  // @@REGISTRY_INSERT@@  (the daily generator appends new tools above this line)
];

/* ------------------------------------------------------------------ */
/*  Derived helpers used across the app                                */
/* ------------------------------------------------------------------ */

/** All tools, newest first (ties keep registry order). */
export function getAllTools(): ToolMeta[] {
  return [...tools].sort((a, b) => {
    if (a.createdAt === b.createdAt) return 0;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export function getToolBySlug(slug: string): ToolMeta | undefined {
  return tools.find((t) => t.slug === slug);
}

export function getCategories(): string[] {
  const set = new Set<string>();
  tools.forEach((t) => set.add(t.category));
  return ["All", ...Array.from(set).sort()];
}
