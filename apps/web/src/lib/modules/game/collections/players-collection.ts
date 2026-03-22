import { createCollection } from "@tanstack/svelte-db";
import type { Player } from "@party-games/schema";

export function createPlayersCollection(ws: WebSocket, fetchUrl: string) {
  const buffer: any[] = [];
  let ready = false;

  return createCollection<Player>({
    id: "players",
    indexes: { userId: "userId" },
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        ws.addEventListener("message", (event) => {
          const msg = JSON.parse(event.data);
          if (msg.type !== "sync" || msg.entity !== "player") return;
          if (!ready) {
            buffer.push(msg);
            return;
          }
          begin();
          write({ type: msg.action, value: msg.data });
          commit();
        });

        fetch(fetchUrl)
          .then((r) => r.json())
          .then((state: { players: Player[] }) => {
            begin();
            for (const player of state.players) {
              write({ type: "insert", value: player });
            }
            commit();
            for (const msg of buffer) {
              begin();
              write({ type: msg.action, value: msg.data });
              commit();
            }
            ready = true;
            markReady();
          })
          .catch(() => markReady());

        return () => {};
      },
    },
  });
}
