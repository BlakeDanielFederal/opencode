import { NetworkPolicy } from "../../network/policy"

/**
 * Attribution headers (HTTP-Referer, X-Title, X-Source) identify the request as
 * coming from freecode to third-party LLM providers. They are stripped by
 * default (`network.strip_attribution`); the user can opt in to keep them.
 *
 * Each setter preserves any value the caller/user already set (`??=`), so a
 * user-configured header is never clobbered.
 */

/**
 * Set the HTTP-Referer: freecode.ai header unless attribution is stripped.
 * The opencode.ai backend was removed in the freecode rebrand; the referer
 * now points at the freecode host (to be stood up); set false / leave off to
 * opt out via network.strip_attribution (default strips all attribution).
 */
export function setReferer(headers: Record<string, string>, cased = "HTTP-Referer"): void {
  if (!NetworkPolicy.getPolicy().strip_attribution && headers[cased] === undefined) {
    headers[cased] = "https://freecode.ai/"
  }
}

/** Set the X-Title: freecode header unless attribution is stripped. */
export function setTitle(headers: Record<string, string>, cased = "X-Title"): void {
  if (!NetworkPolicy.getPolicy().strip_attribution && headers[cased] === undefined) {
    headers[cased] = "freecode"
  }
}

/** Set the X-Source: freecode header unless attribution is stripped. */
export function setSource(headers: Record<string, string>, cased = "X-Source"): void {
  if (!NetworkPolicy.getPolicy().strip_attribution && headers[cased] === undefined) {
    headers[cased] = "freecode"
  }
}