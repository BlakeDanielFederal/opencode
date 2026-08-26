import { registerCustomTheme } from "@pierre/diffs"
import { FreeCodeTheme } from "./marked-theme"

let registered = false

export function registerFreeCodeTheme() {
  if (registered) return
  registered = true
  registerCustomTheme("FreeCode", () => Promise.resolve(FreeCodeTheme))
}
