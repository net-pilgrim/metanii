<script lang="ts">
  import { Canvas } from '@threlte/core';
  import BeadsScene from './lib/BeadsScene.svelte';
  import { vibrateBead, vibrateLimit } from './lib/haptics';

  const STORAGE_KEY = 'metanii_state_v1';

  // Load initial state from localStorage or defaults
  let stored: Record<string, any> = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch (e) {}

  let count = $state(typeof stored.count === 'number' ? stored.count : 0);
  let limit = $state(typeof stored.limit === 'number' ? Math.max(1, Math.min(999, stored.limit)) : 40);
  let hapticLimit = $state(typeof stored.hapticLimit === 'boolean' ? stored.hapticLimit : true);
  let hapticBead = $state(typeof stored.hapticBead === 'boolean' ? stored.hapticBead : true);

  let stepIndex = $derived(typeof stored.stepIndex === 'number' ? stored.stepIndex : count);
  let cycleStartStep = $derived(typeof stored.cycleStartStep === 'number' ? stored.cycleStartStep : 0);
  let dragOffset = $state(0);
  let hasSwiped = $state(false);
  let settingsOpen = $state(false);

  let atLimit = $derived(count >= limit);

  // Save state on change
  $effect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          count,
          limit,
          hapticLimit,
          hapticBead,
          stepIndex,
          cycleStartStep
        })
      );
    } catch (e) {}
  });

  function advanceBead() {
    if (count >= limit) {
      cycleStartStep = stepIndex;
      count = 1;
      stepIndex += 1;
    } else {
      count += 1;
      stepIndex += 1;
    }
    hasSwiped = true;

    if (count === limit && hapticLimit) {
      vibrateLimit();
    } else if (hapticBead) {
      vibrateBead();
    }
  }

  function undoBead() {
    if (count > 0) {
      count -= 1;
      stepIndex -= 1;
      if (hapticBead) vibrateBead();
    }
  }

  function resetCount() {
    count = 0;
    cycleStartStep = stepIndex;
    if (hapticBead) vibrateBead();
  }

  function updateLimit(newLimit: number) {
    const clamped = Math.max(1, Math.min(999, newLimit));
    limit = clamped;
    if (count > limit) {
      count = limit;
    }
  }

  // Pointer gesture handlers
  let startY = 0;
  let startTime = 0;

  function onPointerDown(e: PointerEvent) {
    if (settingsOpen) return;
    startY = e.clientY;
    startTime = performance.now();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent) {
    if (settingsOpen || startY === 0) return;
    const deltaY = e.clientY - startY;
    dragOffset = Math.max(-1.1, Math.min(1.1, deltaY / 72));
  }

  function onPointerUp(e: PointerEvent) {
    if (settingsOpen || startY === 0) return;
    const elapsedMs = performance.now() - startTime;
    const deltaY = e.clientY - startY;
    const velocity = deltaY / Math.max(1, elapsedMs);

    if (dragOffset >= 0.35 || (deltaY > 24 && velocity > 0.35)) {
      advanceBead();
    } else if (dragOffset <= -0.35 && count > 0) {
      undoBead();
    }

    dragOffset = 0;
    startY = 0;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (err) {}
  }

  function onPointerCancel(e: PointerEvent) {
    dragOffset = 0;
    startY = 0;
  }

  // Keyboard accessibility
  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      settingsOpen = false;
      return;
    }
    if (settingsOpen) return;

    if (e.key === 'ArrowDown' || e.key === ' ') {
      e.preventDefault();
      advanceBead();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      undoBead();
    }
  }
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div
  class="canvas-wrapper"
  role="region"
  aria-label="Interactive Beads Canvas"
  onpointerdown={onPointerDown}
  onpointermove={onPointerMove}
  onpointerup={onPointerUp}
  onpointercancel={onPointerCancel}
>
  <Canvas>
    <BeadsScene
      {count}
      {stepIndex}
      {cycleStartStep}
      {limit}
      {dragOffset}
      {atLimit}
    />
  </Canvas>
</div>

<header class="hud-top">
  <div class="count-display" class:at-limit={atLimit}>
    {count} / {limit}
  </div>
  <div class="hud-actions">
    <button class="icon-btn" onclick={resetCount} title="Reset count" aria-label="Reset count">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
        <path d="M3 3v5h5"></path>
      </svg>
    </button>
    <button class="icon-btn" onclick={() => (settingsOpen = true)} title="Settings" aria-label="Settings">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="3"></circle>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l.06-.06a1.65 1.65 0 0 0 .33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
      </svg>
    </button>
  </div>
</header>

<div class="swipe-hint" class:hidden={hasSwiped}>
  Swipe down to count
</div>

{#if settingsOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
  <div class="settings-backdrop" role="button" tabindex="0" onclick={() => (settingsOpen = false)}>
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions -->
    <div class="settings-sheet" role="region" aria-label="Settings Sheet" onclick={(e) => e.stopPropagation()}>
      <h2 class="settings-title">Settings</h2>

      <div class="setting-group">
        <span class="setting-label">Bead Limit Presets</span>
        <div class="preset-pills">
          {#each [12, 33, 40, 50, 100] as preset}
            <button
              class="preset-pill"
              class:active={limit === preset}
              onclick={() => updateLimit(preset)}
            >
              {preset}
            </button>
          {/each}
        </div>
      </div>

      <div class="setting-group">
        <label class="setting-label" for="limit-input">Custom Limit (1–999)</label>
        <input
          id="limit-input"
          class="numeric-input"
          type="number"
          min="1"
          max="999"
          value={limit}
          oninput={(e) => updateLimit(parseInt((e.target as HTMLInputElement).value) || 1)}
        />
      </div>

      <div class="setting-group" style="gap: 12px; margin-top: 4px;">
        <label class="checkbox-label">
          <input type="checkbox" bind:checked={hapticLimit} />
          Vibrate on limit
        </label>
        <label class="checkbox-label">
          <input type="checkbox" bind:checked={hapticBead} />
          Light tick per bead
        </label>
      </div>

      <div class="settings-actions">
        <button
          class="action-btn"
          onclick={() => {
            vibrateLimit();
          }}
        >
          Test vibration
        </button>
        <button class="action-btn primary" onclick={() => (settingsOpen = false)}>
          Done
        </button>
      </div>
    </div>
  </div>
{/if}
