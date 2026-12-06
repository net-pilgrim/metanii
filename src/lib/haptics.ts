export function isHapticsSupported(): boolean {
  return typeof window !== 'undefined' && 'vibrate' in navigator;
}

export function vibrateBead(): void {
  navigator.vibrate?.(15);
}

export function vibrateLimit(): void {
  navigator.vibrate?.([140, 70, 200]);
}

// Note: If wrapped with Tauri later, @tauri-apps/plugin-haptics can be plugged in here.
