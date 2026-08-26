import { addons, types } from "storybook/manager-api"
import { ThemeTool } from "./theme-tool"

addons.register("freecode/theme-toggle", () => {
  addons.add("freecode/theme-toggle/tool", {
    type: types.TOOL,
    title: "Theme",
    match: ({ viewMode }) => viewMode === "story" || viewMode === "docs",
    render: ThemeTool,
  })
})
