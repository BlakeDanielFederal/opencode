import { run as runTui, type TuiInput } from "@freecode-ai/tui"
import { Global } from "@freecode-ai/core/global"
import { AppNodeBuilder } from "@freecode-ai/core/effect/app-node-builder"
import { Effect } from "effect"

export function run(input: TuiInput) {
  return runTui(input).pipe(Effect.provide(AppNodeBuilder.build(Global.node)))
}
