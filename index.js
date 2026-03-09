const { execSync } = require("child_process");

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#FC3C44"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.5 14.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5zM10 16.5c0 .83-.67 1.5-1.5 1.5S7 17.33 7 16.5 7.67 15 8.5 15s1.5.67 1.5 1.5zM15.5 8v5h-1V9.5l-5 1.5V16h-1V10l7-2z"/></svg>`;

let controller = null;
let pollInterval = null;
let pollIntervalMs = 3000;
let preferencePorts = [];
let actionPorts = [];
let lastState = null;

// --- Apple Music JXA helpers ---

function runJxa(script) {
  try {
    const escaped = script.replace(/'/g, "'\\''");
    return execSync(`osascript -l JavaScript -e '${escaped}'`, {
      timeout: 5000,
    })
      .toString()
      .trim();
  } catch (e) {
    return "";
  }
}

function isMusicRunning() {
  const result = runJxa(
    'Application("System Events").processes.whose({name: "Music"}).length'
  );
  return result === "1";
}

function getNowPlaying() {
  const raw = runJxa(`
    const app = Application("Music");
    const state = app.playerState();
    if (state === "stopped") {
      JSON.stringify({name:"",artist:"",progress:0,duration:0,playing:false,loved:false});
    } else {
      const t = app.currentTrack();
      JSON.stringify({
        name: t.name(),
        artist: t.artist(),
        progress: Math.floor(app.playerPosition()),
        duration: Math.floor(t.duration()),
        playing: state === "playing",
        loved: t.loved()
      });
    }
  `);
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function playPause() {
  runJxa('Application("Music").playpause()');
}

function play() {
  runJxa('Application("Music").play()');
}

function pause() {
  runJxa('Application("Music").pause()');
}

function nextTrack() {
  runJxa('Application("Music").nextTrack()');
}

function previousTrack() {
  runJxa('Application("Music").previousTrack()');
}

function toggleLove() {
  runJxa(
    'const t = Application("Music").currentTrack(); t.loved = !t.loved()'
  );
}

// --- Escape strings for Lua ---

function escapeLua(str) {
  if (!str) return "";
  return str
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "");
}

// --- Polling ---

function startPolling() {
  stopPolling();
  pollInterval = setInterval(() => {
    try {
      const running = isMusicRunning();
      if (!running) {
        sendStateToPreferences({
          running: false,
          name: "",
          artist: "",
          progress: 0,
          duration: 0,
          playing: false,
          loved: false,
        });
        return;
      }

      const state = getNowPlaying();
      if (!state) return;

      lastState = { ...state, running: true };

      // Send to preference ports
      sendStateToPreferences(lastState);

      // Send to editor via Lua callback
      if (controller) {
        const trackName = escapeLua(state.name);
        const artist = escapeLua(state.artist);
        controller.sendMessageToEditor(
          {
            type: "execute-lua-script",
            script: `apple_music_callback('${trackName}','${artist}',${state.progress},${state.duration},${state.loved},${state.playing})`,
          },
          true
        );
      }
    } catch (e) {
      // Silently handle polling errors
    }
  }, pollIntervalMs);
}

function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}

function sendStateToPreferences(state) {
  for (const port of preferencePorts) {
    try {
      port.postMessage({ type: "state", data: state });
    } catch (e) {
      // Port might be closed
    }
  }
}

function sendStateToActions(state) {
  for (const port of actionPorts) {
    try {
      port.postMessage({ type: "state", data: state });
    } catch (e) {
      // Port might be closed
    }
  }
}

// --- Package exports ---

const packageExports = {
  loadPackage(gridController, persistedData) {
    controller = gridController;

    if (persistedData && persistedData.pollIntervalMs) {
      pollIntervalMs = persistedData.pollIntervalMs;
    }

    // Register the Playstate action
    controller.addAction({
      short: "xamp",
      name: "Playstate",
      displayName: "Playstate",
      category: "apple-music",
      color: "#FC3C44",
      blockIcon: ICON_SVG,
      icon: ICON_SVG,
      actionComponent: "apple-music-playstate-action",
      defaultLua: 'gps("package-apple-music", "playstate", "toggle")',
      suggestedActions: [
        {
          displayName: "Toggle Play/Pause",
          defaultLua: 'gps("package-apple-music", "playstate", "toggle")',
        },
        {
          displayName: "Next Track",
          defaultLua: 'gps("package-apple-music", "playstate", "next")',
        },
        {
          displayName: "Previous Track",
          defaultLua: 'gps("package-apple-music", "playstate", "previous")',
        },
        {
          displayName: "Play",
          defaultLua: 'gps("package-apple-music", "playstate", "play")',
        },
        {
          displayName: "Pause",
          defaultLua: 'gps("package-apple-music", "playstate", "pause")',
        },
        {
          displayName: "Toggle Love",
          defaultLua: 'gps("package-apple-music", "playstate", "love")',
        },
      ],
    });

    // Start polling
    startPolling();
  },

  unloadPackage() {
    stopPolling();

    if (controller) {
      controller.removeAction("xamp");
      controller = null;
    }

    for (const port of preferencePorts) {
      try {
        port.close();
      } catch (e) {}
    }
    for (const port of actionPorts) {
      try {
        port.close();
      } catch (e) {}
    }
    preferencePorts = [];
    actionPorts = [];
    lastState = null;
  },

  addMessagePort(port, senderId) {
    if (senderId === "preference") {
      preferencePorts.push(port);

      port.on("message", (e) => {
        const msg = e.data;
        if (!msg || !msg.type) return;

        switch (msg.type) {
          case "get-state": {
            const running = isMusicRunning();
            if (running) {
              const state = getNowPlaying();
              if (state) {
                lastState = { ...state, running: true };
                try {
                  port.postMessage({ type: "state", data: lastState });
                } catch (e) {}
              }
            } else {
              try {
                port.postMessage({
                  type: "state",
                  data: {
                    running: false,
                    name: "",
                    artist: "",
                    progress: 0,
                    duration: 0,
                    playing: false,
                    loved: false,
                  },
                });
              } catch (e) {}
            }
            break;
          }
          case "command": {
            if (msg.command) {
              packageExports.sendMessage([msg.command]);
            }
            break;
          }
          case "set-interval": {
            if (msg.interval && typeof msg.interval === "number") {
              pollIntervalMs = Math.max(1000, Math.min(30000, msg.interval));
              startPolling();
              if (controller && controller.persistData) {
                controller.persistData({ pollIntervalMs });
              }
            }
            break;
          }
        }
      });

      port.start();

      // Send current state immediately
      if (lastState) {
        try {
          port.postMessage({ type: "state", data: lastState });
        } catch (e) {}
      }
    } else if (senderId === "action") {
      actionPorts.push(port);

      port.on("message", (e) => {
        const msg = e.data;
        if (!msg || !msg.type) return;

        if (msg.type === "get-state" && lastState) {
          try {
            port.postMessage({ type: "state", data: lastState });
          } catch (e) {}
        }
      });

      port.start();
    }

    port.on("close", () => {
      preferencePorts = preferencePorts.filter((p) => p !== port);
      actionPorts = actionPorts.filter((p) => p !== port);
    });
  },

  sendMessage(args) {
    if (!args || args.length === 0) return;

    const category = args[0];

    if (category === "playstate") {
      const command = args.length > 1 ? args[1] : "toggle";

      switch (command) {
        case "toggle":
          playPause();
          break;
        case "play":
          play();
          break;
        case "pause":
          pause();
          break;
        case "next":
          nextTrack();
          break;
        case "previous":
          previousTrack();
          break;
        case "love":
          toggleLove();
          break;
        default:
          console.log(`[Apple Music] Unknown playstate command: ${command}`);
      }
    }
  },
};

module.exports = packageExports;
