import type { ComponentType } from "react";

/** High-level grouping used by the category filter on the home page. */
export type ToolCategory =
  | "Arcade"
  | "Puzzle"
  | "Reflex"
  | "Brain"
  | "Tool"
  | "Generator";

/** One FAQ entry — rendered on the play page AND emitted as FAQPage JSON-LD. */
export interface FaqItem {
  q: string;
  a: string;
}

/**
 * Serializable metadata for one app (game or tool).
 *
 * IMPORTANT: every field here must be JSON-serializable so these objects can be
 * passed from Server Components to Client Components. The lazy component loader
 * is intentionally NOT part of this type — it lives in `loaders.ts` keyed by
 * slug, because functions cannot cross the server/client boundary.
 */
export interface ToolMeta {
  /** URL-safe unique id, used as /play/[slug]. */
  slug: string;
  /** Display title, e.g. "Neon Memory Matrix". */
  title: string;
  /** One-line hook shown on the card. */
  description: string;
  /** Category for filtering. */
  category: ToolCategory;
  /** 1–4 short tags for SEO + chips. */
  tags: string[];
  /** A single emoji used as the card thumbnail (fast, no asset pipeline). */
  emoji: string;
  /** ISO date (YYYY-MM-DD) the tool was added. Newest sorts first. */
  createdAt: string;
  /** Marks the hand-crafted launch apps so they always stay pinned/featured. */
  featured?: boolean;
  /**
   * SEO article shown under the embed. Markdown-lite: paragraphs separated by
   * blank lines, and lines starting with "## " become subheadings.
   */
  article: string;
  /** FAQ entries (also emitted as JSON-LD). */
  faqs: FaqItem[];
}

/** A lazy loader for a tool's playable React component. */
export type ToolLoader = () => Promise<{ default: ComponentType }>;

/**
 * A registry entry: serializable metadata plus its (non-serializable) loader.
 * Server code uses this; client components receive only the `ToolMeta` part.
 */
export interface ToolEntry extends ToolMeta {
  /** Lazy loader for the playable component (server-side use only). */
  load: ToolLoader;
}

/** The shape every tool's React component should satisfy (no required props). */
export type ToolComponent = ComponentType<Record<string, never>>;
