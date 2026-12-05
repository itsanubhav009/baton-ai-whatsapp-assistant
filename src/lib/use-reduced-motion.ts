"use client"

import { useSyncExternalStore } from "react"

const query = "(prefers-reduced-motion: reduce)"

function subscribe(cb: () => void) {
  const mq = window.matchMedia(query)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

/** Reduced-motion preference that matches the server render during hydration (false), then updates. */
export function useReducedMotionSafe() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}
