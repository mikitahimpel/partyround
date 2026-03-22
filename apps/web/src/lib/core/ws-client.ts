export function createWsConnection(roomCode: string, userId: string): WebSocket {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const url = `${protocol}//${location.host}/api/ws/room/${roomCode}?userId=${userId}`;
  return new WebSocket(url);
}

export function sendAction(ws: WebSocket, action: string, payload: unknown) {
  ws.send(JSON.stringify({ type: "action", action, payload }));
}
