const { WebSocketServer } = require("ws")

class WsHub {
  constructor() {
    this.wss = null
    this.clients = new Set()
    this.recentGateEvents = []
  }

  attach(httpServer) {
    if (this.wss) return this.wss
    this.wss = new WebSocketServer({ server: httpServer, path: "/ws" })

    this.wss.on("connection", ws => {
      this.clients.add(ws)
      ws.isAlive = true
      ws.on("pong", () => {
        ws.isAlive = true
      })
      ws.on("close", () => {
        this.clients.delete(ws)
      })
      ws.on("error", () => {
        this.clients.delete(ws)
      })
      // 握手成功时下发连接确认和最近流水
      ws.send(
        JSON.stringify({
          type: "connected",
          payload: {
            onlineClients: this.clients.size,
            recentEvents: this.recentGateEvents.slice(0, 12),
            serverTime: new Date().toISOString()
          }
        })
      )
    })

    // 心跳检测清理死连接
    this.heartbeat = setInterval(() => {
      for (const ws of this.clients) {
        if (!ws.isAlive) {
          this.clients.delete(ws)
          ws.terminate()
          continue
        }
        ws.isAlive = false
        ws.ping()
      }
    }, 30000)

    return this.wss
  }

  pushGateEvent(event) {
    this.recentGateEvents.unshift(event)
    if (this.recentGateEvents.length > 30) {
      this.recentGateEvents.length = 30
    }
    this.broadcast("gate_event", event)
  }

  broadcast(type, payload) {
    const message = JSON.stringify({
      type,
      payload,
      timestamp: new Date().toISOString()
    })
    for (const ws of this.clients) {
      if (ws.readyState === 1) {
        ws.send(message)
      }
    }
  }

  getRecentEvents() {
    return this.recentGateEvents.slice(0, 20)
  }

  getClientCount() {
    return this.clients.size
  }
}

module.exports = new WsHub()
