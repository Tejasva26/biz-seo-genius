
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import { DEFAULT_INPUT, type BlogInput } from "./mock-seo";
import type { BlogArticle } from "./mock-seo";

const KEY = "seo_app_state_v1";
const PROFILE_KEY = "rankforge_profile_v1";

// The signed-in account. Saved data is kept separately for each one.
let owner = "";

export const userKey = (key: string) => `${key}:${owner}`;

// --------------------------------------------------
// Dashboard state and generation history
// --------------------------------------------------

export interface AppStats {
  blogs: number;
  keywords: number;
  clusters: number;
  localPacks: number;
  generations: {
    id: string;
    type: string;
    title: string;
    date: string;
  }[];
}

export interface AppState {
  input: BlogInput;
  topic?: string;
  stats: AppStats;
}

const initial: AppState = {
  input: DEFAULT_INPUT,
  stats: { blogs: 0, keywords: 0, clusters: 0, localPacks: 0, generations: [] },
};

function read(): AppState {
  if (typeof window === "undefined") return initial;

  try {
    const raw = localStorage.getItem(userKey(KEY));

    if (!raw) return initial;

    const parsed = JSON.parse(raw) as Partial<AppState>;

    return {
      ...initial,
      ...parsed,
      input: parsed.input ?? initial.input,
      stats: {
        ...initial.stats,
        ...parsed.stats,
        generations:
          parsed.stats?.generations ?? initial.stats.generations,
      },
    };
  } catch {
    return initial;
  }
}

function write(state: AppState) {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(userKey(KEY), JSON.stringify(state));
  } catch {
    console.warn("Could not save dashboard state.");
  }

  window.dispatchEvent(new CustomEvent("seo-state"));
}

export function useAppState() {
  const [state, setState] = useState<AppState>(initial);

  useEffect(() => {
    setState(read());

    const handleChange = () => setState(read());

    window.addEventListener("seo-state", handleChange);
    window.addEventListener("storage", handleChange);

    return () => {
      window.removeEventListener("seo-state", handleChange);
      window.removeEventListener("storage", handleChange);
    };
  }, []);

  return state;
}

export function trackGeneration(
  type: string,
  title: string,
  deltas: Partial<AppStats> = {},
) {
  const state = read();

  const stats: AppStats = {
    ...state.stats,
    blogs: state.stats.blogs + (deltas.blogs ?? 0),
    keywords: state.stats.keywords + (deltas.keywords ?? 0),
    clusters: state.stats.clusters + (deltas.clusters ?? 0),
    localPacks: state.stats.localPacks + (deltas.localPacks ?? 0),
    generations: [
      {
        id: `g${Date.now()}`,
        type,
        title,
        date: new Date().toISOString(),
      },
      ...state.stats.generations,
    ].slice(0, 12),
  };

  write({ ...state, stats });
}

// --------------------------------------------------
// Shared business profile
// --------------------------------------------------

export const PROFILE_FIELDS = {
  businessName: "Business Name",
  industry: "Industry",
  product: "Product / Service",
  audience: "Target Audience",
  city: "City",
  state: "State",
  country: "Country",
  address: "Business Address",
  website: "Website URL",
  focusTopic: "Primary SEO Topic",
};

export type Profile = Record<keyof typeof PROFILE_FIELDS, string>;

const emptyProfile: Profile = {
  businessName: "",
  industry: "",
  product: "",
  audience: "",
  city: "",
  state: "",
  country: "",
  address: "",
  website: "",
  focusTopic: "",
};

export function joinLocation(profile: Profile) {
  return [
    profile.city,
    profile.state,
    profile.country,
  ]
    .filter(Boolean)
    .join(", ");
}

export function splitLocation(value: string) {
  const parts = value
    .split(",")
    .map((part) => part.trim());

  if (parts.length >= 3) {
    return {
      city: parts[0] ?? "",
      state: parts[1] ?? "",
      country: parts.slice(2).join(", "),
    };
  }

  if (parts.length === 2) {
    return {
      city: parts[0] ?? "",
      state: "",
      country: parts[1] ?? "",
    };
  }

  return {
    city: parts[0] ?? "",
    state: "",
    country: "",
  };
}

// --------------------------------------------------
// Shared storage and subscription system
// --------------------------------------------------

const memory = new Map<string, string>();

const cache = new Map<
  string,
  {
    raw: string;
    value: unknown;
  }
>();

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (typeof window !== "undefined") {
    window.addEventListener("storage", listener);
  }

  return () => {
    listeners.delete(listener);

    if (typeof window !== "undefined") {
      window.removeEventListener("storage", listener);
    }
  };
}

function load(key: string): unknown {
  let raw = memory.get(key) ?? null;

  try {
    raw ??= localStorage.getItem(key);
  } catch {
    // Browser storage may be unavailable.
  }

  if (raw === null) return null;

  const cached = cache.get(key);

  if (cached?.raw === raw) {
    return cached.value;
  }

  let value: unknown = null;

  try {
    value = JSON.parse(raw);
  } catch {
    // Invalid stored JSON is treated as empty.
  }

  cache.set(key, { raw, value });

  return value;
}

function save(key: string, value: unknown) {
  const raw = JSON.stringify(value);

  try {
    localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    memory.set(key, raw);
    console.warn(
      "Browser storage unavailable. Data may not survive a reload.",
    );
  }

  cache.delete(key);
  emit();
}

// --------------------------------------------------
// Business profile storage and migration
// --------------------------------------------------

// Profiles saved by this version carry this marker and are never altered again.
const PROFILE_VERSION = 2;

// Sample values that earlier versions filled in automatically.
const LEGACY_DEFAULTS = {
  businessName: "BrightPath Digital",
  industry: "Digital Marketing",
  product: "SEO & Content Strategy Services",
  audience: "Growth-stage B2B SaaS founders",
  location: "Mumbai",
  topic: "AI-Powered SEO",
};

function pickProfile(source: Record<string, unknown>): Profile {
  const profile = { ...emptyProfile };

  for (const key of Object.keys(emptyProfile) as (keyof Profile)[]) {
    const value = source[key];
    if (typeof value === "string") profile[key] = value.trim();
  }

  return profile;
}

function loadProfile(): Profile {
  return pickProfile((load(userKey(PROFILE_KEY)) ?? {}) as Record<string, unknown>);
}

// Demo activity that earlier versions showed, and saved, as if it were real.
const DEMO_ACTIVITY: Record<string, string> = {
  g1: "The Complete Guide to AI-Powered SEO in Mumbai",
  g2: "AI-Powered SEO Pillar Guide",
  g3: "Best SEO Services in Mumbai",
};

function removeDemoActivity() {
  const state = read();
  const { stats } = state;
  const real = stats.generations.filter((item) => DEMO_ACTIVITY[item.id] !== item.title);

  if (real.length === stats.generations.length) return;

  // The demo counters were seeded together with the demo entries.
  const minus = (value: number, seed: number) => Math.max(0, value - seed);

  write({
    ...state,
    stats: {
      blogs: minus(stats.blogs, 3),
      keywords: minus(stats.keywords, 30),
      clusters: minus(stats.clusters, 2),
      localPacks: minus(stats.localPacks, 1),
      generations: real,
    },
  });
}

// One-time upgrade of data saved by earlier versions. Runs in the browser
// before any page renders. Generated results are not touched.
export function migrateProfile() {
  removeDemoActivity();

  const stored = load(userKey(PROFILE_KEY)) as Record<string, unknown> | null;

  if (stored?.["v"] === PROFILE_VERSION) return;

  const state = read();
  const old = (state.input ?? DEFAULT_INPUT) as BlogInput;
  const profile = pickProfile(
    stored ?? { ...old, ...splitLocation(old.location ?? "") },
  );

  // A user who entered their own business name may really be in Mumbai or in
  // Digital Marketing. The other sample values are never treated as confirmed.
  const ownName =
    profile.businessName !== "" &&
    profile.businessName !== LEGACY_DEFAULTS.businessName;

  if (!ownName) {
    profile.businessName = "";
    if (profile.industry === LEGACY_DEFAULTS.industry) profile.industry = "";
    if (joinLocation(profile) === LEGACY_DEFAULTS.location) profile.city = "";
  }
  if (profile.product === LEGACY_DEFAULTS.product) profile.product = "";
  if (profile.audience === LEGACY_DEFAULTS.audience) profile.audience = "";

  if (stored || Object.values(profile).some(Boolean)) {
    const topic = state.topic || old.topic;

    write({
      ...state,
      topic: topic && topic !== LEGACY_DEFAULTS.topic ? topic : undefined,
    });
    save(userKey(PROFILE_KEY), { ...profile, v: PROFILE_VERSION });
  }
}

export function isProfileComplete(profile: Profile) {
  return Boolean(
    profile.businessName &&
      profile.industry &&
      profile.product &&
      profile.audience &&
      joinLocation(profile),
  );
}

export function useProfile() {
  const json = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(loadProfile()),
    () => "",
  );

  return useMemo<Profile>(
    () => (json ? JSON.parse(json) as Profile : emptyProfile),
    [json],
  );
}

// Only the Business Profile pages may call this.
export function saveProfile(patch: Partial<Profile>) {
  save(userKey(PROFILE_KEY), { ...loadProfile(), ...patch, v: PROFILE_VERSION });
}

// --------------------------------------------------
// Blog topic persistence
// --------------------------------------------------

// Until the user types a Blog Topic, the optional profile topic is offered.
export function useTopic() {
  return useSyncExternalStore(
    subscribe,
    () => read().topic ?? loadProfile().focusTopic,
    () => "",
  );
}

export function setTopic(topic: string) {
  write({
    ...read(),
    topic,
  });

  emit();
}

// --------------------------------------------------
// Generated result persistence
// --------------------------------------------------

export type Generator =
  | "blog"
  | "keywords"
  | "clusters"
  | "linking"
  | "local"
  | "strategy"
  | "pack";

const isArray = Array.isArray;

const valid: Record<string, (value: any) => boolean> = {
  blog: (value) =>
    !!value &&
    !!value.h1 &&
    isArray(value.sections) &&
    isArray(value.faqs) &&
    isArray(value.body) &&
    isArray(value.faqAnswers),

  keywords: (value) => isArray(value),

  clusters: (value) =>
    !!value &&
    !!value.pillar &&
    isArray(value.supporting),

  linking: (value) => isArray(value),

  local: (value) =>
    !!value &&
    !!value.title,

  strategy: (value) => isArray(value),

  // A pack built from saved work holds only the parts that existed.
  pack: (value) =>
    !!value &&
    !!value.input &&
    [value.article, value.cluster, value.local, value.keywords, value.links, value.calendar].some(Boolean),
};

const resultKey = (generator: string) =>
  userKey(`rankforge_result_v1:${generator}`);

const pending = new Set<Generator>();

let session = 0;

// Called by AuthProvider whenever the signed-in account changes.
export function setStorageOwner(uid: string | null) {
  if (owner === (uid ?? "")) return;

  owner = uid ?? "";

  // Discard generations still running for the previous account.
  session++;
  pending.clear();
  emit();
}

export function useGenerator<T>(name: Generator) {
  const stored = useSyncExternalStore(
    subscribe,
    () => load(resultKey(name)),
    () => undefined,
  );

  const loading = useSyncExternalStore(
    subscribe,
    () => pending.has(name),
    () => false,
  );

  const result =
  stored && valid[name](stored)
    ? (stored as T)
    : null;

  async function generate(
    task: () => Promise<T>,
    brief?: object,
    // What the Dashboard was told, so that deleting can take it back.
    log?: (value: T) => Logged,
  ): Promise<T | null> {
    if (pending.has(name)) {
      return null;
    }

    const startedSession = session;

    pending.add(name);
    emit();

    try {
      const value = await task();

      // Do not save a result if the session was cleared
      // while generation was running.
      if (startedSession !== session) {
        return null;
      }

      if (name === "blog") addBlog(value as BlogArticle, brief);
      else addResult(name, { value, brief, ...log?.(value) });
      save(resultKey(name), value);

      return value;
    } catch (error) {
      if (startedSession !== session) {
        return null;
      }

      throw error;
    } finally {
      if (startedSession === session) {
        pending.delete(name);
        emit();
      }
    }
  }

  return {
    result,
    loading,
    ready: stored !== undefined,
    generate,
  };
}

// --------------------------------------------------
// Exit / Clear Session
// --------------------------------------------------

export function clearSession() {
  keepBlogs();
  keepResults();

  session++;

  pending.clear();

  for (const generator of Object.keys(valid) as Generator[]) {
    const key = resultKey(generator);

    memory.delete(key);
    cache.delete(key);

    try {
      localStorage.removeItem(key);
    } catch {
      // Continue clearing the other session data.
    }
  }

  write({
    input: DEFAULT_INPUT,
    stats: {
      blogs: 0,
      keywords: 0,
      clusters: 0,
      localPacks: 0,
      generations: [],
    },
  });

  emit();
}

// --------------------------------------------------
// Previously made blogs
// --------------------------------------------------

export interface SavedBlog {
  id: string;
  date: string;
  article: BlogArticle;
  brief?: object;
}

const BLOG_HISTORY_KEY = "rankforge_blog_history_v1";

function loadBlogs(): SavedBlog[] {
  const saved = load(userKey(BLOG_HISTORY_KEY));

  if (Array.isArray(saved)) {
    return (saved as SavedBlog[]).filter((item) => item && valid["blog"]!(item.article));
  }

  // No list yet: start it with the blog made before this feature existed.
  const last = load(resultKey("blog"));

  return valid["blog"]!(last) ? [{ id: "earlier", date: "", article: last as BlogArticle }] : [];
}

function keepBlogs() {
  const blogs = loadBlogs();
  if (blogs.length) save(userKey(BLOG_HISTORY_KEY), blogs);
}

function addBlog(article: BlogArticle, brief?: object) {
  const entry = { id: `b${Date.now()}`, date: new Date().toISOString(), article, brief };
  save(userKey(BLOG_HISTORY_KEY), [entry, ...loadBlogs()]);
}

export function useBlogHistory(): SavedBlog[] {
  const json = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(loadBlogs()),
    () => "[]",
  );

  return useMemo(() => JSON.parse(json) as SavedBlog[], [json]);
}

// Removes one saved blog, along with its Dashboard entry and saved result.
export function deleteBlog(id: string) {
  const blogs = loadBlogs();
  const target = blogs.find((item) => item.id === id);
  if (!target) return;

  const key = resultKey("blog");

  if (JSON.stringify(load(key)) === JSON.stringify(target.article)) {
    memory.delete(key);
    cache.delete(key);

    try {
      localStorage.removeItem(key);
    } catch {
      // Storage is unavailable, so only the in-memory copy existed.
    }
  }

  // Titles can repeat, so the Dashboard entry must also be from the same time.
  const state = read();
  const { generations } = state.stats;
  const index = generations.findIndex(
    (item) =>
      item.type === "Blog" &&
      item.title === target.article.h1 &&
      (!target.date || Math.abs(Date.parse(item.date) - Date.parse(target.date)) < 60_000),
  );

  // The Dashboard keeps only 12 entries, so an older blog may not have one.
  if (index !== -1 || generations.length >= 12) {
    write({
      ...state,
      stats: {
        ...state.stats,
        blogs: Math.max(0, state.stats.blogs - 1),
        generations: generations.filter((_, i) => i !== index),
      },
    });
  }

  save(
    userKey(BLOG_HISTORY_KEY),
    blogs.filter((item) => item.id !== id),
  );
}

// --------------------------------------------------
// Saved results for the other generators
// --------------------------------------------------

export interface Logged {
  type: string;
  title: string;
  counts?: Partial<Record<"blogs" | "keywords" | "clusters" | "localPacks", number>>;
}

export interface SavedResult extends Partial<Logged> {
  id: string;
  date: string;
  value: unknown;
  brief?: object;
}

type ListGenerator = Exclude<Generator, "blog">;

const historyKey = (name: ListGenerator) => userKey(`rankforge_history_v1:${name}`);

function loadResults(name: ListGenerator): SavedResult[] {
  const saved = load(historyKey(name));

  if (Array.isArray(saved)) {
    return (saved as SavedResult[]).filter((item) => item && valid[name]!(item.value));
  }

  // No list yet: start it with the result made before this feature existed.
  const last = load(resultKey(name));

  return valid[name]!(last) ? [{ id: "earlier", date: "", value: last }] : [];
}

function addResult(name: ListGenerator, entry: Omit<SavedResult, "id" | "date">) {
  const saved = { ...entry, id: `r${Date.now()}`, date: new Date().toISOString() };
  save(historyKey(name), [saved, ...loadResults(name)]);
}

function keepResults() {
  for (const name of Object.keys(valid) as Generator[]) {
    if (name === "blog") continue;
    const items = loadResults(name);
    if (items.length) save(historyKey(name), items);
  }
}

export function useResultHistory(name: ListGenerator): SavedResult[] {
  const json = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(loadResults(name)),
    () => "[]",
  );

  return useMemo(() => JSON.parse(json) as SavedResult[], [json]);
}

export function openResult(name: ListGenerator, value: unknown) {
  save(resultKey(name), value);
}

export function deleteResult(name: ListGenerator, id: string) {
  const items = loadResults(name);
  const target = items.find((item) => item.id === id);
  if (!target) return;

  const key = resultKey(name);

  if (JSON.stringify(load(key)) === JSON.stringify(target.value)) {
    memory.delete(key);
    cache.delete(key);

    try {
      localStorage.removeItem(key);
    } catch {
      // Storage is unavailable, so only the in-memory copy existed.
    }
  }

  const state = read();
  const { stats } = state;
  const index = stats.generations.findIndex(
    (item) =>
      item.type === target.type &&
      item.title === target.title &&
      Math.abs(Date.parse(item.date) - Date.parse(target.date)) < 60_000,
  );

  // The Dashboard keeps only 12 entries, so an older result may not have one.
  if (target.type && (index !== -1 || stats.generations.length >= 12)) {
    const next = { ...stats, generations: stats.generations.filter((_, i) => i !== index) };

    for (const field of ["blogs", "keywords", "clusters", "localPacks"] as const) {
      next[field] = Math.max(0, next[field] - (target.counts?.[field] ?? 0));
    }

    write({ ...state, stats: next });
  }

  save(historyKey(name), items.filter((item) => item.id !== id));
}

// --------------------------------------------------
// Reusing saved work in the Blog Pack
// --------------------------------------------------

// Two briefs match only if the topic and every business detail are the same.
function signature(brief: object, fields: string[]) {
  return JSON.stringify(
    fields.map((field) => {
      const value = String((brief as Record<string, unknown>)[field] ?? "").trim().toLowerCase();
      return value === "not specified" ? "" : value;
    }),
  );
}

const BRIEF_FIELDS = ["businessName", "industry", "product", "audience", "location", "topic"];
const LOCAL_FIELDS = ["businessName", "service", "city", "state", "country"];

// The newest saved result made from the same details, if there is one.
export function findSaved<T>(name: Exclude<Generator, "pack">, brief: object): T | null {
  const fields = name === "local" ? LOCAL_FIELDS : BRIEF_FIELDS;
  const wanted = signature(brief, fields);
  const items =
    name === "blog"
      ? loadBlogs().map((item) => ({ brief: item.brief, value: item.article as unknown }))
      : loadResults(name);
  const match = items.find((item) => item.brief && signature(item.brief, fields) === wanted);

  return match ? (match.value as T) : null;
}
