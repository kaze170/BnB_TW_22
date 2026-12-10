import { expect, test } from "bun:test";
import { KEY_STR_SEEDS } from "../src/crypto/cipher.ts";
import { newC2SPacket, SimulatedBnbClient } from "../src/net/client-simulator.ts";
import { BnbTwV22Server } from "../src/server.ts";
import { StageId } from "../src/models/types.ts";

function fixture() {
  return new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false, strictChannelHandoff: false,
  });
}

async function barrier(client: SimulatedBnbClient, tag: number): Promise<void> {
  client.send(newC2SPacket(14).writeU32(tag).writeU32(0));
  expect((await client.waitForOpcode(18)).readU32()).toBe(tag);
}

// C->S 115/116 is a client-reported monster hit with a simplified reading
// (monster id + attacker seat). The slot must be an active seat owned by the
// sender, with a living, untrapped runtime at the same or an adjacent 40px
// tile; the spatial gate does not prove that the client-reported hit occurred.
test("C->S 115 monster hits require an active living seat and adjacent position", async () => {
  const server = fixture();
  const gw = new SimulatedBnbClient();
  const ch = new SimulatedBnbClient();
  try {
    const acct = server.db.registerNewAccount("monhit-a", "pw").account!;
    await server.start();

    // Gateway login then channel handoff (the proven lobby-entry sequence).
    await gw.connect("127.0.0.1", server.config.gatewayTcpPort);
    const login = newC2SPacket(2);
    login.writeU8(1).writeKeyStr(acct.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
    gw.send(login);
    expect((await gw.waitForOpcode(4)).readU8()).toBe(0);
    // Initial handoff now requires the S->C 4 session token.
    const handoffKey = server.world.authTokensByLoginId.get(acct.loginId)!.token;
    gw.close();

    await ch.connect("127.0.0.1", server.config.channelTcpPort);
    ch.send(
      newC2SPacket(6).writeU8(1).writeStr(acct.nickname).writeU32(acct.uid).writeU32(handoffKey)
        .writeU8(0).writeU32(0).writeU32(0),
    );
    await ch.waitForOpcode(13);
    const session = server.world.sessionsByUid.get(acct.uid)!;
    expect(session.accounts.map((x) => x.uid)).toEqual([acct.uid]);

    // Create a room, switch to the PvE stage map, solo-start the match
    // (mirrors the server-e2e PvE sequence: 87 -> 109, 93 -> 113, 108 -> 135).
    ch.send(newC2SPacket(75).writeStr("怪物命中測試房").writeStr("").writeU8(0).writeU8(8)
      .writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0));
    const r79 = await ch.waitForOpcode(79);
    expect(r79.readU8()).toBe(0);
    const dispIdx = r79.readU16();

    const bula00 = server.assets.getMapByStem("Bula00")!;
    expect(bula00).toBeDefined();
    const setMap = newC2SPacket(87);
    setMap.writeU16(bula00.mapId);
    setMap.writeU32(0);
    ch.send(setMap);
    await ch.waitForOpcode(109);

    ch.send(newC2SPacket(93));
    await ch.waitForOpcode(113);
    ch.send(newC2SPacket(108));
    await ch.waitForOpcode(135);

    const room = server.world.roomsByChannel.get(1)!.get(dispIdx + 1)!;
    const match = room.match!;
    expect(match.monsters.size).toBeGreaterThan(0);
    expect(session.stageId).toBe(StageId.Game);

    const mySlot = room.slots.find((s) => s.sessionId === session.sessionId)!.slotIdx;
    const rt = match.players.get(mySlot)!;
    const mon = [...match.monsters.values()][0]!;
    mon.hp = 5;
    const send115 = (slot: number) => {
      ch.send(newC2SPacket(115).writeU16(mon.monsterUid).writeU16(slot));
    };

    // 1) Far across the map (tile 1,1 vs monster at tileX >= 4): rejected.
    rt.pixelX = 1 * 40 + 20;
    rt.pixelY = 1 * 40 + 20;
    send115(mySlot);
    await barrier(ch, 0x1151);
    expect(mon.hp).toBe(5);

    // 2) Adjacent position but claiming someone else's seat: rejected.
    rt.pixelX = (mon.tileX - 1) * 40 + 20;
    rt.pixelY = mon.tileY * 40 + 20;
    send115((mySlot + 1) & 0xffff);
    await barrier(ch, 0x1152);
    expect(mon.hp).toBe(5);

    // 3) Own seat from the adjacent tile: the hit lands.
    send115(mySlot);
    await barrier(ch, 0x1153);
    expect(mon.hp).toBe(4);

    // A dead or trapped slot cannot keep dealing damage from its last position.
    rt.alive = false;
    send115(mySlot);
    await barrier(ch, 0x1154);
    expect(mon.hp).toBe(4);
    rt.alive = true;
    rt.trapped = true;
    send115(mySlot);
    await barrier(ch, 0x1155);
    expect(mon.hp).toBe(4);
    rt.trapped = false;

    // C->S 153 full payload is a parse-only stage-clear ACK: it must not
    // settle the running match or emit the S->C 148 result.
    ch.send(newC2SPacket(153).writeU8(mySlot).writeU8(2).writeU8(1));
    await barrier(ch, 0x1530);
    expect(match.finished).toBe(false);
    expect(ch.hasOpcode(148)).toBe(false);

    expect(server.router.failedOpcodes.size).toBe(0);
  } finally {
    gw.close();
    ch.close();
    server.stop();
  }
});

test("C->S 111 load handshake sends S->C 135 once per session", async () => {
  const server = fixture();
  const gw = new SimulatedBnbClient();
  const ch = new SimulatedBnbClient();
  try {
    const acct = server.db.registerNewAccount("load-hs", "pw").account!;
    await server.start();

    await gw.connect("127.0.0.1", server.config.gatewayTcpPort);
    const login = newC2SPacket(2);
    login.writeU8(1).writeKeyStr(acct.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
    gw.send(login);
    expect((await gw.waitForOpcode(4)).readU8()).toBe(0);
    const handoffKey = server.world.authTokensByLoginId.get(acct.loginId)!.token;
    gw.close();

    await ch.connect("127.0.0.1", server.config.channelTcpPort);
    ch.send(
      newC2SPacket(6).writeU8(1).writeStr(acct.nickname).writeU32(acct.uid).writeU32(handoffKey)
        .writeU8(0).writeU32(0).writeU32(0),
    );
    await ch.waitForOpcode(13);

    ch.send(newC2SPacket(75).writeStr("載入握手測試房").writeStr("").writeU8(0).writeU8(8)
      .writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0).writeU8(0));
    const r79 = await ch.waitForOpcode(79);
    expect(r79.readU8()).toBe(0);
    const dispIdx = r79.readU16();

    const bula00 = server.assets.getMapByStem("Bula00")!;
    const setMap = newC2SPacket(87);
    setMap.writeU16(bula00.mapId);
    setMap.writeU32(0);
    ch.send(setMap);
    await ch.waitForOpcode(109);
    ch.send(newC2SPacket(93));
    await ch.waitForOpcode(113);

    // The reviewed CA decomp identifies empty C->S 111 as the load-handshake
    // candidate. This simulator checks server behavior, not the live client's sequence.
    ch.clearOpcode(135);
    ch.clearOpcode(136);
    ch.send(newC2SPacket(111));
    await ch.waitForOpcode(135);
    expect((await ch.waitForOpcode(136)).readU8()).toBe(0);

    // A repeated handshake is only a heartbeat in this server model: no
    // second 135/136, but the S->C 125 alive broadcast still flows.
    ch.clearOpcode(135);
    ch.clearOpcode(136);
    ch.clearOpcode(125);
    ch.send(newC2SPacket(111));
    await ch.waitForOpcode(125); // emitted after the repeated-handshake handler completes
    expect(ch.hasOpcode(135)).toBe(false);
    expect(ch.hasOpcode(136)).toBe(false);

    const room = server.world.roomsByChannel.get(1)!.get(dispIdx + 1)!;
    expect(room.match!.initSentSessions!.size).toBe(1);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { ch.close(); gw.close(); server.stop(); }
});
