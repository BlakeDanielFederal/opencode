import { AgentV2 } from "@freecode-ai/core/agent"
import { AISDK } from "@freecode-ai/core/aisdk"
import { Catalog } from "@freecode-ai/core/catalog"
import { CommandV2 } from "@freecode-ai/core/command"
import { Credential } from "@freecode-ai/core/credential"
import { AppNodeBuilder } from "@freecode-ai/core/effect/app-node-builder"
import { LayerNodePlatform } from "@freecode-ai/core/effect/app-node-platform"
import { LayerNode } from "@freecode-ai/core/effect/layer-node"
import { EventV2 } from "@freecode-ai/core/event"
import { FileSystem } from "@freecode-ai/core/filesystem"
import { FSUtil } from "@freecode-ai/core/fs-util"
import { Integration } from "@freecode-ai/core/integration"
import { Location } from "@freecode-ai/core/location"
import { Npm } from "@freecode-ai/core/npm"
import { PluginV2 } from "@freecode-ai/core/plugin"
import { Reference } from "@freecode-ai/core/reference"
import { SkillV2 } from "@freecode-ai/core/skill"
import { Effect, Layer } from "effect"
import { tempLocationLayer } from "../fixture/location"
import { NetworkPolicy } from "@freecode-ai/core/network/policy"

// The hardened app strips opencode's attribution headers (HTTP-Referer, X-Title,
// X-Source) from provider requests by default (network.strip_attribution). These
// plugin tests verify the legacy attribution behavior, so opt into it being set.
process.env["FREECODE_NETWORK_STRIP_ATTRIBUTION"] = "false"
NetworkPolicy.resetPolicyCache()

const npmLayer = Layer.succeed(
  Npm.Service,
  Npm.Service.of({
    add: () => Effect.succeed({ directory: "", entrypoint: undefined }),
    install: () => Effect.void,
    which: () => Effect.succeed(undefined),
  }),
)

export const PluginTestLayer = AppNodeBuilder.build(
  LayerNode.group([
    FileSystem.node,
    FSUtil.node,
    Location.node,
    Npm.node,
    Credential.node,
    EventV2.node,
    LayerNodePlatform.httpClient,
    PluginV2.node,
    AgentV2.node,
    AISDK.node,
    Catalog.node,
    CommandV2.node,
    Integration.node,
    Reference.node,
    SkillV2.node,
  ]),
  [
    [Location.node, tempLocationLayer],
    [Npm.node, npmLayer],
  ],
)
