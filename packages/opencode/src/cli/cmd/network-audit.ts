import type { Argv } from "yargs"
import { readFileSync } from "node:fs"
import path from "node:path"
import { NetworkPolicy } from "@opencode-ai/core/network/policy"
import { Global } from "@opencode-ai/core/global"
import { Effect } from "effect"
import { effectCmd } from "../effect-cmd"
import { UI } from "../ui"

const CATEGORIES = [
  "phone_home",
  "models_fetch",
  "autoupdate",
  "share",
  "error_reporting",
  "ui_upstream",
  "remote_skills",
  "github_account",
  "lsp_download",
  "strip_attribution",
] as const

function policyLine(key: (typeof CATEGORIES)[number], value: unknown) {
  const on = value === true ? "on" : value === false ? "off" : String(value)
  const color = value === true ? UI.Style.TEXT_SUCCESS : UI.Style.TEXT_DIM
  return `  ${key.padEnd(18)} ${color}${on}${UI.Style.TEXT_NORMAL}`
}

const PolicyCommand = effectCmd({
  command: "policy",
  describe: "print the resolved network-egress policy (default-deny by default)",
  instance: false,
  handler: Effect.fn("Cli.network.policy")(function* () {
    UI.empty()
    const policy = NetworkPolicy.getPolicy()
    console.log(UI.Style.TEXT_HIGHLIGHT_BOLD + "network egress policy" + UI.Style.TEXT_NORMAL)
    console.log("  (default-deny: only LLM providers and MCP servers reach the network)")
    for (const key of CATEGORIES) {
      console.log(policyLine(key, (policy as unknown as Record<string, unknown>)[key]))
    }
    if (policy.allow.length > 0) {
      console.log("  allow" + " ".repeat(13) + policy.allow.join(", "))
    }
    console.log()
    console.log(`  audit log: ${path.join(Global.Path.cache, "network-audit.jsonl")}`)
  }),
})

const AuditCommand = effectCmd({
  command: "audit",
  describe: "print recent entries from the network-egress audit log",
  instance: false,
  builder: (yargs: Argv) =>
    yargs.option("tail", { type: "number", describe: "number of recent entries to print", default: 50 }),
  handler: Effect.fn("Cli.network.audit")(function* (args: { tail: number }) {
    UI.empty()
    const file = path.join(Global.Path.cache, "network-audit.jsonl")
    let lines: string[] = []
    try {
      const text = readFileSync(file, "utf8")
      lines = text.split("\n").filter((l) => l.trim().length > 0)
    } catch {
      console.log("No network audit entries recorded.")
      console.log(`(audit log not found at ${file})`)
      return
    }
    const recent = lines.slice(-args.tail)
    if (recent.length === 0) {
      console.log("No network audit entries recorded — no non-LLM/non-MCP egress attempted.")
      return
    }
    console.log(UI.Style.TEXT_HIGHLIGHT_BOLD + `network egress audit (${recent.length} most recent)` + UI.Style.TEXT_NORMAL)
    for (const line of recent) {
      try {
        const e = JSON.parse(line) as { ts?: number; category: string; host: string; url: string; allowed: boolean; reason?: string }
        const verdict = e.allowed ? UI.Style.TEXT_SUCCESS + "ALLOW" : UI.Style.TEXT_DANGER + "DENY "
        const ts = e.ts ? new Date(e.ts).toISOString() : ""
        console.log(`  ${ts} ${verdict}${UI.Style.TEXT_NORMAL} ${e.category.padEnd(16)} ${e.host}`)
        console.log(`       ${e.url}`)
      } catch {
        console.log("  " + line)
      }
    }
  }),
})

export const NetworkCommand = effectCmd({
  command: "network",
  describe: "network privacy / egress controls",
  instance: false,
  builder: (yargs: Argv) => {
    return yargs.command(PolicyCommand).command(AuditCommand).demandCommand()
  },
  handler: Effect.fn("Cli.network")(function* () {}),
})