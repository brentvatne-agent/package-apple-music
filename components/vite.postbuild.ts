import type { Plugin } from "vite";
import { WebSocket } from "ws";

export function notifyEditorAfterBuildPlugin(): Plugin {
  return {
    name: "notify-editor-after-build",
    closeBundle() {
      try {
        const ws = new WebSocket("ws://localhost:1337");
        ws.on("open", () => {
          ws.send(JSON.stringify({ type: "package-component-update" }));
          ws.close();
        });
      } catch (e) {}
    },
  };
}
