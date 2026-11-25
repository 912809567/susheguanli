import { ref } from 'vue'
import type { GateEvent } from '@/types'

type GateListener = (event: GateEvent) => void

const connected = ref(false)
const recentEvents = ref<GateEvent[]>([])
const listeners = new Set<GateListener>()

let ws: WebSocket | null = null
let reconnectTimer: number | null = null
let refCount = 0

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/ws`
}

function connect() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return
  }
  try {
    ws = new WebSocket(getWsUrl())
    ws.onopen = () => {
      connected.value = true
    }
    ws.onmessage = evt => {
      try {
        const msg = JSON.parse(evt.data)
        if (msg.type === 'connected' && Array.isArray(msg.payload?.recentEvents)) {
          recentEvents.value = msg.payload.recentEvents
        } else if (msg.type === 'gate_event' && msg.payload) {
          recentEvents.value = [msg.payload, ...recentEvents.value].slice(0, 15)
          for (const fn of listeners) {
            fn(msg.payload)
          }
        }
      } catch {
        // ignore malformed frames
      }
    }
    ws.onclose = () => {
      connected.value = false
      ws = null
      if (refCount > 0 && !reconnectTimer) {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null
          connect()
        }, 3000)
      }
    }
    ws.onerror = () => {
      connected.value = false
    }
  } catch {
    connected.value = false
  }
}

export function useGateSocket(onEvent?: GateListener) {
  refCount++
  if (onEvent) listeners.add(onEvent)
  connect()

  function dispose() {
    if (onEvent) listeners.delete(onEvent)
    refCount = Math.max(0, refCount - 1)
    if (refCount === 0 && ws) {
      ws.close()
      ws = null
      connected.value = false
    }
  }

  return {
    connected,
    recentEvents,
    dispose
  }
}
