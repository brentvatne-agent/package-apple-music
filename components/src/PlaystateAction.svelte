<svelte:options
  customElement={{ tag: "apple-music-playstate-action", shadow: "none" }}
/>

<script>
  import { createEventDispatcher, onMount, onDestroy } from "svelte";

  export let sendMessageToPackageManager = undefined;
  export let index = undefined;

  const dispatch = createEventDispatcher();

  const suggestions = [
    {
      displayName: "Toggle Play/Pause",
      lua: 'gps("package-apple-music", "playstate", "toggle")',
    },
    {
      displayName: "Next Track",
      lua: 'gps("package-apple-music", "playstate", "next")',
    },
    {
      displayName: "Previous Track",
      lua: 'gps("package-apple-music", "playstate", "previous")',
    },
    {
      displayName: "Play",
      lua: 'gps("package-apple-music", "playstate", "play")',
    },
    {
      displayName: "Pause",
      lua: 'gps("package-apple-music", "playstate", "pause")',
    },
    {
      displayName: "Toggle Love",
      lua: 'gps("package-apple-music", "playstate", "love")',
    },
  ];

  let selectedCommand = "toggle";

  const commandMap = {
    toggle: 'gps("package-apple-music", "playstate", "toggle")',
    next: 'gps("package-apple-music", "playstate", "next")',
    previous: 'gps("package-apple-music", "playstate", "previous")',
    play: 'gps("package-apple-music", "playstate", "play")',
    pause: 'gps("package-apple-music", "playstate", "pause")',
    love: 'gps("package-apple-music", "playstate", "love")',
  };

  function handleSelect(e) {
    selectedCommand = e.target.value;
    dispatch("output", { script: commandMap[selectedCommand] });
  }
</script>

<div class="action-container">
  <div class="action-header">
    <span class="action-icon">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="#FC3C44"
      >
        <path
          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.5 14.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5zM10 16.5c0 .83-.67 1.5-1.5 1.5S7 17.33 7 16.5 7.67 15 8.5 15s1.5.67 1.5 1.5zM15.5 8v5h-1V9.5l-5 1.5V16h-1V10l7-2z"
        />
      </svg>
    </span>
    <span class="action-title">Apple Music Playstate</span>
  </div>

  <div class="action-body">
    <label class="action-label">Command</label>
    <select class="action-select" value={selectedCommand} on:change={handleSelect}>
      <option value="toggle">Toggle Play/Pause</option>
      <option value="next">Next Track</option>
      <option value="previous">Previous Track</option>
      <option value="play">Play</option>
      <option value="pause">Pause</option>
      <option value="love">Toggle Love</option>
    </select>
  </div>
</div>

<style>
  .action-container {
    font-family: system-ui, -apple-system, sans-serif;
    padding: 8px;
    color: #e0e0e0;
  }

  .action-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .action-icon {
    display: flex;
    align-items: center;
  }

  .action-title {
    font-size: 13px;
    font-weight: 600;
  }

  .action-body {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .action-label {
    font-size: 11px;
    color: #999;
    text-transform: uppercase;
  }

  .action-select {
    background: #2a2a2a;
    color: #e0e0e0;
    border: 1px solid #444;
    border-radius: 4px;
    padding: 6px 8px;
    font-size: 13px;
    outline: none;
  }

  .action-select:focus {
    border-color: #fc3c44;
  }
</style>
