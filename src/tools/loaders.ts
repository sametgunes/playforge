import type { ToolLoader } from "./types";

/**
 * ────────────────────────────────────────────────────────────────────────
 *  TOOL LOADERS (client-safe)
 *
 *  Maps each tool slug to a dynamic import of its React component. This is
 *  kept separate from registry.ts because loader *functions* cannot be passed
 *  from Server Components to Client Components — the ToolPlayer (a client
 *  component) imports this map directly and looks the loader up by slug.
 *
 *  The daily generator appends new loaders at the insertion anchor below.
 * ────────────────────────────────────────────────────────────────────────
 */
export const loaders: Record<string, ToolLoader> = {
  "reaction-cps-test": () => import("./reaction-cps/Component"),
  "neon-memory-matrix": () => import("./memory-matrix/Component"),
  "image-compressor-webp": () => import("./image-compressor/Component"),
    "cell-cluster-lab": () => import("./cell-cluster-lab/Component"),
    "quantum-wireguard-tunnel": () => import("./quantum-wireguard-tunnel/Component"),
    "tensor-shift-puzzle": () => import("./tensor-shift-puzzle/Component"),
    "lattice-vault-quantum-defense": () => import("./lattice-vault-quantum-defense/Component"),
    "cartwheel-serpentine": () => import("./cartwheel-serpentine/Component"),
    "dark-fiber-critter-cam": () => import("./dark-fiber-critter-cam/Component"),
    "rampocalypse-memory-purge": () => import("./rampocalypse-memory-purge/Component"),
    "prompt-breach-defense": () => import("./prompt-breach-defense/Component"),
    "nodemesh-fault-bypass": () => import("./nodemesh-fault-bypass/Component"),
    "beacon-breach": () => import("./beacon-breach/Component"),
    "cryo-pulse-thermal-defense": () => import("./cryo-pulse-thermal-defense/Component"),
    "seismokey-sensor-spy": () => import("./seismokey-sensor-spy/Component"),
    "loop-engineer-synth": () => import("./loop-engineer-synth/Component"),
    "cloud-strata-glider": () => import("./cloud-strata-glider/Component"),
    "md5-auth-bypass": () => import("./md5-auth-bypass/Component"),
    "sdr-wavelock": () => import("./sdr-wavelock/Component"),
    "swarm-triage": () => import("./swarm-triage/Component"),
    "rabbit-hole-hyperdive": () => import("./rabbit-hole-hyperdive/Component"),
    "tokenizer-sieve-challenge": () => import("./tokenizer-sieve-challenge/Component"),
    "hypervisor-vm-triage": () => import("./hypervisor-vm-triage/Component"),
    "graffiti-wall-scroller": () => import("./graffiti-wall-scroller/Component"),
    "skyshield-vector-intercept": () => import("./skyshield-vector-intercept/Component"),
    "eyeball-sync-firefox": () => import("./eyeball-sync-firefox/Component"),
    "hash-hash-collision": () => import("./hash-hash-collision/Component"),
    "starlink-terminal-hack": () => import("./starlink-terminal-hack/Component"),
    "claymation-stop-motion-builder": () => import("./claymation-stop-motion-builder/Component"),
    "ligature-liar-detector": () => import("./ligature-liar-detector/Component"),
    "picgrep-sift-challenge": () => import("./picgrep-sift-challenge/Component"),
    "toywire-trojan-intercept": () => import("./toywire-trojan-intercept/Component"),
    "radar-ping-intercept": () => import("./radar-ping-intercept/Component"),
  // @@LOADER_INSERT@@ (the daily generator appends new loaders above this line)
};

export function getLoader(slug: string): ToolLoader | undefined {
  return loaders[slug];
}
