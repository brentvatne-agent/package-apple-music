<svelte:options
  customElement={{ tag: "apple-music-preference", shadow: "none" }}
/>

<script>
  import { onMount, onDestroy } from "svelte";

  export let sendMessageToPackageManager = undefined;

  let port = null;
  let state = {
    running: false,
    name: "",
    artist: "",
    progress: 0,
    duration: 0,
    playing: false,
    loved: false,
  };
  let fetchInterval = 3000;

  onMount(() => {
    if (sendMessageToPackageManager) {
      port = sendMessageToPackageManager("preference");
      if (port) {
        port.onmessage = (e) => {
          const msg = e.data;
          if (msg && msg.type === "state") {
            state = msg.data;
          }
        };
        port.postMessage({ type: "get-state" });
      }
    }
  });

  onDestroy(() => {
    if (port) {
      try {
        port.close();
      } catch (e) {}
    }
  });

  function sendCommand(command) {
    if (port) {
      port.postMessage({ type: "command", command });
    }
  }

  function handleIntervalChange(e) {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val) && val >= 1000 && val <= 30000) {
      fetchInterval = val;
      if (port) {
        port.postMessage({ type: "set-interval", interval: val });
      }
    }
  }

  function formatTime(seconds) {
    if (!seconds || seconds <= 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  $: progressPercent =
    state.duration > 0 ? (state.progress / state.duration) * 100 : 0;
</script>

<div class="preferences">
  <div class="section">
    <div class="section-header">Status</div>
    <div class="status-row">
      <span class="status-dot" class:connected={state.running}></span>
      <span class="status-text">
        {state.running ? "Music app is running" : "Music app is not running"}
      </span>
    </div>
    <div class="hint">
      No sign-in required. Apple Music is controlled natively via macOS.
    </div>
  </div>

  {#if state.running}
    <div class="section">
      <div class="section-header">Now Playing</div>
      {#if state.name}
        <div class="track-info">
          <div class="track-name">{state.name}</div>
          <div class="track-artist">{state.artist || "Unknown Artist"}</div>
          <div class="progress-container">
            <div class="progress-bar">
              <div
                class="progress-fill"
                style="width: {progressPercent}%"
              ></div>
            </div>
            <div class="progress-times">
              <span>{formatTime(state.progress)}</span>
              <span>{formatTime(state.duration)}</span>
            </div>
          </div>
          {#if state.loved}
            <div class="loved-badge">Loved</div>
          {/if}
        </div>
      {:else}
        <div class="no-track">No track playing</div>
      {/if}
    </div>

    <div class="section">
      <div class="section-header">Controls</div>
      <div class="controls">
        <button
          class="control-btn"
          on:click={() => sendCommand("previous")}
          title="Previous"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
          </svg>
        </button>

        {#if state.playing}
          <button
            class="control-btn primary"
            on:click={() => sendCommand("pause")}
            title="Pause"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
            </svg>
          </button>
        {:else}
          <button
            class="control-btn primary"
            on:click={() => sendCommand("play")}
            title="Play"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        {/if}

        <button
          class="control-btn"
          on:click={() => sendCommand("next")}
          title="Next"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </button>

        <button
          class="control-btn"
          class:active={state.loved}
          on:click={() => sendCommand("love")}
          title="Toggle Love"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={state.loved ? "#FC3C44" : "currentColor"}
          >
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            />
          </svg>
        </button>
      </div>
    </div>
  {/if}

  <div class="section">
    <div class="section-header">Settings</div>
    <label class="setting-row">
      <span class="setting-label">Fetch interval (ms)</span>
      <input
        class="setting-input"
        type="number"
        min="1000"
        max="30000"
        step="500"
        value={fetchInterval}
        on:change={handleIntervalChange}
      />
    </label>
    <div class="hint">How often to poll Apple Music for now-playing info (1000-30000ms).</div>
  </div>
</div>

<style>
  .preferences {
    font-family: system-ui, -apple-system, sans-serif;
    color: #e0e0e0;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .section-header {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    color: #888;
    letter-spacing: 0.5px;
  }

  .status-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #666;
  }

  .status-dot.connected {
    background: #34c759;
  }

  .status-text {
    font-size: 13px;
  }

  .hint {
    font-size: 11px;
    color: #666;
  }

  .track-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .track-name {
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track-artist {
    font-size: 12px;
    color: #999;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .progress-container {
    margin-top: 4px;
  }

  .progress-bar {
    height: 3px;
    background: #333;
    border-radius: 2px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: #fc3c44;
    border-radius: 2px;
    transition: width 0.3s ease;
  }

  .progress-times {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: #666;
    margin-top: 2px;
  }

  .loved-badge {
    display: inline-flex;
    align-self: flex-start;
    font-size: 10px;
    color: #fc3c44;
    border: 1px solid #fc3c44;
    border-radius: 4px;
    padding: 1px 6px;
    margin-top: 2px;
  }

  .no-track {
    font-size: 13px;
    color: #666;
    font-style: italic;
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .control-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid #444;
    background: #2a2a2a;
    color: #e0e0e0;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .control-btn:hover {
    background: #3a3a3a;
    border-color: #666;
  }

  .control-btn.primary {
    width: 36px;
    height: 36px;
    background: #fc3c44;
    border-color: #fc3c44;
    color: white;
  }

  .control-btn.primary:hover {
    background: #e0353c;
  }

  .control-btn.active {
    border-color: #fc3c44;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .setting-label {
    font-size: 13px;
  }

  .setting-input {
    width: 80px;
    background: #2a2a2a;
    color: #e0e0e0;
    border: 1px solid #444;
    border-radius: 4px;
    padding: 4px 8px;
    font-size: 13px;
    text-align: right;
    outline: none;
  }

  .setting-input:focus {
    border-color: #fc3c44;
  }
</style>
