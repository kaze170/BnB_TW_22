import { expect, test } from "bun:test";
import { PacketReader, PacketWriter } from "../src/crypto/packet-io.ts";
import { KEY_STR_SEEDS } from "../src/crypto/cipher.ts";
import { handleAuthPacket } from "../src/handlers/auth-handler.ts";
import {
  HANDOFF_FAILURE_LIMIT,
  HANDOFF_FAILURE_WINDOW_MS,
  HANDOFF_LOCKOUT_MS,
  PlayerSession,
} from "../src/models/world-state.ts";
import { newC2SPacket, SimulatedBnbClient } from "../src/net/client-simulator.ts";
import { BnbTwV22Server } from "../src/server.ts";

function testServer() {
  return new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false,
  });
}

/** Full-form 0x005D893D handoff: [str nick, u32 uid, u32 key] + 9-byte PE tail. */
function fullHandoff(nick: string, uid: number, key: number): PacketReader {
  const packet = new PacketWriter(undefined, 0);
  packet.writeU8(1).writeStr(nick).writeU32(uid).writeU32(key).writeU8(0).writeU32(0).writeU32(0);
  return new PacketReader(packet.toPayloadBytes(), 0);
}

function bareSession(remoteIp: string, onDisconnect: () => void): PlayerSession {
  return new PlayerSession(9000, "channel", remoteIp, 0, () => {}, onDisconnect);
}

test("handoff failure state machine counts per address, locks, and clears", () => {
  const server = testServer();
  const world = server.world;
  try {
    const ip = "203.0.113.7";
    expect(world.isHandoffLocked(ip)).toBe(false);
    for (let i = 0; i < HANDOFF_FAILURE_LIMIT - 1; i++) world.recordHandoffAuthFailure(ip);
    expect(world.isHandoffLocked(ip)).toBe(false);
    world.recordHandoffAuthFailure(ip); // reaches the limit
    expect(world.isHandoffLocked(ip)).toBe(true);
    expect(world.isHandoffLocked("203.0.113.8")).toBe(false); // other addresses unaffected

    // Successful admission clears the entry for that address only.
    world.clearHandoffAuthFailures(ip);
    expect(world.handoffFailuresByIp.has(ip)).toBe(false);
    expect(world.isHandoffLocked(ip)).toBe(false);

    // Lock expiry restarts from a clean window on the next failure.
    for (let i = 0; i < HANDOFF_FAILURE_LIMIT; i++) world.recordHandoffAuthFailure(ip);
    expect(world.isHandoffLocked(ip)).toBe(true);
    const entry = world.handoffFailuresByIp.get(ip)!;
    entry.lockedUntilMs = Date.now() - 1;
    expect(world.isHandoffLocked(ip)).toBe(false);
    world.recordHandoffAuthFailure(ip);
    expect(world.handoffFailuresByIp.get(ip)!.count).toBe(1);
    expect(world.isHandoffLocked(ip)).toBe(false);

    // An old window resets the count instead of accumulating forever.
    const open = world.handoffFailuresByIp.get(ip)!;
    open.windowStartMs = Date.now() - HANDOFF_FAILURE_WINDOW_MS - 1;
    world.recordHandoffAuthFailure(ip);
    expect(world.handoffFailuresByIp.get(ip)!.count).toBe(1);

    // Lockout duration is the configured constant.
    for (let i = 0; i < HANDOFF_FAILURE_LIMIT; i++) world.recordHandoffAuthFailure(ip);
    const locked = world.handoffFailuresByIp.get(ip)!;
    expect(locked.lockedUntilMs - Date.now()).toBeGreaterThan(HANDOFF_LOCKOUT_MS - 1000);
    expect(locked.lockedUntilMs - Date.now()).toBeLessThanOrEqual(HANDOFF_LOCKOUT_MS);

    // IPv4-mapped IPv6 notation shares the plain-IPv4 entry (dual-stack binds).
    world.clearHandoffAuthFailures(ip);
    for (let i = 0; i < HANDOFF_FAILURE_LIMIT; i++) world.recordHandoffAuthFailure("192.0.2.55");
    expect(world.isHandoffLocked("192.0.2.55")).toBe(true);
    expect(world.isHandoffLocked("::ffff:192.0.2.55")).toBe(true);
    world.clearHandoffAuthFailures("::ffff:192.0.2.55");
    expect(world.isHandoffLocked("192.0.2.55")).toBe(false);

    // Address-cardinality cap: a saturated table fails open (clears) rather
    // than growing without limit.
    for (let i = 0; i < 1024; i++) world.recordHandoffAuthFailure(`scan-${i}`);
    expect(world.handoffFailuresByIp.size).toBe(1024);
    world.recordHandoffAuthFailure("scan-new");
    expect(world.handoffFailuresByIp.has("scan-0")).toBe(false);
    expect(world.handoffFailuresByIp.size).toBeLessThanOrEqual(1);
  } finally {
    server.stop();
  }
});

test("ten failed initial handoffs lock the address; a valid key is then refused", async () => {
  const server = testServer();
  try {
    const account = server.db.registerNewAccount("rl-account", "pw").account!;
    const goodKey = server.world.issueSessionToken(account);
    await server.start();

    for (let i = 0; i < HANDOFF_FAILURE_LIMIT; i++) {
      const client = new SimulatedBnbClient();
      await client.connect("127.0.0.1", server.config.channelTcpPort);
      client.send(
        newC2SPacket(6).writeU8(1).writeStr(account.nickname).writeU32(account.uid)
          .writeU32((goodKey ^ 1) >>> 0).writeU8(0).writeU32(0).writeU32(0),
      );
      await expect(client.waitForOpcode(13, 300)).rejects.toThrow("Timed out");
      client.close();
    }
    const entry = server.world.handoffFailuresByIp.get("127.0.0.1")!;
    expect(entry.count).toBe(HANDOFF_FAILURE_LIMIT);
    expect(server.world.isHandoffLocked("127.0.0.1")).toBe(true);

    // Even the correct key is refused while the lockout is active.
    const probe = new SimulatedBnbClient();
    await probe.connect("127.0.0.1", server.config.channelTcpPort);
    probe.send(
      newC2SPacket(6).writeU8(1).writeStr(account.nickname).writeU32(account.uid)
        .writeU32(goodKey).writeU8(0).writeU32(0).writeU32(0),
    );
    await expect(probe.waitForOpcode(13, 300)).rejects.toThrow("Timed out");
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);
    probe.close();
  } finally { server.stop(); }
});

test("a successful admission clears the failure entry before the lockout threshold", async () => {
  const server = testServer();
  try {
    const account = server.db.registerNewAccount("rl-clear", "pw").account!;
    const goodKey = server.world.issueSessionToken(account);
    await server.start();

    for (let i = 0; i < HANDOFF_FAILURE_LIMIT - 1; i++) {
      const client = new SimulatedBnbClient();
      await client.connect("127.0.0.1", server.config.channelTcpPort);
      client.send(
        newC2SPacket(6).writeU8(1).writeStr(account.nickname).writeU32(account.uid)
          .writeU32((goodKey ^ 1) >>> 0).writeU8(0).writeU32(0).writeU32(0),
      );
      await expect(client.waitForOpcode(13, 300)).rejects.toThrow("Timed out");
      client.close();
    }
    expect(server.world.handoffFailuresByIp.get("127.0.0.1")!.count).toBe(HANDOFF_FAILURE_LIMIT - 1);
    expect(server.world.isHandoffLocked("127.0.0.1")).toBe(false);

    const ok = new SimulatedBnbClient();
    await ok.connect("127.0.0.1", server.config.channelTcpPort);
    ok.send(
      newC2SPacket(6).writeU8(1).writeStr(account.nickname).writeU32(account.uid)
        .writeU32(goodKey).writeU8(0).writeU32(0).writeU32(0),
    );
    await ok.waitForOpcode(13);
    expect(server.world.sessionsByUid.get(account.uid)).toBeDefined();
    expect(server.world.handoffFailuresByIp.has("127.0.0.1")).toBe(false);
    expect(server.router.failedOpcodes.size).toBe(0);
    ok.close();
  } finally { server.stop(); }
});

test("direct dispatch failures count toward the per-session remote address", () => {
  const server = testServer();
  try {
    const account = server.db.registerNewAccount("rl-direct", "pw").account!;
    const goodKey = server.world.issueSessionToken(account);
    const ip = "198.51.100.9";
    for (let i = 0; i < HANDOFF_FAILURE_LIMIT; i++) {
      let disconnected = false;
      const session = bareSession(ip, () => { disconnected = true; });
      expect(
        handleAuthPacket(session, 6, fullHandoff(account.nickname, account.uid, (goodKey ^ 1) >>> 0), server.world),
      ).toBe(true);
      expect(disconnected).toBe(true);
      expect(session.accounts).toHaveLength(0);
    }
    expect(server.world.isHandoffLocked(ip)).toBe(true);

    // Locked + correct key: still denied before any verification work.
    let probeDisconnected = false;
    const probe = bareSession(ip, () => { probeDisconnected = true; });
    expect(handleAuthPacket(probe, 6, fullHandoff(account.nickname, account.uid, goodKey), server.world)).toBe(true);
    expect(probeDisconnected).toBe(true);
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);

    // A different address is unaffected by the lock.
    let otherDisconnected = false;
    const other = bareSession("198.51.100.10", () => { otherDisconnected = true; });
    expect(handleAuthPacket(other, 6, fullHandoff(account.nickname, account.uid, goodKey), server.world)).toBe(true);
    expect(otherDisconnected).toBe(false);
    expect(other.accounts.map((acct) => acct.uid)).toEqual([account.uid]);
  } finally { server.stop(); }
});

test("strict-mode consume failures count toward the same per-IP lockout", () => {
  const server = new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false, strictChannelHandoff: true,
  });
  try {
    const a = server.db.registerNewAccount("rl-strict", "pw", "鎖甲").account!;
    server.world.issueSessionTokenBatch([a], 7);
    const goodKey = server.world.authTokensByLoginId.get(a.loginId)!.token;

    for (let i = 0; i < HANDOFF_FAILURE_LIMIT; i++) {
      let disconnected = false;
      const session = bareSession("127.0.0.1", () => { disconnected = true; });
      expect(
        handleAuthPacket(session, 6, fullHandoff(a.nickname, a.uid, (goodKey ^ 1) >>> 0), server.world),
      ).toBe(true);
      expect(disconnected).toBe(true);
      expect(session.accounts).toHaveLength(0);
    }
    expect(server.world.isHandoffLocked("127.0.0.1")).toBe(true);

    // Even the correct batch key is refused at the gate while locked.
    let probeDisconnected = false;
    const probe = bareSession("127.0.0.1", () => { probeDisconnected = true; });
    expect(handleAuthPacket(probe, 6, fullHandoff(a.nickname, a.uid, goodKey), server.world)).toBe(true);
    expect(probeDisconnected).toBe(true);
    expect(server.world.sessionsByUid.has(a.uid)).toBe(false);

    // Wrong-key failures never consume the batch: after the lockout clears,
    // the same key still admits.
    server.world.clearHandoffAuthFailures("127.0.0.1");
    let okDisconnected = false;
    const ok = bareSession("127.0.0.1", () => { okDisconnected = true; });
    expect(handleAuthPacket(ok, 6, fullHandoff(a.nickname, a.uid, goodKey), server.world)).toBe(true);
    expect(okDisconnected).toBe(false);
    expect(ok.accounts.map((acct) => acct.uid)).toEqual([a.uid]);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { server.stop(); }
});

test("key strings from the login seeds stay wired for handoff builders", () => {
  // Guard the seed constants the tests above rely on: a seed change would
  // silently invalidate the keyStr layout used across the suite.
  expect(KEY_STR_SEEDS.LOGIN_ID).toBe(0x11223344);
  expect(KEY_STR_SEEDS.LOGIN_PW).toBe(0x44332211);
});
