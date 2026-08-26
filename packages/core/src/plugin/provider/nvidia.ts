import { Effect } from "effect"
import { define } from "../internal"
import { setReferer, setTitle } from "./referer"

export const NvidiaPlugin = define({
  id: "nvidia",
  effect: Effect.fn(function* (ctx) {
    yield* ctx.catalog.transform(
      Effect.fn(function* (evt) {
        for (const item of evt.provider.list()) {
          if (item.provider.api.type !== "aisdk") continue
          if (item.provider.api.package !== "@ai-sdk/openai-compatible") continue
          if (item.provider.api.url !== "https://integrate.api.nvidia.com/v1") continue
          evt.provider.update(item.provider.id, (provider) => {
            setReferer(provider.request.headers)
            setTitle(provider.request.headers)
            provider.request.headers["X-BILLING-INVOKE-ORIGIN"] ??= "FreeCode"
          })
        }
      }),
    )
  }),
})
