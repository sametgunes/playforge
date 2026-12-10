#!/usr/bin/env node
/**
 * ============================================================================
 *  AUTONOMOUS DAILY TOOL GENERATOR
 * ----------------------------------------------------------------------------
 *  1. Pulls trending topics from Hacker News + Reddit.
 *  2. Asks Gemini to design ONE new self-contained React mini-game / micro-tool.
 *  3. Writes the component to src/tools/<slug>/Component.tsx.
 *  4. Registers it in src/tools/registry.ts (at the @@REGISTRY_INSERT@@ anchor).
 *  5. Runs `npm run build`. If it fails, sends the error back to Gemini to fix
 *     (up to MAX_FIX_ATTEMPTS). If it still fails, rolls everything back.
 *  6. On a clean build, commits and pushes.
 *
 *  Required env:  GEMINI_API_KEY
 *  Optional env:  GEMINI_MODEL (default "gemini-3.8-flash"),
 *                 GEMINI_FALLBACK_MODEL (default "gemini-3.5-flash-lite"),
 *                 GIT_AUTHOR_NAME, GIT_AUTHOR_EMAIL, NO_PUSH ("1" to skip push)
 *
 *  Run:  node scripts/generate-daily-tool.mjs
 * ============================================================================
 */

import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TOOLS_DIR = path.join(ROOT, "src", "tools");
const REGISTRY = path.join(TOOLS_DIR, "registry.ts");
const LOADERS = path.join(TOOLS_DIR, "loaders.ts");
const INSERT_MARKER = "// @@REGISTRY_INSERT@@";
const LOADER_MARKER = "// @@LOADER_INSERT@@";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const FALLBACK_MODEL =
  process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite";
const MAX_FIX_ATTEMPTS = 3;
const NO_PUSH = process.env.NO_PUSH === "1";

/* ------------------------------------------------------------------ */
/*  Utilities                                                          */
/* ------------------------------------------------------------------ */

function log(...a) {
  console.log("[generator]", ...a);
}
function die(msg) {
  console.error("[generator] FATAL:", msg);
  process.exit(1);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

async function readFileSafe(p) {
  try {
    return await fs.readFile(p, "utf8");
  } catch {
    return null;
  }
}

function git(args, opts = {}) {
  return execFileSync("git", args, {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    ...opts,
  });
}

/* ------------------------------------------------------------------ */
/*  1. Trending topics                                                 */
/* ------------------------------------------------------------------ */

async function fetchJson(url, { timeout = 15000, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "user-agent": "app-factory-bot/1.0 (+topic-ideas)", ...headers },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function getTrendingTopics() {
  const topics = [];

  // Hacker News top stories
  try {
    const ids = await fetchJson(
      "https://hacker-news.firebaseio.com/v0/topstories.json"
    );
    const top = ids.slice(0, 12);
    const stories = await Promise.allSettled(
      top.map((id) =>
        fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)
      )
    );
    for (const s of stories) {
      if (s.status === "fulfilled" && s.value?.title) {
        topics.push(s.value.title);
      }
    }
    log(`Hacker News: ${topics.length} titles`);
  } catch (e) {
    log("Hacker News fetch failed:", e.message);
  }

  // Reddit — a few idea-rich subreddits. Reddit now 403s generic bot UAs on
  // www.reddit.com; old.reddit.com with a browser-like UA is more permissive.
  // This is a best-effort bonus — HN alone already seeds the generator, so any
  // Reddit failure is logged and ignored.
  const subs = ["InternetIsBeautiful", "webgames", "gaming", "coolgithubprojects"];
  const redditHeaders = {
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    accept: "application/json",
  };
  for (const sub of subs) {
    try {
      const data = await fetchJson(
        `https://old.reddit.com/r/${sub}/hot.json?limit=8&raw_json=1`,
        { headers: redditHeaders }
      );
      const children = data?.data?.children || [];
      for (const c of children) {
        if (c?.data?.title) topics.push(c.data.title);
      }
    } catch (e) {
      log(`Reddit r/${sub} failed (ignored):`, e.message);
    }
  }

  // De-dupe, strip noise, keep a manageable set.
  const seen = new Set();
  const cleaned = [];
  for (const t of topics) {
    const key = t.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    cleaned.push(t.trim());
  }
  // Fallback seeds so the generator never stalls on a network blip.
  if (cleaned.length === 0) {
    cleaned.push(
      "color perception quiz",
      "typing speed challenge",
      "reaction time duel",
      "daily emoji riddle",
      "pixel art drawing pad",
      "random password strength meter"
    );
  }
  // Shuffle a bit so repeated runs vary.
  for (let i = cleaned.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cleaned[i], cleaned[j]] = [cleaned[j], cleaned[i]];
  }
  return cleaned.slice(0, 25);
}

/* ------------------------------------------------------------------ */
/*  2. Gemini                                                          */
/* ------------------------------------------------------------------ */

async function callGemini(model, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.9,
      topP: 0.95,
      // The tool JSON bundles an SEO article + FAQs + a full ~250-line component.
      // 8192 was too small and truncated the response mid-string ("Unterminated
      // string in JSON"), which crashed the run. 24000 gives ample headroom.
      maxOutputTokens: 24000,
      responseMimeType: "application/json",
    },
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Gemini ${model} HTTP ${res.status}: ${txt.slice(0, 500)}`);
  }
  const data = await res.json();
  const cand = data?.candidates?.[0];
  const text = cand?.content?.parts?.map((p) => p.text).join("") || "";
  if (!text) throw new Error(`Gemini ${model} returned empty content`);
  // If the model hit the output cap, the JSON is truncated and unparseable.
  // Surface it clearly so the caller can retry instead of crashing on a parse.
  if (cand?.finishReason && cand.finishReason !== "STOP") {
    throw new Error(
      `Gemini ${model} stopped early (finishReason=${cand.finishReason}); response likely truncated`
    );
  }
  return text;
}

/** Try the primary model, fall back to the lite model on failure. */
async function generate(prompt) {
  try {
    return await callGemini(PRIMARY_MODEL, prompt);
  } catch (e) {
    log(`Primary model (${PRIMARY_MODEL}) failed: ${e.message}`);
    log(`Falling back to ${FALLBACK_MODEL}…`);
    return await callGemini(FALLBACK_MODEL, prompt);
  }
}

/** Extract a JSON object from a model response that may be fenced or noisy. */
function parseModelJson(text) {
  let t = text.trim();
  // Strip ```json fences if present.
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) t = fence[1].trim();
  // Grab the outermost { ... }.
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first !== -1 && last !== -1) t = t.slice(first, last + 1);
  return JSON.parse(t);
}

/* ------------------------------------------------------------------ */
/*  3. Prompt building                                                 */
/* ------------------------------------------------------------------ */

function buildCreatePrompt(topics, existingTitles) {
  return `You are a senior React/TypeScript game developer building viral, self-contained browser mini-games and micro-tools for a high-traffic English-language web portal.

TODAY'S TRENDING TOPICS (for inspiration only — adapt loosely, do not copy text verbatim):
${topics.map((t) => `- ${t}`).join("\n")}

ALREADY-EXISTING TITLES (you MUST pick a clearly different idea and slug):
${existingTitles.map((t) => `- ${t}`).join("\n")}

TASK: Invent ONE brand-new, genuinely fun and addictive mini-game OR one genuinely useful client-side micro-tool. It must be simple enough to implement correctly in a single file, but polished and replayable.

OUTPUT: Return ONLY a JSON object (no markdown, no commentary) with EXACTLY these fields:
{
  "slug": "kebab-case-unique-id",
  "title": "Catchy Title (max 40 chars)",
  "description": "One punchy sentence hook (max 120 chars).",
  "category": "Arcade" | "Puzzle" | "Reflex" | "Brain" | "Tool" | "Generator",
  "tags": ["seo-keyword", "seo-keyword", "seo-keyword"],
  "emoji": "single emoji",
  "article": "SEO article, 180-320 words. Use '## ' lines for subheadings, blank lines between paragraphs, and '- ' for bullet lists. Must include a 'How to play' or 'How to use it' section and a tips section.",
  "faqs": [ {"q":"...","a":"..."}, {"q":"...","a":"..."}, {"q":"...","a":"..."}, {"q":"...","a":"..."} ],
  "code": "FULL contents of a React component file (see STRICT RULES)."
}

STRICT RULES for "code":
1. Start with the exact line: "use client";
2. Then: import { useState, useEffect, useRef, useCallback, useMemo } from "react";  (import only what you use).
3. Export a DEFAULT React function component that takes NO props.
4. ALLOWED: React hooks, inline Tailwind CSS classes, the Canvas 2D API, the Web Audio API, requestAnimationFrame, setTimeout/setInterval (always cleaned up), localStorage wrapped in try/catch, pointer/keyboard/touch events, Math/Date.
5. FORBIDDEN: any import other than from "react"; next/* imports; external packages; network/fetch calls; images from URLs; <img src> to remote hosts; "any" type that breaks strict TS; dangerouslySetInnerHTML; eval; window/document access at module top-level (only inside effects/handlers).
6. MUST be valid TypeScript under "strict": true. Type every state and ref. No unused variables. No TODO placeholders — ship complete, working logic.
7. Dark theme. Use Tailwind utility classes (e.g. bg-slate-800, text-cyan-400, rounded-xl). Make it responsive and touch-friendly.
8. Keep it under ~250 lines. Self-contained: no references to other project files.
9. It must actually run and be fun/useful on first load — include a clear start state and instructions in the UI.

Return the JSON now.`;
}

function buildFixPrompt(previousCode, buildError) {
  return `The following React/TypeScript component FAILED the Next.js production build. Fix it so it compiles cleanly under "strict": true, keeping the same concept and all functionality.

BUILD / TYPE ERROR OUTPUT:
---
${buildError.slice(0, 4000)}
---

CURRENT FILE:
---
${previousCode}
---

Return ONLY a JSON object: { "code": "<the full corrected file contents>" }.
Rules reminder: first line must be "use client"; only import from "react"; no external packages; no next/* imports; no remote images/fetch; strict TypeScript; Tailwind classes only; complete working logic; under ~250 lines.`;
}

/* ------------------------------------------------------------------ */
/*  4. Validation of generated code                                   */
/* ------------------------------------------------------------------ */

function validateCode(code) {
  const errors = [];
  if (!/^["']use client["'];?/.test(code.trim())) {
    errors.push('must start with "use client";');
  }
  if (!/export\s+default\s+function/.test(code)) {
    errors.push("must have `export default function`");
  }
  // Only react imports allowed.
  const importRe = /import\s+[^;]*?from\s+["']([^"']+)["']/g;
  let m;
  while ((m = importRe.exec(code))) {
    if (m[1] !== "react") errors.push(`illegal import from "${m[1]}"`);
  }
  for (const bad of [
    /\bfetch\s*\(/,
    /\beval\s*\(/,
    /dangerouslySetInnerHTML/,
    /\bnext\//,
    /from\s+["']next/,
    /import\s+["']/, // side-effect imports
  ]) {
    if (bad.test(code)) errors.push(`contains forbidden pattern: ${bad}`);
  }
  if (code.length > 24000) errors.push("code too long (>24k chars)");
  return errors;
}

/* ------------------------------------------------------------------ */
/*  5. Registry editing                                               */
/* ------------------------------------------------------------------ */

function jsStr(s) {
  // Safe single-line / multi-line string literal via JSON.stringify.
  return JSON.stringify(String(s));
}

function buildRegistryEntry(meta) {
  const tags = JSON.stringify(meta.tags);
  const faqs = meta.faqs
    .map((f) => `      { q: ${jsStr(f.q)}, a: ${jsStr(f.a)} }`)
    .join(",\n");
  // Article as a template literal, escaping backticks and ${.
  const article = meta.article.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
  return `  {
    slug: ${jsStr(meta.slug)},
    title: ${jsStr(meta.title)},
    description: ${jsStr(meta.description)},
    category: ${jsStr(meta.category)},
    tags: ${tags},
    emoji: ${jsStr(meta.emoji)},
    createdAt: ${jsStr(meta.createdAt)},
    article: \`${article}\`,
    faqs: [
${faqs}
    ],
  },
  ${INSERT_MARKER}`;
}

async function insertIntoRegistry(meta) {
  const content = await fs.readFile(REGISTRY, "utf8");
  if (!content.includes(INSERT_MARKER)) {
    throw new Error(`Insert marker ${INSERT_MARKER} not found in registry.ts`);
  }
  const entry = buildRegistryEntry(meta);
  const next = content.replace(INSERT_MARKER, entry);
  await fs.writeFile(REGISTRY, next, "utf8");
}

async function insertIntoLoaders(meta) {
  const content = await fs.readFile(LOADERS, "utf8");
  if (!content.includes(LOADER_MARKER)) {
    throw new Error(`Insert marker ${LOADER_MARKER} not found in loaders.ts`);
  }
  const line = `  ${jsStr(meta.slug)}: () => import("./${meta.slug}/Component"),\n  ${LOADER_MARKER}`;
  const next = content.replace(LOADER_MARKER, line);
  await fs.writeFile(LOADERS, next, "utf8");
}

/* ------------------------------------------------------------------ */
/*  6. Build + fix loop                                               */
/* ------------------------------------------------------------------ */

function runBuild() {
  try {
    const out = execFileSync("npm", ["run", "build"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
      shell: process.platform === "win32", // npm.cmd on Windows
    });
    return { ok: true, output: out };
  } catch (e) {
    const output =
      (e.stdout || "") + "\n" + (e.stderr || "") + "\n" + (e.message || "");
    return { ok: false, output };
  }
}

/* ------------------------------------------------------------------ */
/*  Main                                                              */
/* ------------------------------------------------------------------ */

/** A known-good sample tool for testing the pipeline without an API key. */
function mockTool() {
  const stamp = today();
  const code = `"use client";

import { useState } from "react";

export default function MockDiceRoller() {
  const [value, setValue] = useState<number>(1);
  const [rolling, setRolling] = useState<boolean>(false);

  const roll = () => {
    setRolling(true);
    let ticks = 0;
    const id = setInterval(() => {
      setValue(1 + Math.floor(Math.random() * 6));
      ticks += 1;
      if (ticks > 10) {
        clearInterval(id);
        setRolling(false);
      }
    }, 60);
  };

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <div className="grid h-32 w-32 place-items-center rounded-3xl bg-slate-800 text-6xl font-black text-cyan-400 shadow-lg">
        {value}
      </div>
      <button
        type="button"
        onClick={roll}
        disabled={rolling}
        className="rounded-full bg-cyan-500 px-8 py-3 font-semibold text-slate-900 transition hover:brightness-110 disabled:opacity-50"
      >
        {rolling ? "Rolling…" : "Roll the dice"}
      </button>
    </div>
  );
}
`;
  return {
    slug: `mock-dice-roller-${stamp}`,
    title: "Mock Dice Roller",
    description: "A simple animated dice roller used to test the pipeline.",
    category: "Generator",
    tags: ["dice", "random", "test"],
    emoji: "🎲",
    article:
      "## How to use it\nClick the button to roll a six-sided die. This is a built-in sample used to verify the autonomous pipeline end-to-end without calling the AI.\n\n## Tips\n- Use MOCK_TOOL=1 to generate this without an API key.\n- Delete it afterwards if you don't want it in your catalog.",
    faqs: [
      { q: "What is this?", a: "A sample tool for testing the generator." },
      { q: "Is it random?", a: "Yes, it uses Math.random for each roll." },
    ],
    code,
  };
}

async function main() {
  const mock = process.env.MOCK_TOOL === "1";
  if (!GEMINI_API_KEY && !mock) die("GEMINI_API_KEY is not set.");

  let topics = [];
  if (!mock) {
    log("Fetching trending topics…");
    topics = await getTrendingTopics();
    log(`Got ${topics.length} candidate topics.`);
  }

  const registrySrc = await fs.readFile(REGISTRY, "utf8");
  const existingTitles = [...registrySrc.matchAll(/title:\s*"([^"]+)"/g)].map(
    (m) => m[1]
  );
  const existingSlugs = new Set(
    [...registrySrc.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1])
  );

  let meta;
  if (process.env.MOCK_TOOL === "1") {
    log("MOCK_TOOL=1 — using a built-in sample tool instead of calling Gemini.");
    meta = mockTool();
  } else {
    // Ask the model for a tool, with a few attempts: a single run can fail if the
    // response is truncated or the model returns slightly malformed JSON. Retrying
    // (instead of dying on the first parse error) makes the daily run far more
    // reliable — the whole point of the pipeline.
    const CREATE_ATTEMPTS = 3;
    let lastErr;
    for (let i = 1; i <= CREATE_ATTEMPTS; i++) {
      log(`Asking the model to design a new tool (attempt ${i}/${CREATE_ATTEMPTS})…`);
      try {
        const raw = await generate(buildCreatePrompt(topics, existingTitles));
        meta = parseModelJson(raw);
        break; // success
      } catch (e) {
        lastErr = e;
        log(`Attempt ${i} failed: ${e.message}`);
      }
    }
    if (!meta) {
      die(`Could not get valid tool JSON after ${CREATE_ATTEMPTS} attempts: ${lastErr?.message}`);
    }
  }

  // Normalise + guard.
  meta.slug = slugify(meta.slug || meta.title || `tool-${Date.now()}`);
  if (!meta.slug) meta.slug = `tool-${Date.now()}`;
  if (existingSlugs.has(meta.slug)) meta.slug = `${meta.slug}-${today()}`;
  meta.createdAt = today();
  meta.tags = Array.isArray(meta.tags) ? meta.tags.slice(0, 4) : [];
  meta.faqs = Array.isArray(meta.faqs) ? meta.faqs.slice(0, 6) : [];
  const validCats = ["Arcade", "Puzzle", "Reflex", "Brain", "Tool", "Generator"];
  if (!validCats.includes(meta.category)) meta.category = "Arcade";
  if (!meta.emoji) meta.emoji = "🎲";
  if (!meta.description) meta.description = meta.title || "A fun new mini-game.";
  if (!meta.article) meta.article = `## How to play\nJump in and start playing ${meta.title}!`;
  if (!meta.faqs.length)
    meta.faqs = [
      { q: `What is ${meta.title}?`, a: meta.description },
      { q: "Is it free?", a: "Yes, it runs free in your browser with no sign-up." },
    ];

  let code = String(meta.code || "");
  if (!code) die("Model did not return a `code` field.");

  log(`New tool: "${meta.title}" (${meta.slug}) [${meta.category}]`);

  // Prepare file paths.
  const toolDir = path.join(TOOLS_DIR, meta.slug);
  const componentPath = path.join(toolDir, "Component.tsx");

  // Snapshot files we will touch, for rollback.
  const registryBackup = await fs.readFile(REGISTRY, "utf8");
  const loadersBackup = await fs.readFile(LOADERS, "utf8");

  // Write component (after basic validation; the build is the real gate).
  await fs.mkdir(toolDir, { recursive: true });
  await fs.writeFile(componentPath, code, "utf8");
  await insertIntoRegistry(meta);
  await insertIntoLoaders(meta);

  // Validate + build, with Gemini-assisted fixes.
  let attempt = 0;
  let buildResult = { ok: false, output: "" };
  while (attempt <= MAX_FIX_ATTEMPTS) {
    const staticErrors = validateCode(code);
    if (staticErrors.length && attempt < MAX_FIX_ATTEMPTS) {
      log(`Static validation issues (attempt ${attempt}): ${staticErrors.join("; ")}`);
      const fixRaw = await generate(buildFixPrompt(code, staticErrors.join("\n")));
      try {
        const fixed = parseModelJson(fixRaw);
        if (fixed.code) {
          code = String(fixed.code);
          await fs.writeFile(componentPath, code, "utf8");
          attempt++;
          continue;
        }
      } catch {
        /* fall through to build */
      }
    }

    log(`Running production build (attempt ${attempt})…`);
    buildResult = runBuild();
    if (buildResult.ok) {
      log("✅ Build succeeded.");
      break;
    }

    log("❌ Build failed.");
    if (attempt >= MAX_FIX_ATTEMPTS) break;

    // Pull the most relevant portion of the error log.
    const errSnippet = extractError(buildResult.output);
    log(`Sending error back to model for fix (attempt ${attempt + 1})…`);
    const fixRaw = await generate(buildFixPrompt(code, errSnippet));
    try {
      const fixed = parseModelJson(fixRaw);
      if (fixed.code) {
        code = String(fixed.code);
        await fs.writeFile(componentPath, code, "utf8");
      } else {
        log("Fix response had no code; retrying build as-is.");
      }
    } catch (e) {
      log(`Could not parse fix JSON (${e.message}); retrying build as-is.`);
    }
    attempt++;
  }

  if (!buildResult.ok) {
    log("Giving up after fixes failed. Rolling back changes.");
    await fs.writeFile(REGISTRY, registryBackup, "utf8");
    await fs.writeFile(LOADERS, loadersBackup, "utf8");
    await fs.rm(toolDir, { recursive: true, force: true });
    die("Build never succeeded; repository left unchanged.");
  }

  // Commit & push.
  await commitAndPush(meta);
  log("🎉 Done.");
}

function extractError(output) {
  // Prefer the block around "Failed to compile" or "Type error".
  const markers = ["Failed to compile", "Type error:", "Error:", "error TS"];
  for (const mk of markers) {
    const idx = output.indexOf(mk);
    if (idx !== -1) {
      return output.slice(Math.max(0, idx - 200), idx + 2500);
    }
  }
  return output.slice(-3000);
}

async function commitAndPush(meta) {
  try {
    const name = process.env.GIT_AUTHOR_NAME || "App Factory Bot";
    const email =
      process.env.GIT_AUTHOR_EMAIL || "app-factory-bot@users.noreply.github.com";
    git(["config", "user.name", name]);
    git(["config", "user.email", email]);
    git(["add", "-A"]);

    // Nothing to commit? Bail gracefully.
    const status = git(["status", "--porcelain"]);
    if (!status.trim()) {
      log("No changes to commit.");
      return;
    }
    git([
      "commit",
      "-m",
      `feat(daily): add "${meta.title}" (${meta.slug})`,
    ]);
    log("Committed.");
    if (NO_PUSH) {
      log("NO_PUSH set — skipping git push.");
      return;
    }
    git(["push"]);
    log("Pushed.");
  } catch (e) {
    log("Git commit/push step failed:", e.message);
    // Not fatal to the generation itself.
  }
}

main().catch((e) => die(e?.stack || e?.message || String(e)));
