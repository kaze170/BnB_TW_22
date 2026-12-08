import { expect, test } from "bun:test";
import { KEY_STR_SEEDS } from "../src/crypto/cipher.ts";
import { PacketReader, PacketWriter } from "../src/crypto/packet-io.ts";
import { handleAuthPacket } from "../src/handlers/auth-handler.ts";
import {
  LOGIN_FAILURE_LIMIT,
  LOGIN_FAILURE_WINDOW_MS,
  LOGIN_LOCKOUT_MS,
  PlayerSession,
} from "../src/models/world-state.ts";
import { BnbTwV22Server } from "../src/server.ts";

function testServer() {
  return new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false,
  });
}

let nextSessionId = 9400;
function loginSession(ip: string) {
  const sent: Uint8Array[] = [];
  const session = new PlayerSession(nextSessionId++, "login", ip, 0, (p) => sent.push(p), () => {});
  return { session, sent };
}

function opcode2(loginId: string, password: string): PacketReader {
  const w = new PacketWriter(undefined, 0);
  w.writeU8(1);
  w.writeKeyStr(loginId, KEY_STR_SEEDS.LOGIN_ID);
  w.writeKeyStr(password, KEY_STR_SEEDS.LOGIN_PW);
  return new PacketReader(w.toPayloadBytes(), 0);
}

function opcode11(loginId: string, otp: string): PacketReader {
  const w = new PacketWriter(undefined, 0);
  w.writeKeyStr(loginId, KEY_STR_SEEDS.LOGIN_ID);
  w.writeKeyStr(otp, KEY_STR_SEEDS.BEANFUN_EXT);
  return new PacketReader(w.toPayloadBytes(), 0);
}

function opcode33(loginId: string, password: string): PacketReader {
  const w = new PacketWriter(undefined, 0);
  w.writeU8(1).writeU8(0);
  w.writeKeyStr(loginId, KEY_STR_SEEDS.LOGIN_ID);
  w.writeKeyStr(password, KEY_STR_SEEDS.LOGIN_PW);
  return new PacketReader(w.toPayloadBytes(), 0);
}

function opcode4(loginId: string, password: string, nickname: string): PacketReader {
  const w = new PacketWriter(undefined, 0);
  w.writeStr(loginId).writeStr(password).writeStr(nickname).writeStr("").writeU8(0);
  return new PacketReader(w.toPayloadBytes(), 0);
}

test("login lockout follows the handoff spec but keeps a separate budget", () => {
  const server = testServer();
  try {
    const world = server.world;
    expect(LOGIN_FAILURE_LIMIT).toBe(10);
    expect(LOGIN_FAILURE_WINDOW_MS).toBe(60_000);
    expect(LOGIN_LOCKOUT_MS).toBe(60_000);

    const ip = "198.51.100.60";
    for (let i = 0; i < LOGIN_FAILURE_LIMIT; i++) world.recordLoginAuthFailure(ip);
    expect(world.isLoginLocked(ip)).toBe(true);
    // Separate budgets: handoff state is untouched by login failures.
    expect(world.isHandoffLocked(ip)).toBe(false);
    expect(world.handoffFailuresByIp.size).toBe(0);
    // IPv4-mapped IPv6 notation shares the plain-IPv4 entry.
    expect(world.isLoginLocked(`::ffff:${ip}`)).toBe(true);
    world.clearLoginAuthFailures(`::ffff:${ip}`);
    expect(world.isLoginLocked(ip)).toBe(false);

    // Address-cardinality cap fails open on the login side too.
    for (let i = 0; i < 1024; i++) world.recordLoginAuthFailure(`scan-${i}`);
    expect(world.loginFailuresByIp.size).toBe(1024);
    world.recordLoginAuthFailure("scan-new");
    expect(world.loginFailuresByIp.has("scan-0")).toBe(false);
    expect(world.loginFailuresByIp.size).toBeLessThanOrEqual(1);
  } finally {
    server.stop();
  }
});

test("opcode2 failures lock the source before scrypt; a correct login clears", () => {
  const server = testServer();
  try {
    const world = server.world;
    const account = server.db.registerNewAccount("lr-a", "correct-pw").account!;
    const { session, sent } = loginSession("198.51.100.61");

    // Ten wrong-password attempts each get a single failure response and
    // keep the connection open.
    for (let i = 0; i < LOGIN_FAILURE_LIMIT; i++) {
      sent.length = 0;
      expect(handleAuthPacket(session, 2, opcode2(account.loginId, `wrong-${i}`), world)).toBe(true);
      expect(sent).toHaveLength(1);
    }
    expect(world.isLoginLocked("198.51.100.61")).toBe(true);

    // While locked, even the CORRECT password is refused before verify:
    // nothing binds, and the refusal must not clear the lockout.
    sent.length = 0;
    expect(handleAuthPacket(session, 2, opcode2(account.loginId, "correct-pw"), world)).toBe(true);
    expect(sent).toHaveLength(1);
    expect(world.sessionsByUid.has(account.uid)).toBe(false);
    expect(world.isLoginLocked("198.51.100.61")).toBe(true);

    // After the lock clears, the correct password binds and resets the budget.
    world.clearLoginAuthFailures("198.51.100.61");
    expect(handleAuthPacket(session, 2, opcode2(account.loginId, "correct-pw"), world)).toBe(true);
    expect(world.sessionsByUid.get(account.uid)).toBe(session);
    expect(world.loginFailuresByIp.size).toBe(0);
    expect(world.isLoginLocked("198.51.100.61")).toBe(false);
  } finally {
    server.stop();
  }
});

test("the lockout gates C->S 11 and 33 and counts their failures", () => {
  const server = testServer();
  try {
    const world = server.world;
    const account = server.db.registerNewAccount("lr-b", "bean-pw").account!;

    // A wrong OTP on C->S 11 counts toward the source budget.
    const s11fail = loginSession("198.51.100.62");
    expect(handleAuthPacket(s11fail.session, 11, opcode11(account.loginId, "nope"), world)).toBe(true);
    expect(world.loginFailuresByIp.get("198.51.100.62")?.count).toBe(1);
    for (let i = 1; i < LOGIN_FAILURE_LIMIT; i++) world.recordLoginAuthFailure("198.51.100.62");
    expect(world.isLoginLocked("198.51.100.62")).toBe(true);

    // Correct credentials on 11 and 33 are still refused while locked.
    const s11 = loginSession("198.51.100.62");
    expect(handleAuthPacket(s11.session, 11, opcode11(account.loginId, "bean-pw"), world)).toBe(true);
    expect(s11.sent).toHaveLength(1);
    expect(world.sessionsByUid.has(account.uid)).toBe(false);
    const s33 = loginSession("198.51.100.62");
    expect(handleAuthPacket(s33.session, 33, opcode33(account.loginId, "bean-pw"), world)).toBe(true);
    expect(s33.sent).toHaveLength(1);
    expect(world.sessionsByUid.has(account.uid)).toBe(false);

    // C->S 33's all-failed branch counts too (separate source, own budget).
    const s33fail = loginSession("198.51.100.63");
    expect(handleAuthPacket(s33fail.session, 33, opcode33(account.loginId, "nope"), world)).toBe(true);
    expect(world.loginFailuresByIp.get("198.51.100.63")?.count).toBe(1);

    // Unlocking the 11 source lets the correct OTP through and clears it.
    world.clearLoginAuthFailures("198.51.100.62");
    const s11ok = loginSession("198.51.100.62");
    expect(handleAuthPacket(s11ok.session, 11, opcode11(account.loginId, "bean-pw"), world)).toBe(true);
    expect(world.sessionsByUid.get(account.uid)).toBe(s11ok.session);
    expect(world.isLoginLocked("198.51.100.62")).toBe(false);
  } finally {
    server.stop();
  }
});

test("opcode4 registration locks on its own attempt budget before scrypt or db", () => {
  const server = testServer();
  try {
    const world = server.world;
    const ip = "198.51.100.62";
    const { session, sent } = loginSession(ip);

    // Attempt 1: a fresh id succeeds AND counts — success never clears, or
    // one valid account could cycle register spam through the login reset.
    sent.length = 0;
    expect(handleAuthPacket(session, 4, opcode4("reg-a", "pw", "reg-a"), world)).toBe(true);
    expect(sent).toHaveLength(1);
    expect(server.db.getAccountByLoginId("reg-a")).toBeDefined();
    expect(world.isRegisterLocked(ip)).toBe(false);

    // Attempts 2..10: duplicate ids fail cheaply (no scrypt) but still count.
    for (let i = 2; i <= LOGIN_FAILURE_LIMIT; i++) {
      sent.length = 0;
      expect(handleAuthPacket(session, 4, opcode4("reg-a", "pw", "reg-a"), world)).toBe(true);
      expect(sent).toHaveLength(1);
    }
    expect(world.isRegisterLocked(ip)).toBe(true);

    // While locked a FRESH id is refused before scrypt/db: one generic
    // failure response and no account row.
    sent.length = 0;
    expect(handleAuthPacket(session, 4, opcode4("reg-b", "pw", "reg-b"), world)).toBe(true);
    expect(sent).toHaveLength(1);
    expect(server.db.getAccountByLoginId("reg-b")).toBeNull();
    expect(world.isRegisterLocked(ip)).toBe(true);

    // Separate budget: clearing the LOGIN table (what a successful login
    // does) must not reset the register lockout.
    world.clearLoginAuthFailures(ip);
    expect(world.isLoginLocked(ip)).toBe(false);
    expect(world.isRegisterLocked(ip)).toBe(true);
    // ...and register attempts never touch the login budget either.
    expect(world.loginFailuresByIp.size).toBe(0);

    // IPv4-mapped IPv6 notation shares the plain-IPv4 entry.
    expect(world.isRegisterLocked(`::ffff:${ip}`)).toBe(true);

    // The role gate: a channel-role session never reaches registration.
    const chSent: Uint8Array[] = [];
    const chSession = new PlayerSession(nextSessionId++, "channel", "198.51.100.63", 0, (p) => chSent.push(p), () => {});
    expect(handleAuthPacket(chSession, 4, opcode4("reg-c", "pw", "reg-c"), world)).toBe(true);
    expect(chSent).toHaveLength(0);
    expect(server.db.getAccountByLoginId("reg-c")).toBeNull();
  } finally {
    server.stop();
  }
});
