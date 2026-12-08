import { describe, expect, mock, test } from "bun:test";
import { PacketReader, PacketWriter } from "../src/crypto/packet-io.ts";
import { PacketRouter } from "../src/handlers/packet-router.ts";
import { handleGamePacket } from "../src/handlers/game-handler.ts";
import { buildGameComponentScriptPacketS2C149, buildRabbitNpcScriptPacketS2C149, buildRoomSlotOpenTogglePacketS2C107, type RoomModel, type RoomSlotState } from "../src/models/types.ts";
import { handleRoomPacket } from "../src/handlers/room-handler.ts";
import { handleShopAndSocialPacket } from "../src/handlers/shop-social-handler.ts";
import type { PlayerSession, WorldState } from "../src/models/world-state.ts";

function payload(write: (p: PacketWriter) => void): PacketReader {
  const p = new PacketWriter(undefined, 0);
  write(p);
  return new PacketReader(p.toPayloadBytes(), 0);
}

describe("observed subopcode behavior (not a client compatibility guarantee)", () => {
  test("C2S 100 action 5 is FINAL_CONFIRM: without a partner it answers ExResetOnError(13) and never executes a trade", () => {
    const sendPacket = mock((_packet: PacketWriter) => {});
    const exchangeState = { offers: new Map(), confirmedSlots: new Set(), submittedSlots: new Set(), unlockedSlots: new Set() };
    const room = {
      isExchange: true,
      exchangeState,
      slots: [{ sessionId: 1, slotIdx: 0 }],
    };
    const world = { roomsByChannel: new Map([[1, new Map([[1, room]])]]) } as unknown as WorldState;
    const session = { sessionId: 1, channelId: 1, roomNo: 1, primaryAccount: { uid: 10 }, sendPacket } as unknown as PlayerSession;
    expect(handleRoomPacket(session, 100, payload(p => p.writeU8(5)), world)).toBe(true);
    expect(exchangeState.offers.size).toBe(0);
    expect(exchangeState.confirmedSlots.size).toBe(0);
    // Partner-existence guard fires before any confirm is recorded.
    expect(sendPacket).toHaveBeenCalledTimes(1);
    const err = new PacketReader((sendPacket.mock.calls[0]![0] as PacketWriter).toPayloadBytes(), 3);
    expect(err.readU16()).toBe(127);
    expect(err.readU8()).toBe(13); // "ExResetOnError"
  });

  test("S2C 107 builder uses a stage-dependent suffix, but C2S 90 emits only one byte", () => {
    const slot = { slotIdx: 2, sessionId: 1, localPlayerIdx: 0, open: true, ready: true,
      isHost: false, bomberId: 0, team: 1, isAiBot: false, handicap: 7 };
    const room = { gameMode: 15, isChatRoom: false, slots: [slot] };
    const builderPacket = buildRoomSlotOpenTogglePacketS2C107(room as RoomModel, slot as RoomSlotState);
    const built = new PacketReader(builderPacket.toPayloadBytes(), 3);
    expect(built.readU16()).toBe(107);
    expect(built.readU8()).toBe(0x20);
    expect(built.readU16()).toBe(7);
    expect(built.remaining).toBe(0);
    const closed = buildRoomSlotOpenTogglePacketS2C107(room as RoomModel, { ...slot, open: false } as RoomSlotState);
    const closedReader = new PacketReader(closed.toPayloadBytes(), 3);
    expect(closedReader.readU16()).toBe(107);
    expect(closedReader.readU8()).toBe(0x21);
    expect(closedReader.remaining).toBe(0);
    const ordinary = buildRoomSlotOpenTogglePacketS2C107({ ...room, gameMode: 0 } as RoomModel, slot as RoomSlotState);
    const ordinaryReader = new PacketReader(ordinary.toPayloadBytes(), 3);
    expect(ordinaryReader.readU16()).toBe(107);
    expect(ordinaryReader.readU8()).toBe(0x20);
    expect(ordinaryReader.remaining).toBe(0);

    const broadcastRoom = mock((_room: unknown, _packet: PacketWriter) => {});
    const world = { roomsByChannel: new Map([[1, new Map([[1, room]])]]), broadcastRoom } as unknown as WorldState;
    const session = { sessionId: 1, channelId: 1, roomNo: 1 } as PlayerSession;
    expect(handleRoomPacket(session, 90, payload(p => p.writeU8(0x20)), world)).toBe(true);
    const ready = new PacketReader(broadcastRoom.mock.calls[0]![1].toPayloadBytes(), 3);
    expect(ready.readU16()).toBe(107);
    expect(ready.readU8()).toBe(0x20);
    expect(ready.remaining).toBe(0); // practice client would attempt to read u16
    expect(slot.ready).toBe(false);
  });

  test("S2C 149 type 4 generic and rabbit state 4 builders share a prefix but differ in payload", () => {
    const generic = new PacketReader(buildGameComponentScriptPacketS2C149(4, 7, 4).toPayloadBytes(), 3);
    const rabbit = new PacketReader(buildRabbitNpcScriptPacketS2C149(7, 4, 12, 13, 0x12345678).toPayloadBytes(), 3);
    for (const r of [generic, rabbit]) {
      expect(r.readU16()).toBe(149);
      expect(r.readU16()).toBe(4);
      expect(r.readU16()).toBe(7);
      expect(r.readU16()).toBe(4);
    }
    expect(generic.remaining).toBe(0);
    expect(rabbit.remaining).toBe(8);
    expect(rabbit.readU16()).toBe(12);
    expect(rabbit.readU16()).toBe(13);
    expect(rabbit.readU32()).toBe(0x12345678);
    expect(rabbit.remaining).toBe(0);
    const stage = new PacketReader(buildGameComponentScriptPacketS2C149(14, 7, 3).toPayloadBytes(), 3);
    expect(stage.readU16()).toBe(149);
    expect(stage.readU16()).toBe(14);
    expect(stage.readU8()).toBe(7);
    expect(stage.readU8()).toBe(3);
    expect(stage.remaining).toBe(0);
  });

  test("C2S 114 parses the client's [u8 colX, u8 rowY] pairs per sub_50EA21", () => {
    for (const count of [0, 1, 4]) {
      const match = { finished: false, monsters: new Map(), players: new Map() };
      const room = { slots: [{ sessionId: 1, slotIdx: 2 }], match };
      const broadcastRoom = mock((_room: unknown, _packet: PacketWriter) => {});
      const settleMatch = mock((_room: unknown, _key: number) => {});
      const world = { roomsByChannel: new Map([[1, new Map([[1, room]])]]), broadcastRoom, settleMatch } as unknown as WorldState;
      const session = { sessionId: 1, channelId: 1, roomNo: 1 } as PlayerSession;
      const writer = new PacketWriter(undefined, 3);
      writer.writeU16(10).writeU16(20).writeU16(count);
      for (let n = 0; n < count * 2; n++) writer.writeU8(n + 1);
      const reader = new PacketReader(writer.toPayloadBytes(), 3);
      expect(handleGamePacket(session, 114, reader, world)).toBe(true);
      const snapshot = (match as typeof match & { lastStageSyncSnapshot: { p1: number; p2: number; objects: Array<{colX: number; rowY: number}> } }).lastStageSyncSnapshot;
      expect([snapshot.p1, snapshot.p2]).toEqual([10, 20]);
      // Each client pair `[u8 colX, u8 rowY]` (bytes n+1, n+2) parses 1:1 —
      // the previous u32-pair parser left short payloads unread and glued four
      // pairs into one garbage object (u32 decrypt over u8-encrypted bytes).
      const expected = Array.from({ length: count }, (_, i) => ({ colX: 2 * i + 1, rowY: 2 * i + 2 }));
      expect(snapshot.objects).toEqual(expected);
      expect(reader.remaining).toBe(0);
      expect(broadcastRoom).toHaveBeenCalled();
      expect(settleMatch).not.toHaveBeenCalled();
      expect(broadcastRoom).toHaveBeenCalledTimes(1);
    }
  });

  test("C2S 114 rejects every short payload without settling or broadcasting", () => {
    for (const size of [0, 1, 2, 3, 4, 5]) {
      for (const stageId of [11, 15]) {
        const match = { finished: false, monsters: new Map(), players: new Map([[2, { team: 3, slotIdx: 2 }]]) };
        const room = { gameMode: 0, inGame: true, slots: [{ sessionId: 1, slotIdx: 2, isHost: false }], match };
        const broadcastRoom = mock((_room: unknown, _packet: PacketWriter) => {});
        const settleMatch = mock((_room: unknown, _key: number) => { match.finished = true; });
        const world = { roomsByChannel: new Map([[1, new Map([[1, room]])]]), broadcastRoom, settleMatch } as unknown as WorldState;
        const session = { sessionId: 1, channelId: 1, roomNo: 1, stageId } as PlayerSession;
        const reader = new PacketReader(new Uint8Array(size), 0);
        const router = new PacketRouter();
        router.dispatch(session, 114, reader, world);
        expect(router.failedOpcodes.size).toBe(0);
        expect(router.unhandledOpcodes.size).toBe(0);
        expect(settleMatch).not.toHaveBeenCalled();
        expect(broadcastRoom).not.toHaveBeenCalled();
        expect(match.finished).toBe(false);
        expect(reader.remaining).toBe(size);
      }
    }
  });

  test("C2S 153 rejects truncated payloads and a complete payload is a parse-only ACK that never settles", () => {
    for (const size of [0, 1, 2, 3]) {
      const match = { finished: false, players: new Map([[2, { team: 3, slotIdx: 2 }]]) };
      const room = { gameMode: 0, inGame: true, slots: [{ sessionId: 1, slotIdx: 1, isHost: false }], match };
      const settleMatch = mock((_room: unknown, _key: number) => { match.finished = true; });
      const world = { roomsByChannel: new Map([[1, new Map([[1, room]])]]), settleMatch } as unknown as WorldState;
      const session = { sessionId: 1, channelId: 1, roomNo: 1, stageId: 11 } as PlayerSession;
      const reader = payload(p => { for (let i = 0; i < size; i++) p.writeU8(i === 0 ? 2 : 0); });
      const router = new PacketRouter();
      router.dispatch(session, 153, reader, world);
      expect(router.failedOpcodes.size).toBe(0);
      expect(router.unhandledOpcodes.size).toBe(0);
      // Settlement is server-authoritative: even the full three-byte form
      // only parses — a seated player can never force-end a running match.
      expect(settleMatch).not.toHaveBeenCalled();
      expect(match.finished).toBe(false);
      expect(reader.remaining).toBe(size < 3 ? size : 0);
    }
  });

  test("C2S 109 branches on a zero or nonzero tail and emits the observed 137/139 payloads", () => {
    for (const tail of [0, 300, undefined, "partial"] as const) {
      const bomb = { bombUid: 42, ownerSlot: 3, tileX: 1, tileY: 2 };
      const room = { slots: [], match: { finished: false, bombs: new Map([[42, bomb]]) } };
      const broadcastRoom = mock((_room: unknown, _packet: PacketWriter) => {});
      const detonateBombsImmediate = mock((_room: unknown, _bombs: unknown[], _now: number) => {});
      const world = { roomsByChannel: new Map([[1, new Map([[1, room]])]]), broadcastRoom, detonateBombsImmediate } as unknown as WorldState;
      const session = { channelId: 1, roomNo: 1, sessionId: 1 } as PlayerSession;
      const reader = payload(p => {
        p.writeU16(42).writeU8(6).writeU8(7);
        if (typeof tail === "number") p.writeU16(tail);
        if (tail === "partial") p.writeU8(0x12);
      });
      expect(handleGamePacket(session, 109, reader, world)).toBe(true);
      expect(reader.remaining).toBe(tail === "partial" ? 1 : 0);
      expect(broadcastRoom).toHaveBeenCalledTimes(2);
      const status = new PacketReader(broadcastRoom.mock.calls[0]![1].toPayloadBytes(), 3);
      expect(status.readU16()).toBe(137);
      expect(status.readU8()).toBe(1);
      expect(status.readU16()).toBe(42);
      expect(status.readU8()).toBe(tail === 300 ? 1 : 0);
      if (tail !== 300) expect(status.readU32()).toBe(0x0f0f0f0f);
      expect(status.remaining).toBe(0);
      const movement = new PacketReader(broadcastRoom.mock.calls[1]![1].toPayloadBytes(), 3);
      expect(movement.readU16()).toBe(139);
      // mode 0 (plain land) for every tail: the tail is a timing value, not a
      // style (`sub_4EC6AE` reads the high nibble as the land/slide mode).
      expect(movement.readU8()).toBe(0x03);
      expect(movement.readU16()).toBe(42);
      expect(movement.readU8()).toBe(6);
      expect(movement.readU8()).toBe(7);
      expect(movement.remaining).toBe(0);
      expect(detonateBombsImmediate.mock.calls.length).toBe(tail === 300 ? 0 : 1);
      expect([bomb.tileX, bomb.tileY]).toEqual(tail === 300 ? [6, 7] : [1, 2]);
    }
  });

  test("C2S 298 flags 0 and 1 both read the current account's mailbox in this server", () => {
    const getMails = mock((_uid: number) => []);
    const markMailsRead = mock((_uid: number) => {});
    const world = { db: { getMails, markMailsRead } } as unknown as WorldState;
    const sendPacket = mock((_packet: PacketWriter) => {});
    const session = { primaryAccount: { uid: 10, guildId: 0 }, sendPacket } as unknown as PlayerSession;
    for (const flag of [0, 1]) {
      expect(handleShopAndSocialPacket(session, 298, payload(p => p.writeStr("other name").writeU8(flag)), world)).toBe(true);
    }
    expect(getMails.mock.calls).toEqual([[10], [10]]);
    expect(markMailsRead.mock.calls).toEqual([[10], [10]]);
    expect(sendPacket).toHaveBeenCalledTimes(2);
    for (const [packet] of sendPacket.mock.calls) {
      const r = new PacketReader(packet.toPayloadBytes(), 3);
      expect(r.readU16()).toBe(243);
      expect(r.readU8()).toBe(15);
      expect(r.readU8()).toBe(0);
      expect(r.remaining).toBe(0);
    }
  });
});
