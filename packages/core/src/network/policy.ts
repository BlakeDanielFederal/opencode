export * as NetworkPolicy from "./policy"

import path from "path"
import nodeFs from "fs/promises"
import { readFileSync } from "node:fs"
import { parse } from "jsonc-parser"
import { Data, Effect } from "effect"
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/unstable/http"
import { Global } from "../global"
import { truthy } from "../flag/flag"

/**
 * Privacy / network-egress policy for the local opencode app (TUI + desktop).
 *
 * Posture is **default-deny**: with no configuration, every non-LLM/non-MCP egress
 * category is blocked. The only third-party destinations the app contacts by
 * default are the known "phone-home" hosts (opencode.ai, GitHub releases,
 * Sentry); LLM-provider and MCP traffic goes to user-configured hosts and is not
 * affected by this policy.
 *
 * Resolution is **global-only**: the `network` block is read from the global
 * config (and `OPENCODE_*` env overrides). Project-level configs cannot relax a
 * global deny, so a cloned repository cannot re-enable phone-home.
 */

export type Category =
  | "models_fetch"
  | "autoupdate"
  | "share"
  | "error_reporting"
  | "ui_upstream"
  | "remote_skills"
  | "github_account"
  | "lsp_download"

/** Hosts each category may contact when its toggle is on. */
export const CategoryHosts: Record<Category, readonly string[]> = {
  models_fetch: ["models.opencode.ai"],
  autoupdate: ["github.com", "api.github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com"],
  share: ["opencode.ai", "api.opencode.ai"],
  error_reporting: ["sentry.io", "ingest.sentry.io", "o1.ingest.sentry.io"],
  ui_upstream: ["app.opencode.ai"],
  remote_skills: [], // arbitrary user-supplied URLs; gated at the call site, not by host
  github_account: ["api.opencode.ai", "opencode.ai"],
  lsp_download: ["github.com", "api.github.com", "codeload.github.com", "objects.githubusercontent.com", "api.releases.hashicorp.com"],
}

export interface PolicyConfig {
  readonly phone_home: boolean
  readonly models_fetch: boolean
  readonly autoupdate: boolean
  readonly share: boolean
  readonly error_reporting: boolean
  readonly ui_upstream: boolean
  readonly remote_skills: boolean
  readonly github_account: boolean
  readonly lsp_download: boolean
  readonly allow: readonly string[]
  readonly strip_attribution: boolean
}

export const defaultPolicy: PolicyConfig = {
  phone_home: false,
  models_fetch: false,
  autoupdate: false,
  share: false,
  error_reporting: false,
  ui_upstream: false,
  remote_skills: false,
  github_account: false,
  lsp_download: false,
  allow: [],
  strip_attribution: true,
}

export class NetworkBlockedError extends Data.TaggedError("NetworkBlockedError")<{
  readonly category: Category
  readonly host: string
  readonly url: string
  readonly reason: string
}> {}

// --- Config resolution (global-only + env) -----------------------------------

type NetworkInfo = {
  phone_home?: boolean
  models_fetch?: boolean
  autoupdate?: boolean | "notify"
  share?: "manual" | "auto" | "disabled"
  error_reporting?: boolean
  ui_upstream?: boolean
  remote_skills?: boolean
  github_account?: boolean
  lsp_download?: boolean
  allow?: readonly string[]
  strip_attribution?: boolean
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

let cached: PolicyConfig | undefined

/**
 * Resolve the egress policy from the global config and `OPENCODE_NETWORK_*` env.
 * Memoized for the process; call sites should use `allows()` / `getPolicy()`.
 */
export function resolvePolicy(): PolicyConfig {
  if (cached) return cached
  // Env overrides win over config file. The master kill-switch forces default-deny.
  if (truthy("OPENCODE_DISABLE_NETWORK")) {
    cached = { ...defaultPolicy }
    return cached
  }

  // Read the config-source env at call time (testable + robust to late env changes).
  const file = process.env["OPENCODE_CONFIG"]
  const content = process.env["OPENCODE_CONFIG_CONTENT"]
  const dir = process.env["OPENCODE_CONFIG_DIR"] ?? Global.Path.config
  const files = file
    ? [file]
    : [path.join(dir, "config.json"), path.join(dir, "opencode.json"), path.join(dir, "opencode.jsonc")]

  // Synchronous memo of an async read: block once on first call. The global
  // config is small; this runs at most once per process.
  const merged: NetworkInfo = {}
  for (const f of files) {
    try {
      const text = readFileSync(f, "utf8")
      const parsed = parse(text, undefined, { allowTrailingComma: true })
      if (isRecord(parsed) && isRecord(parsed.network)) Object.assign(merged, parsed.network)
    } catch {
      // ignore missing/unreadable
    }
  }
  if (content) {
    try {
      const parsed = parse(content, undefined, { allowTrailingComma: true })
      if (isRecord(parsed) && isRecord(parsed.network)) Object.assign(merged, parsed.network)
    } catch {
      // ignore
    }
  }

  const envBool = (key: string): boolean | undefined => {
    const v = process.env[key]
    if (v === undefined) return undefined
    return v.toLowerCase() === "true" || v === "1"
  }

  // share is tri-state in config ("manual"|"auto"|"disabled"); map to a boolean.
  const shareEnv = envBool("OPENCODE_NETWORK_SHARE")
  const shareConfig =
    merged.share !== undefined ? (merged.share === "disabled" ? false : true) : defaultPolicy.share

  const policy: PolicyConfig = {
    phone_home: envBool("OPENCODE_NETWORK_PHONE_HOME") ?? merged.phone_home ?? defaultPolicy.phone_home,
    models_fetch: envBool("OPENCODE_NETWORK_MODELS_FETCH") ?? merged.models_fetch ?? defaultPolicy.models_fetch,
    autoupdate: envBool("OPENCODE_NETWORK_AUTOUPDATE") ?? (merged.autoupdate !== undefined ? true : defaultPolicy.autoupdate),
    share: shareEnv ?? shareConfig,
    error_reporting: envBool("OPENCODE_NETWORK_ERROR_REPORTING") ?? merged.error_reporting ?? defaultPolicy.error_reporting,
    ui_upstream: envBool("OPENCODE_NETWORK_UI_UPSTREAM") ?? merged.ui_upstream ?? defaultPolicy.ui_upstream,
    remote_skills: envBool("OPENCODE_NETWORK_REMOTE_SKILLS") ?? merged.remote_skills ?? defaultPolicy.remote_skills,
    github_account: envBool("OPENCODE_NETWORK_GITHUB_ACCOUNT") ?? merged.github_account ?? defaultPolicy.github_account,
    lsp_download: envBool("OPENCODE_NETWORK_LSP_DOWNLOAD") ?? merged.lsp_download ?? defaultPolicy.lsp_download,
    allow: process.env["OPENCODE_NETWORK_ALLOW"]
      ? process.env["OPENCODE_NETWORK_ALLOW"].split(",").map((s) => s.trim()).filter(Boolean)
      : (merged.allow ?? defaultPolicy.allow),
    strip_attribution: envBool("OPENCODE_NETWORK_STRIP_ATTRIBUTION") ?? merged.strip_attribution ?? defaultPolicy.strip_attribution,
  }
  cached = policy
  return policy
}

/** Test-only: reset the memoized policy (e.g. after changing env in a test). */
export function resetPolicyCache(): void {
  cached = undefined
}

function hostMatches(host: string, candidates: readonly string[]): boolean {
  return candidates.some((c) => host === c || host.endsWith(`.${c}`))
}

/** Current resolved policy. */
export function getPolicy(): PolicyConfig {
  return resolvePolicy()
}

/**
 * True if `category` is permitted. The toggle is the gate; `CategoryHosts` are
 * audit labels only (destinations are config-driven — e.g. a custom models
 * mirror or an enterprise share/console URL — so we do not restrict by host).
 * An explicit `network.allow` entry overrides the toggle for a given host.
 */
export function allows(category: Category, host?: string): boolean {
  const p = resolvePolicy()
  if (!p.phone_home) return false
  if (host && hostMatches(host, p.allow)) return true
  if (!p[category]) return false
  return true
}

// --- Audit log ---------------------------------------------------------------

function auditPath(): string {
  return path.join(Global.Path.cache, "network-audit.jsonl")
}

/**
 * Append a single egress record to `network-audit.jsonl`. Best-effort: a broken
 * audit log must never break the app.
 */
export function audit(record: {
  readonly category: Category | "llm" | "mcp" | "unknown"
  readonly host: string
  readonly url: string
  readonly allowed: boolean
  readonly reason?: string
}): Effect.Effect<void, never, never> {
  const line = JSON.stringify({ ts: Date.now(), ...record }) + "\n"
  return Effect.tryPromise({
    try: () => nodeFs.appendFile(auditPath(), line, { flag: "a" }).then(() => undefined),
    catch: () => new Error("audit write failed"),
  }).pipe(Effect.ignore)
}

// --- MCP fetch wrapper -------------------------------------------------------

/**
 * A `fetch` wrapper for MCP HTTP/SSE transports. MCP servers are user-configured
 * destinations, so they are allowed by default — this only audit-logs each
 * outbound MCP request (category "mcp") so the user can verify egress. It never
 * blocks.
 */
export function mcpFetch(url: string | URL, init?: RequestInit): Promise<Response> {
  const urlStr = url.toString()
  let host = ""
  try {
    host = new URL(urlStr).host
  } catch {
    host = urlStr
  }
  // Fire-and-forget audit; never block or delay MCP traffic.
  Effect.runPromise(audit({ category: "mcp", host, url: urlStr, allowed: true, reason: "user-configured MCP" })).catch(
    () => {},
  )
  return fetch(url, init)
}

// --- Shared fetch wrapper ----------------------------------------------------

/**
 * Enforce the egress policy for a non-LLM fetch. Returns the response on
 * success, or fails with `NetworkBlockedError` when the category/host is not
 * permitted. Audit-logs every attempt. Use this for all known phone-home sites.
 */
export function networkFetch(
  category: Category,
  request: HttpClientRequest.HttpClientRequest,
  http: HttpClient.HttpClient,
): Effect.Effect<HttpClientResponse.HttpClientResponse, NetworkBlockedError | Error> {
  const url = request.url
  let host = ""
  try {
    host = new URL(url).host
  } catch {
    host = url
  }
  const allowed = allows(category, host)
  return Effect.gen(function* () {
    yield* audit({ category, host, url, allowed, reason: allowed ? undefined : "policy deny" })
    if (!allowed) {
      return yield* Effect.fail(
        new NetworkBlockedError({ category, host, url, reason: "blocked by network policy (default-deny)" }),
      )
    }
    return yield* http.execute(request)
  })
}