import { app } from "electron"
import { NetworkPolicy } from "@opencode-ai/core/network/policy"

type Channel = "dev" | "beta" | "prod"
const raw = import.meta.env.OPENCODE_CHANNEL
export const CHANNEL: Channel = raw === "dev" || raw === "beta" || raw === "prod" ? raw : "dev"

export const UPDATER_ENABLED = app.isPackaged && CHANNEL !== "dev"

const autoUpdateDisabledEnv =
  process.env["OPENCODE_DISABLE_AUTOUPDATE"] === "true" || process.env["OPENCODE_DISABLE_AUTOUPDATE"] === "1"

/**
 * Runtime-aware updater gate. In addition to the build/channel gate, honor the
 * user's privacy policy: GitHub release checks are third-party egress, default
 * off unless the user opts in via network.autoupdate (or OPENCODE_NETWORK_AUTOUPDATE),
 * and the OPENCODE_DISABLE_AUTOUPDATE kill-switch.
 */
export function updaterEnabled(): boolean {
  return UPDATER_ENABLED && NetworkPolicy.allows("autoupdate") && !autoUpdateDisabledEnv
}
