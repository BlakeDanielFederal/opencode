export * as ConfigNetwork from "./network"

import { Schema } from "effect"

/**
 * Privacy / network-egress configuration for the local opencode app (TUI + desktop).
 *
 * Posture is **default-deny**: with `phone_home` unset/false the app makes no
 * outbound requests to third-party servers except the LLM providers and MCP
 * servers the user has explicitly configured. Each category below is an opt-in;
 * `allow` permits specific hosts regardless of category.
 */
export class Info extends Schema.Class<Info>("ConfigV2.Network")({
  /**
   * Master switch. When `false`/unset, every non-LLM/non-MCP egress category is
   * blocked and the per-category toggles below are ignored. Set `true` to honor
   * the opt-in toggles.
   */
  phone_home: Schema.Boolean.pipe(Schema.optional).annotate({
    description:
      "Master switch for non-LLM/non-MCP egress. Default false (default-deny). Set true to honor per-category opt-in toggles.",
  }),

  /** Allow fetching the model catalog (pricing/caps) from models.opencode.ai. */
  models_fetch: Schema.Boolean.pipe(Schema.optional).annotate({
    description: "Opt-in: fetch model catalog metadata from models.opencode.ai. Sends channel/version/client as User-Agent.",
  }),

  /** Allow CLI/desktop auto-update checks against GitHub releases. */
  autoupdate: Schema.Union([Schema.Boolean, Schema.Literal("notify")]).pipe(Schema.optional).annotate({
    description: "Opt-in: check GitHub releases for app updates (CLI and desktop).",
  }),

  /** Allow uploading sessions to the opencode.ai console share service. */
  share: Schema.Literals(["manual", "auto", "disabled"]).pipe(Schema.optional).annotate({
    description: "Opt-in: share sessions to opencode.ai console. Default disabled.",
  }),

  /** Allow desktop error/crash reporting (Sentry). Requires a build DSN. */
  error_reporting: Schema.Boolean.pipe(Schema.optional).annotate({
    description: "Opt-in: send crash/error reports from the desktop app to Sentry.",
  }),

  /** Allow proxying web-UI asset requests to app.opencode.ai when no UI is embedded. */
  ui_upstream: Schema.Boolean.pipe(Schema.optional).annotate({
    description: "Opt-in: fetch web UI assets from app.opencode.ai when an embedded UI is unavailable.",
  }),

  /** Allow downloading skills/instructions/references from remote URLs or git repos. */
  remote_skills: Schema.Boolean.pipe(Schema.optional).annotate({
    description: "Opt-in: fetch skills/instructions/references configured as URLs or git repositories.",
  }),

  /** Allow api.opencode.ai / opencode.ai/console account, login, and GitHub-app flows. */
  github_account: Schema.Boolean.pipe(Schema.optional).annotate({
    description: "Opt-in: contact api.opencode.ai / opencode.ai/console for account, login, and GitHub-app flows.",
  }),

  /**
   * Allow downloading language-server (LSP) binaries from GitHub/Hashicorp
   * releases on demand. Off by default; without it, opencode only uses LSPs
   * already installed on PATH (governed separately by FREECODE_DISABLE_LSP_DOWNLOAD).
   */
  lsp_download: Schema.Boolean.pipe(Schema.optional).annotate({
    description:
      "Opt-in: download language-server binaries from GitHub/Hashicorp releases when a server is missing from PATH.",
  }),

  /** Explicit allowlist of hosts always permitted for non-LLM egress (e.g. a private model registry). */
  allow: Schema.Array(Schema.String).pipe(Schema.optional).annotate({
    description: "Hosts always permitted for non-LLM/non-MCP egress, e.g. a private model registry or mirror.",
  }),

  /**
   * Strip opencode's attribution headers (HTTP-Referer, X-Title, X-Source) from
   * LLM provider requests so third-party providers cannot identify the tool.
   * Defaults to true (strip); set false to opt into attribution.
   */
  strip_attribution: Schema.Boolean.pipe(Schema.optional).annotate({
    description:
      "Drop the opencode attribution headers (HTTP-Referer, X-Title, X-Source) from LLM provider requests. Defaults to true.",
  }),
}) {}