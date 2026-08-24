import { afterEach, describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { NetworkPolicy } from "@opencode-ai/core/network/policy"

const stash = { ...process.env }

function setEnv(map: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(map)) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = v
  }
  NetworkPolicy.resetPolicyCache()
}

function clearNetworkEnv() {
  for (const k of Object.keys(process.env)) {
    if (k.startsWith("OPENCODE_NETWORK") || k === "OPENCODE_DISABLE_NETWORK" || k === "OPENCODE_CONFIG_CONTENT" || k === "OPENCODE_CONFIG" || k === "OPENCODE_CONFIG_DIR") {
      delete process.env[k]
    }
  }
  NetworkPolicy.resetPolicyCache()
}

afterEach(() => {
  // Restore the original env for other test suites.
  clearNetworkEnv()
  for (const k of Object.keys(stash)) process.env[k] = stash[k]
})

describe("NetworkPolicy", () => {
  test("default-deny: no phone-home, all categories off, strip_referer on", () => {
    clearNetworkEnv()
    const policy = NetworkPolicy.getPolicy()
    expect(policy.phone_home).toBe(false)
    expect(policy.models_fetch).toBe(false)
    expect(policy.autoupdate).toBe(false)
    expect(policy.share).toBe(false)
    expect(policy.error_reporting).toBe(false)
    expect(policy.ui_upstream).toBe(false)
    expect(policy.remote_skills).toBe(false)
    expect(policy.github_account).toBe(false)
    expect(policy.strip_referer).toBe(true)
    for (const cat of [
      "models_fetch",
      "autoupdate",
      "share",
      "error_reporting",
      "ui_upstream",
      "remote_skills",
      "github_account",
    ] as const) {
      expect(NetworkPolicy.allows(cat)).toBe(false)
    }
  })

  test("OPENCODE_DISABLE_NETWORK master kill-switch forces default-deny", () => {
    setEnv({
      OPENCODE_DISABLE_NETWORK: "1",
      OPENCODE_NETWORK_PHONE_HOME: "true",
      OPENCODE_NETWORK_MODELS_FETCH: "true",
    })
    expect(NetworkPolicy.allows("models_fetch")).toBe(false)
    expect(NetworkPolicy.getPolicy().phone_home).toBe(false)
  })

  test("phone_home + category toggle must both be on to allow", () => {
    setEnv({ OPENCODE_NETWORK_PHONE_HOME: "true", OPENCODE_NETWORK_MODELS_FETCH: "true" })
    expect(NetworkPolicy.allows("models_fetch", "models.opencode.ai")).toBe(true)
    // phone_home on but a different category not enabled
    expect(NetworkPolicy.allows("share", "opencode.ai")).toBe(false)
  })

  test("phone_home on, category off -> denied", () => {
    setEnv({ OPENCODE_NETWORK_PHONE_HOME: "true" })
    expect(NetworkPolicy.allows("models_fetch")).toBe(false)
  })

  test("allow list overrides the toggle for a specific host", () => {
    setEnv({ OPENCODE_NETWORK_PHONE_HOME: "true", OPENCODE_NETWORK_ALLOW: "registry.example.test" })
    // models_fetch toggle is off, but allow-listed host passes for that category call
    expect(NetworkPolicy.allows("models_fetch", "registry.example.test")).toBe(true)
    expect(NetworkPolicy.allows("models_fetch", "models.opencode.ai")).toBe(false)
  })

  test("strip_referer can be disabled via env", () => {
    setEnv({ OPENCODE_NETWORK_STRIP_REFERER: "false" })
    expect(NetworkPolicy.getPolicy().strip_referer).toBe(false)
    setEnv({ OPENCODE_NETWORK_STRIP_REFERER: "true" })
    expect(NetworkPolicy.getPolicy().strip_referer).toBe(true)
  })

  test("config block (OPENCODE_CONFIG_CONTENT) is honored and env wins over it", () => {
    setEnv({
      OPENCODE_CONFIG_CONTENT: JSON.stringify({ network: { phone_home: true, models_fetch: true, share: "auto" } }),
    })
    expect(NetworkPolicy.allows("models_fetch", "models.opencode.ai")).toBe(true)
    expect(NetworkPolicy.getPolicy().share).toBe(true)

    // env override beats config
    setEnv({
      OPENCODE_CONFIG_CONTENT: JSON.stringify({ network: { phone_home: true, models_fetch: true } }),
      OPENCODE_NETWORK_MODELS_FETCH: "false",
    })
    expect(NetworkPolicy.allows("models_fetch")).toBe(false)
  })

  test("networkFetch fails with NetworkBlockedError when denied", async () => {
    clearNetworkEnv()
    // Build a stub HttpClient that records execute calls; it must never run when denied.
    let executed = false
    const stub = {
      execute: () => {
        executed = true
        return Effect.succeed({ status: 200 }) as never
      },
    } as never
    const request = { url: "https://models.opencode.ai/api.json" } as never
    const result = await Effect.runPromiseExit(NetworkPolicy.networkFetch("models_fetch", request, stub))
    expect(result._tag).toBe("Failure")
    expect(executed).toBe(false)
  })
})