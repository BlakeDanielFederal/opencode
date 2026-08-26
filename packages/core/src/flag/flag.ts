import { Config } from "effect"

export function truthy(key: string) {
  const value = process.env[key]?.toLowerCase()
  return value === "true" || value === "1"
}

const copy = process.env["FREECODE_EXPERIMENTAL_DISABLE_COPY_ON_SELECT"]
const fff = process.env["FREECODE_DISABLE_FFF"]

function enabledByExperimental(key: string) {
  return process.env[key] === undefined ? truthy("FREECODE_EXPERIMENTAL") : truthy(key)
}

export const Flag = {
  OTEL_EXPORTER_OTLP_ENDPOINT: process.env["OTEL_EXPORTER_OTLP_ENDPOINT"],
  OTEL_EXPORTER_OTLP_HEADERS: process.env["OTEL_EXPORTER_OTLP_HEADERS"],

  FREECODE_AUTO_HEAP_SNAPSHOT: truthy("FREECODE_AUTO_HEAP_SNAPSHOT"),
  FREECODE_GIT_BASH_PATH: process.env["FREECODE_GIT_BASH_PATH"],
  FREECODE_CONFIG: process.env["FREECODE_CONFIG"],
  FREECODE_CONFIG_CONTENT: process.env["FREECODE_CONFIG_CONTENT"],
  FREECODE_DISABLE_AUTOUPDATE: truthy("FREECODE_DISABLE_AUTOUPDATE"),
  FREECODE_ALWAYS_NOTIFY_UPDATE: truthy("FREECODE_ALWAYS_NOTIFY_UPDATE"),
  FREECODE_DISABLE_PRUNE: truthy("FREECODE_DISABLE_PRUNE"),
  FREECODE_DISABLE_TERMINAL_TITLE: truthy("FREECODE_DISABLE_TERMINAL_TITLE"),
  FREECODE_SHOW_TTFD: truthy("FREECODE_SHOW_TTFD"),
  FREECODE_DISABLE_AUTOCOMPACT: truthy("FREECODE_DISABLE_AUTOCOMPACT"),
  FREECODE_DISABLE_MODELS_FETCH: truthy("FREECODE_DISABLE_MODELS_FETCH"),
  // Master kill-switch for all non-LLM/non-MCP egress (privacy hardening).
  FREECODE_DISABLE_NETWORK: truthy("FREECODE_DISABLE_NETWORK"),
  FREECODE_DISABLE_MOUSE: truthy("FREECODE_DISABLE_MOUSE"),
  FREECODE_FAKE_VCS: process.env["FREECODE_FAKE_VCS"],
  FREECODE_SERVER_PASSWORD: process.env["FREECODE_SERVER_PASSWORD"],
  FREECODE_SERVER_USERNAME: process.env["FREECODE_SERVER_USERNAME"],
  FREECODE_DISABLE_FFF: fff === undefined ? process.platform === "win32" : truthy("FREECODE_DISABLE_FFF"),

  // Experimental
  FREECODE_EXPERIMENTAL_FILEWATCHER: Config.boolean("FREECODE_EXPERIMENTAL_FILEWATCHER").pipe(
    Config.withDefault(false),
  ),
  FREECODE_EXPERIMENTAL_DISABLE_FILEWATCHER: Config.boolean("FREECODE_EXPERIMENTAL_DISABLE_FILEWATCHER").pipe(
    Config.withDefault(false),
  ),
  FREECODE_EXPERIMENTAL_DISABLE_COPY_ON_SELECT:
    copy === undefined ? process.platform === "win32" : truthy("FREECODE_EXPERIMENTAL_DISABLE_COPY_ON_SELECT"),
  FREECODE_MODELS_URL: process.env["FREECODE_MODELS_URL"],
  FREECODE_MODELS_PATH: process.env["FREECODE_MODELS_PATH"],
  FREECODE_DB: process.env["FREECODE_DB"],

  FREECODE_WORKSPACE_ID: process.env["FREECODE_WORKSPACE_ID"],
  FREECODE_EXPERIMENTAL_WORKSPACES: enabledByExperimental("FREECODE_EXPERIMENTAL_WORKSPACES"),

  // Evaluated at access time (not module load) because tests, the CLI, and
  // external tooling set these env vars at runtime.
  get FREECODE_DISABLE_PROJECT_CONFIG() {
    return truthy("FREECODE_DISABLE_PROJECT_CONFIG")
  },
  get FREECODE_EXPERIMENTAL_REFERENCES() {
    return enabledByExperimental("FREECODE_EXPERIMENTAL_REFERENCES")
  },
  get FREECODE_TUI_CONFIG() {
    return process.env["FREECODE_TUI_CONFIG"]
  },
  get FREECODE_CONFIG_DIR() {
    return process.env["FREECODE_CONFIG_DIR"]
  },
  get FREECODE_PURE() {
    return truthy("FREECODE_PURE")
  },
  get FREECODE_PERMISSION() {
    return process.env["FREECODE_PERMISSION"]
  },
  get FREECODE_PLUGIN_META_FILE() {
    return process.env["FREECODE_PLUGIN_META_FILE"]
  },
  get FREECODE_CLIENT() {
    return process.env["FREECODE_CLIENT"] ?? "cli"
  },
}
