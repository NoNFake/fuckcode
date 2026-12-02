import { Plugin } from "@opencode/plugin/tui"
import { Pet } from "./pet"

export default Plugin.define({
  id: "opencode.pet",
  setup(context) {
    context.ui.slot({
      before: "home.footer",
      render: () => (
        <box width="100%" flexShrink={0} paddingLeft={2} paddingRight={2} alignItems="flex-start">
          <Pet />
        </box>
      ),
    })
    context.ui.slot({
      before: "sidebar.footer",
      render: (input) => (
        <box flexShrink={0} alignItems="flex-start" paddingLeft={1}>
          <Pet sessionID={input.sessionID} />
        </box>
      ),
    })
  },
})
