import { NetworkPolicy } from "../../network/policy"

/**
 * Set the opencode.ai referer header only when the user has not enabled
 * `network.strip_referer` (the default). Preserves any value the user already
 * set, matching the `??=` semantics some providers used previously.
 */
export function setReferer(headers: Record<string, string>, cased = "HTTP-Referer"): void {
  if (!NetworkPolicy.getPolicy().strip_referer && headers[cased] === undefined) {
    headers[cased] = "https://opencode.ai/"
  }
}