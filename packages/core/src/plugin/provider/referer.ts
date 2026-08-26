import { NetworkPolicy } from "../../network/policy"

/**
 * Attribution headers (HTTP-Referer, X-Title, X-Source) identify the request as
 * coming from opencode to third-party LLM providers. They are stripped by
 * default (`network.strip_attribution`); the user can opt in to keep them.
 *
 * Each setter preserves any value the caller/user already set (`??=`), so a
 * user-configured header is never clobbered.
 */

/** Set the HTTP-Referer: opencode.ai header unless attribution is stripped. */
export function setReferer(headers: Record<string, string>, cased = "HTTP-Referer"): void {
  if (!NetworkPolicy.getPolicy().strip_attribution && headers[cased] === undefined) {
    headers[cased] = "https://opencode.ai/"
  }
}

/** Set the X-Title: opencode header unless attribution is stripped. */
export function setTitle(headers: Record<string, string>, cased = "X-Title"): void {
  if (!NetworkPolicy.getPolicy().strip_attribution && headers[cased] === undefined) {
    headers[cased] = "opencode"
  }
}

/** Set the X-Source: opencode header unless attribution is stripped. */
export function setSource(headers: Record<string, string>, cased = "X-Source"): void {
  if (!NetworkPolicy.getPolicy().strip_attribution && headers[cased] === undefined) {
    headers[cased] = "opencode"
  }
}