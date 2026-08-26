import { Config, ConfigProvider, Context, Effect, Layer, Option } from "effect"
import { ConfigService } from "@/effect/config-service"

const bool = (name: string) => Config.boolean(name).pipe(Config.withDefault(false))
const positiveInteger = (name: string) =>
  Config.number(name).pipe(
    Config.map((value) => (Number.isInteger(value) && value > 0 ? value : undefined)),
    Config.orElse(() => Config.succeed(undefined)),
  )
const experimental = bool("FREECODE_EXPERIMENTAL")
const enabledByExperimental = (name: string) =>
  Config.all({ experimental, enabled: Config.boolean(name).pipe(Config.option) }).pipe(
    Config.map((flags) => Option.getOrElse(flags.enabled, () => flags.experimental)),
  )

export class Service extends ConfigService.Service<Service>()("@freecode/RuntimeFlags", {
  autoShare: bool("FREECODE_AUTO_SHARE"),
  pure: bool("FREECODE_PURE"),
  disableDefaultPlugins: bool("FREECODE_DISABLE_DEFAULT_PLUGINS"),
  disableEmbeddedWebUi: bool("FREECODE_DISABLE_EMBEDDED_WEB_UI"),
  disableExternalSkills: bool("FREECODE_DISABLE_EXTERNAL_SKILLS"),
  disableLspDownload: bool("FREECODE_DISABLE_LSP_DOWNLOAD"),
  disableClaudeCodePrompt: Config.all({
    broad: bool("FREECODE_DISABLE_CLAUDE_CODE"),
    direct: bool("FREECODE_DISABLE_CLAUDE_CODE_PROMPT"),
  }).pipe(Config.map((flags) => flags.broad || flags.direct)),
  disableClaudeCodeSkills: Config.all({
    broad: bool("FREECODE_DISABLE_CLAUDE_CODE"),
    direct: bool("FREECODE_DISABLE_CLAUDE_CODE_SKILLS"),
  }).pipe(Config.map((flags) => flags.broad || flags.direct)),
  enableExa: Config.all({
    experimental,
    enabled: bool("FREECODE_ENABLE_EXA"),
    legacy: bool("FREECODE_EXPERIMENTAL_EXA"),
  }).pipe(Config.map((flags) => flags.experimental || flags.enabled || flags.legacy)),
  enableParallel: Config.all({
    enabled: bool("FREECODE_ENABLE_PARALLEL"),
    legacy: bool("FREECODE_EXPERIMENTAL_PARALLEL"),
  }).pipe(Config.map((flags) => flags.enabled || flags.legacy)),
  enableExperimentalModels: bool("FREECODE_ENABLE_EXPERIMENTAL_MODELS"),
  enableQuestionTool: bool("FREECODE_ENABLE_QUESTION_TOOL"),
  experimentalReferences: enabledByExperimental("FREECODE_EXPERIMENTAL_REFERENCES"),
  experimentalBackgroundSubagents: enabledByExperimental("FREECODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS"),
  experimentalLspTy: bool("FREECODE_EXPERIMENTAL_LSP_TY"),
  experimentalLspTool: enabledByExperimental("FREECODE_EXPERIMENTAL_LSP_TOOL"),
  experimentalOxfmt: enabledByExperimental("FREECODE_EXPERIMENTAL_OXFMT"),
  experimentalPlanMode: enabledByExperimental("FREECODE_EXPERIMENTAL_PLAN_MODE"),
  experimentalCodeMode: enabledByExperimental("FREECODE_EXPERIMENTAL_CODE_MODE"),
  experimentalEventSystem: enabledByExperimental("FREECODE_EXPERIMENTAL_EVENT_SYSTEM"),
  experimentalWorkspaces: enabledByExperimental("FREECODE_EXPERIMENTAL_WORKSPACES"),
  experimentalIconDiscovery: enabledByExperimental("FREECODE_EXPERIMENTAL_ICON_DISCOVERY"),
  outputTokenMax: positiveInteger("FREECODE_EXPERIMENTAL_OUTPUT_TOKEN_MAX"),
  bashDefaultTimeoutMs: positiveInteger("FREECODE_EXPERIMENTAL_BASH_DEFAULT_TIMEOUT_MS"),
  experimentalNativeLlm: bool("FREECODE_EXPERIMENTAL_NATIVE_LLM"),
  experimentalWebSockets: bool("FREECODE_EXPERIMENTAL_WEBSOCKETS"),
  client: Config.string("FREECODE_CLIENT").pipe(Config.withDefault("cli")),
}) {}

export type Info = Context.Service.Shape<typeof Service>

const emptyConfigLayer = Service.layer.pipe(
  Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({}))),
  Layer.orDie,
)

export const layer = (overrides: Partial<Info> = {}) =>
  Layer.effect(
    Service,
    Effect.gen(function* () {
      const flags = yield* Service
      return Service.of({ ...flags, ...overrides })
    }),
  ).pipe(Layer.provide(emptyConfigLayer))

export const node = LayerNode.make({ service: Service, layer: Service.layer.pipe(Layer.orDie), deps: [] })

export * as RuntimeFlags from "./runtime-flags"
import { LayerNode } from "@freecode-ai/core/effect/layer-node"
