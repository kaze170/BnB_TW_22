import type { PacketReader } from "../crypto/packet-io.ts";
import type { PlayerSession, WorldState } from "../models/world-state.ts";
import { getCatalogOpcode } from "../protocol/catalog.ts";
import { handleAuthPacket } from "./auth-handler.ts";
import { handleGamePacket } from "./game-handler.ts";
import { handleLobbyPacket } from "./lobby-handler.ts";
import { handleRoomPacket } from "./room-handler.ts";
import { handleShopAndSocialPacket } from "./shop-social-handler.ts";

// The shop connection only carries the shop/market family. Derived from
// `shop-social-handler`'s case list; `packet-router.test.ts` keeps this set
// in sync with the source so a new case cannot silently become reachable
// from the wrong role (or an existing one drift out of the gate).
export const SHOP_FAMILY_OPCODES = new Set<number>([
  16, 20, 38, 66, 72, 82,
  269, 270, 271, 273, 274, 275, 276, 277, 278, 279, 280, 281, 283, 284, 285, 286,
  288, 289, 290, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301, 302, 303, 304,
  305, 306, 307, 308, 309, 310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320,
  321, 322, 323, 324, 325, 326, 327, 328, 329, 330, 337, 338,
]);

export class PacketRouter {
  // This counts dispatch attempts, including unhandled packets and failures.
  public totalPacketsHandled = 0;
  public unhandledOpcodes = new Map<number, number>();
  public failedOpcodes = new Map<number, number>();

  private markUnhandled(opcode: number): void {
    this.unhandledOpcodes.set(opcode, (this.unhandledOpcodes.get(opcode) ?? 0) + 1);
  }

  public dispatch(session: PlayerSession, opcode: number, reader: PacketReader, world: WorldState): void {
    if (session.disconnectRequested) return;
    this.totalPacketsHandled++;
    try {
      // The auth family is role-agnostic at the router: auth-handler itself
      // gates the sensitive opcodes (2/4/11/33 login-connection only, 6
      // channel-only — see cross-role tests) and owns heartbeats (14/18).
      if (handleAuthPacket(session, opcode, reader, world)) return;

      // Role-scoped dispatch (defence in depth): after auth declines, the
      // login connection may only reach chat (20/21 — authenticated
      // pre-lobby clients still get replies such as disabled-GM notices);
      // everything else (room creation, game state, market, …) is refused
      // before any stage handler can run. The shop connection may only
      // reach the shop/market family. Channel sockets are unrestricted.
      if (session.role === "login" && opcode !== 20 && opcode !== 21) {
        this.markUnhandled(opcode);
        return;
      }
      if (session.role === "shop" && !SHOP_FAMILY_OPCODES.has(opcode)) {
        this.markUnhandled(opcode);
        return;
      }

      if (handleLobbyPacket(session, opcode, reader, world)) return;
      if (handleRoomPacket(session, opcode, reader, world)) return;
      if (handleGamePacket(session, opcode, reader, world)) return;
      if (handleShopAndSocialPacket(session, opcode, reader, world)) return;

      this.markUnhandled(opcode);
    } catch (err) {
      this.failedOpcodes.set(opcode, (this.failedOpcodes.get(opcode) ?? 0) + 1);
      const entry = getCatalogOpcode("C2S", opcode);
      const label = entry ? `${entry.key} ${entry.name}` : "unknown";
      console.error(
        `[PacketRouter] Error handling C->S ${opcode} (${label}) for session#${session.sessionId} (${session.remoteIp}):`,
        err,
      );
    }
  }
}
