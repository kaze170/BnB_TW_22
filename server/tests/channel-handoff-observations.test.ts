import { expect, spyOn, test } from "bun:test";
import { PacketReader, PacketWriter } from "../src/crypto/packet-io.ts";
import { handleAuthPacket } from "../src/handlers/auth-handler.ts";
import { PlayerSession } from "../src/models/world-state.ts";
import { KEY_STR_SEEDS } from "../src/crypto/cipher.ts";
import { newC2SPacket, SimulatedBnbClient } from "../src/net/client-simulator.ts";
import { BnbTwV22Server } from "../src/server.ts";
import { expectNoOpcodeBeforePeerClose, waitForCondition } from "./test-helpers.ts";

function testServer() {
  return new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false,
  });
}

// These tests record the enforced handoff semantics: initial C->S 6 requires
// the issued session token (earlier unsafe observations were flipped when
// token admission landed).
test("C2S 6 denies an existing account without any issued token", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const account = server.db.registerNewAccount("handoff-observation", "private-test-password").account!;
    expect(server.world.authTokensByLoginId.size).toBe(0);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    const handoff = newC2SPacket(6);
    handoff.writeU8(1).writeStr(account.loginId).writeU32(0);
    client.send(handoff);
    await expectNoOpcodeBeforePeerClose(client, 13);
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("C2S 6 denies a client-shaped packet whose second u32 is not the issued key", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const account = server.db.registerNewAccount("second-field-observation", "pw").account!;
    server.world.issueSessionToken(account);
    const issued = server.world.authTokensByLoginId.get(account.loginId)!;
    issued.token = 0xa0b0c0d0; // deterministic fixture, unlike the production token generator
    expect(issued.token).not.toBe(account.uid);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    const handoff = newC2SPacket(6);
    handoff.writeU8(1).writeStr(account.nickname).writeU32(account.uid).writeU32(issued.token ^ 1)
      .writeU8(0).writeU32(0).writeU32(0);
    client.send(handoff);
    await expectNoOpcodeBeforePeerClose(client, 13);
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("channel selection preserves the transmitted token for its issuing session", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const account = server.db.registerNewAccount("rotation-observation", "pw").account!;
    await server.start();
    await client.connect("127.0.0.1", server.config.gatewayTcpPort);
    const login = newC2SPacket(2);
    login.writeU8(1).writeKeyStr(account.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
    client.send(login);
    const response = await client.waitForOpcode(4);
    expect(response.readU8()).toBe(0);
    response.readU16(); response.readU8();
    response.readU32(); response.readU32(); response.readU32(); response.readU32();
    response.readStr(); response.readU8();
    const transmittedToken = response.readU32();
    const rec = server.world.authTokensByLoginId.get(account.loginId)!;
    expect(rec.token).toBe(transmittedToken);
    expect(rec.issuingSessionId).toBe(server.world.sessionsByUid.get(account.uid)!.sessionId);
    const select = newC2SPacket(10); select.writeU32(1);
    client.send(select);
    const redirect = await client.waitForOpcode(7);
    expect(redirect.readU8()).toBe(1);
    redirect.readU8(); expect(redirect.readU32()).toBe(1); redirect.readU32(); redirect.readU16();
    expect(redirect.remaining).toBe(0);
    expect(server.world.authTokensByLoginId.get(account.loginId)).toBe(rec);
    expect(rec.token).toBe(transmittedToken);
    expect(rec.targetChannelId).toBe(2);
    // Exact comparison now rejects zero and wrong tokens, but does not consume
    // or expire a record. C2S 6 enforces this comparison at initial admission.
    rec.issuedAtMs = 1;
    expect(server.world.verifySessionToken(account.loginId, 0)).toBeNull();
    expect(server.world.verifySessionToken(account.loginId, (transmittedToken ^ 1) >>> 0)).toBeNull();
    expect(server.world.verifySessionToken(account.loginId, transmittedToken)).toBe(rec);
    expect(server.world.verifySessionToken(account.loginId, transmittedToken)).toBe(rec);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("tokens use cryptographic randomness, retry zero, and retain the full u32", () => {
  const server = testServer();
  try {
    const account = server.db.registerNewAccount("rng-observation", "pw").account!;
    let draws = 0;
    const rng = spyOn(crypto, "getRandomValues").mockImplementation((array: Uint32Array) => {
      if (!(array instanceof Uint32Array) || array.length !== 1) throw new Error("unexpected random request");
      array[0] = ++draws === 1 ? 0 : 0xfedcba98;
      return array;
    });
    try {
      expect(server.world.issueSessionToken(account, 2, 123)).toBe(0xfedcba98);
      expect(draws).toBe(2);
      expect(server.world.authTokensByLoginId.get(account.loginId)).toMatchObject({
        uid: account.uid, token: 0xfedcba98, targetChannelId: 2, issuingSessionId: 123,
      });
    } finally { rng.mockRestore(); }
  } finally { server.stop(); }
});

test("stale and partially stale 2P sessions cannot retarget newer token records", async () => {
  const server = testServer();
  const dual = new SimulatedBnbClient();
  const newer = new SimulatedBnbClient();
  try {
    const a = server.db.registerNewAccount("dual-a", "pw").account!;
    const b = server.db.registerNewAccount("dual-b", "pw").account!;
    await server.start();
    await dual.connect("127.0.0.1", server.config.gatewayTcpPort);
    const dualLogin = newC2SPacket(2);
    dualLogin.writeU8(2);
    for (const acct of [a, b]) dualLogin.writeKeyStr(acct.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
    dual.send(dualLogin);
    expect((await dual.waitForOpcode(4)).readU8()).toBe(0);
    const oldA = server.world.authTokensByLoginId.get(a.loginId)!;
    const oldB = server.world.authTokensByLoginId.get(b.loginId)!;
    expect(oldA.issuingSessionId).toBe(oldB.issuingSessionId);
    await newer.connect("127.0.0.1", server.config.gatewayTcpPort);
    const dualSession = server.world.sessionsByUid.get(a.uid)!;
    const newLogin = newC2SPacket(2);
    newLogin.writeU8(1).writeKeyStr(b.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
    newer.send(newLogin);
    expect((await newer.waitForOpcode(4)).readU8()).toBe(0);
    const newB = server.world.authTokensByLoginId.get(b.loginId)!;
    expect(newB).not.toBe(oldB);
    expect(newB.issuingSessionId).not.toBe(oldA.issuingSessionId);
    // The newer binding takes over the UID index and disconnects the old
    // dual session (which also releases A, still only held by that session).
    const newerSession = server.world.sessionsByUid.get(b.uid)!;
    expect(newerSession).not.toBe(dualSession);
    const start = Date.now();
    while (server.world.sessions.has(dualSession.sessionId)) {
      if (Date.now() - start > 2000) throw new Error("dual session was not disconnected");
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(server.world.sessionsByUid.has(a.uid)).toBe(false);
    expect(server.world.sessionsByUid.get(b.uid)).toBe(newerSession);
    // Even a directly dispatched C->S 10 on the dead session object must not
    // partially retarget: A's record still names the stale session, but B's
    // record was re-issued to the newer session, so the batch disagrees.
    const staleSelect = newC2SPacket(10).writeU32(2);
    expect(handleAuthPacket(dualSession, 10, new PacketReader(staleSelect.toPayloadBytes(), 0), server.world)).toBe(true);
    expect(oldA.targetChannelId).toBe(1); // no partial update
    expect(newB.targetChannelId).toBe(1);
    const freshSelect = newC2SPacket(10); freshSelect.writeU32(1);
    newer.send(freshSelect);
    expect((await newer.waitForOpcode(7)).readU8()).toBe(1);
    expect(newB.targetChannelId).toBe(2);
    expect(server.world.authTokensByLoginId.get(b.loginId)).toBe(newB);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { dual.close(); newer.close(); server.stop(); }
});

test("matching full handoff uses the selected channel; a handoff-marked channel session may reselect", async () => {
  const server = testServer();
  const loginClient = new SimulatedBnbClient();
  const channelClient = new SimulatedBnbClient();
  try {
    const account = server.db.registerNewAccount("selected-channel", "pw").account!;
    await server.start();
    await loginClient.connect("127.0.0.1", server.config.gatewayTcpPort);
    const rng = spyOn(crypto, "getRandomValues").mockImplementation((array: Uint32Array) => {
      array[0] = 0xa0b0c0d0; return array;
    });
    let uid: number, nickname: string, key: number;
    try {
      const login = newC2SPacket(2);
      login.writeU8(1).writeKeyStr(account.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
      loginClient.send(login);
      const response = await loginClient.waitForOpcode(4);
      expect(response.readU8()).toBe(0);
      response.readU16(); response.readU8();
      response.readU32(); response.readU32(); response.readU32();
      uid = response.readU32(); nickname = response.readStr(); response.readU8(); key = response.readU32();
    } finally { rng.mockRestore(); }
    expect(uid).not.toBe(key);
    const select = newC2SPacket(10); select.writeU32(1);
    loginClient.send(select);
    expect((await loginClient.waitForOpcode(7)).readU8()).toBe(1);
    const rec = server.world.authTokensByLoginId.get(account.loginId)!;
    expect(rec.targetChannelId).toBe(2);
    expect(rec.token).toBe(key);
    await channelClient.connect("127.0.0.1", server.config.channelTcpPort);
    const handoff = newC2SPacket(6);
    handoff.writeU8(1).writeStr(nickname).writeU32(uid).writeU32(key).writeU8(0).writeU32(0).writeU32(0);
    channelClient.send(handoff);
    await channelClient.waitForOpcode(13);
    expect(server.world.sessionsByUid.get(uid)!.channelId).toBe(2);
    // After returning to selection on the channel connection (S->C 75 ->
    // C->S 9 -> S->C 76), the C->S 10 pick arrives without S->C 4: the record
    // was issued to the login connection, but this connection proved the
    // handoff token, so the channelSessionId mark lets it retarget. Without
    // that mark (a stale login session) the redirect is still answered while
    // records stay untouched — see the stale-reselect test below.
    channelClient.send(newC2SPacket(13));
    await channelClient.waitForOpcode(75);
    const reselect = newC2SPacket(10); reselect.writeU32(2);
    channelClient.send(reselect);
    const redirect = await channelClient.waitForOpcode(7);
    expect(redirect.readU8()).toBe(1);
    redirect.readU8(); expect(redirect.readU32()).toBe(2); // advertised ch_idx = target(3)-1
    expect(rec.targetChannelId).toBe(3); // reselect applied via the handoff mark
    expect(rec.channelSessionId).toBe(server.world.sessionsByUid.get(uid)!.sessionId);
    expect(rec.token).toBe(key); // the key itself is never re-issued
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { loginClient.close(); channelClient.close(); server.stop(); }
});

test("re-issuing a record drops the channel-session mark so stale reselects cannot retarget", () => {
  const server = testServer();
  try {
    const account = server.db.registerNewAccount("stale-channel-reselect", "pw").account!;
    const gateway = new PlayerSession(9200, "login", "203.0.113.9", 0, () => {}, () => {});
    const key = server.world.issueSessionToken(account, 1, gateway.sessionId);

    // A fresh channel connection proves the handoff token.
    let disconnected = false;
    const channel = new PlayerSession(9201, "channel", "203.0.113.9", 0, () => {}, () => { disconnected = true; });
    const handoff = new PacketWriter(undefined, 0)
      .writeU8(1).writeStr(account.nickname).writeU32(account.uid).writeU32(key)
      .writeU8(0).writeU32(0).writeU32(0);
    expect(handleAuthPacket(channel, 6, new PacketReader(handoff.toPayloadBytes(), 0), server.world)).toBe(true);
    expect(disconnected).toBe(false);
    expect(channel.accounts.map((acct) => acct.uid)).toEqual([account.uid]);
    const rec = server.world.authTokensByLoginId.get(account.loginId)!;
    expect(rec.channelSessionId).toBe(channel.sessionId);

    // The marked channel session may reselect.
    const pick1 = new PacketWriter(undefined, 0).writeU32(2);
    expect(handleAuthPacket(channel, 10, new PacketReader(pick1.toPayloadBytes(), 0), server.world)).toBe(true);
    expect(rec.targetChannelId).toBe(3);

    // A later login re-issues the record: fresh object, no mark.
    const gateway2 = new PlayerSession(9202, "login", "203.0.113.10", 0, () => {}, () => {});
    server.world.issueSessionToken(account, 1, gateway2.sessionId);
    const reissued = server.world.authTokensByLoginId.get(account.loginId)!;
    expect(reissued).not.toBe(rec);
    expect(reissued.channelSessionId).toBeNull();
    expect(reissued.targetChannelId).toBe(1);

    // The stale channel connection is answered but can no longer retarget.
    const pick2 = new PacketWriter(undefined, 0).writeU32(2);
    expect(handleAuthPacket(channel, 10, new PacketReader(pick2.toPayloadBytes(), 0), server.world)).toBe(true);
    expect(reissued.targetChannelId).toBe(1);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { server.stop(); }
});

test("full 2P routing requires both nickname/UID/key records, a shared channel, and valid issued keys", async () => {
  const server = testServer();
  const clients: SimulatedBnbClient[] = [];
  try {
    const a = server.db.registerNewAccount("route-login-a", "pw", "路由甲").account!;
    const b = server.db.registerNewAccount("route-login-b", "pw", "路由乙").account!;
    const keyA = server.world.issueSessionToken(a, 2);
    const keyB = server.world.issueSessionToken(b, 2);
    await server.start();
    const enter = async (
      keyForB: number,
      uidForB = b.uid,
      nicknameForB = b.nickname,
      shouldAdmit = true,
    ) => {
      const client = new SimulatedBnbClient(); clients.push(client);
      await client.connect("127.0.0.1", server.config.channelTcpPort);
      const handoff = newC2SPacket(6);
      handoff.writeU8(2).writeStr(a.nickname).writeU32(a.uid).writeU32(keyA)
        .writeStr(nicknameForB).writeU32(uidForB).writeU32(keyForB).writeU8(0).writeU32(0).writeU32(0);
      client.send(handoff);
      if (shouldAdmit) await client.waitForOpcode(13);
      else await expectNoOpcodeBeforePeerClose(client, 13);
      return { session: server.world.sessionsByUid.get(a.uid) ?? null, admitted: shouldAdmit };
    };
    const matched = await enter(keyB);
    expect(matched.admitted).toBe(true);
    expect(matched.session!.channelId).toBe(2);
    expect(matched.session!.accounts.map(acct => acct.uid)).toEqual([a.uid, b.uid]);
    const recordB = server.world.authTokensByLoginId.get(b.loginId)!;
    recordB.targetChannelId = 3;
    expect((await enter(keyB)).session!.channelId).toBe(1); // no partial routing choice
    recordB.targetChannelId = 2;
    // A wrong key for B denies the whole 2P handoff; the previously admitted
    // session stays untouched.
    const before = server.world.sessionsByUid.get(a.uid)!;
    const invalid = await enter((keyB ^ 1) >>> 0, b.uid, b.nickname, false);
    expect(invalid.admitted).toBe(false);
    expect(server.world.sessionsByUid.get(a.uid)).toBe(before);
    expect(before.channelId).toBe(1);
    // Wrong UID slot: both issued keys still authenticate; only the routing
    // hint refuses the mismatched record.
    const wrongUid = await enter(keyB, a.uid);
    expect(wrongUid.admitted).toBe(true);
    expect(wrongUid.session!.channelId).toBe(1);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { for (const client of clients) client.close(); server.stop(); }
});

test("legacy short handoff denies the crossed login/nickname collision", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const hintOwner = server.db.registerNewAccount("collision", "pw", "hint-owner").account!;
    const victim = server.db.registerNewAccount("another-login", "pw", "collision").account!;
    const key = server.world.issueSessionToken(hintOwner, 2);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    const handoff = newC2SPacket(6);
    handoff.writeU8(1).writeStr("collision").writeU32(key);
    client.send(handoff);
    // The name resolves to the nickname owner (victim), whose login the hint
    // owner's token does not authenticate: admission is denied outright.
    await expectNoOpcodeBeforePeerClose(client, 13);
    expect(server.world.sessionsByUid.has(victim.uid)).toBe(false);
    expect(server.world.sessionsByUid.has(hintOwner.uid)).toBe(false);
  } finally { client.close(); server.stop(); }
});

test("short handoff routing uses an exact, complete set of distinct account hints", async () => {
  const server = testServer();
  const clients: SimulatedBnbClient[] = [];
  try {
    const a = server.db.registerNewAccount("short-route-a", "pw").account!;
    const b = server.db.registerNewAccount("short-route-b", "pw").account!;
    const keyA = server.world.issueSessionToken(a, 2);
    const keyB = server.world.issueSessionToken(b, 2);
    const recA = server.world.authTokensByLoginId.get(a.loginId)!;
    const recB = server.world.authTokensByLoginId.get(b.loginId)!;
    await server.start();
    const enter = async (
      items: Array<[string, number]>,
      count = items.length,
      trailer: number[] = [],
      shouldAdmit = true,
    ) => {
      const client = new SimulatedBnbClient(); clients.push(client);
      await client.connect("127.0.0.1", server.config.channelTcpPort);
      const packet = newC2SPacket(6).writeU8(count);
      for (const [name, key] of items) packet.writeStr(name).writeU32(key);
      for (const byte of trailer) packet.writeU8(byte);
      client.send(packet);
      if (shouldAdmit) await client.waitForOpcode(13);
      else await expectNoOpcodeBeforePeerClose(client, 13);
      return { session: shouldAdmit ? server.world.sessionsByUid.get(a.uid)! : null, admitted: shouldAdmit };
    };
    const both: Array<[string, number]> = [[a.loginId, keyA], [b.loginId, keyB]];
    expect((await enter(both)).session!.channelId).toBe(2);
    expect((await enter(both, 2, [0])).session!.channelId).toBe(2); // 5D8A3F form
    // A wrong token for either entry denies the whole handoff.
    expect((await enter([[a.loginId, (keyA ^ 1) >>> 0], [b.loginId, keyB]], undefined, [], false)).admitted).toBe(false);
    expect((await enter([[a.loginId, keyA], [b.loginId, (keyB ^ 1) >>> 0]], undefined, [], false)).admitted).toBe(false);
    recB.targetChannelId = 3;
    expect((await enter(both)).session!.channelId).toBe(1);
    recB.targetChannelId = 2;
    expect((await enter(both, 3, [], false)).admitted).toBe(false); // count must be 1 or 2
    expect((await enter(both, 2, [0, 0], false)).admitted).toBe(false); // unrecognized tail
    expect(recA.targetChannelId).toBe(2);
    expect(recB.targetChannelId).toBe(2);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { for (const client of clients) client.close(); server.stop(); }
});

test("repeat C2S 6 cannot switch accounts or re-enter directly from the lobby", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const a = server.db.registerNewAccount("repeat-a", "pw").account!;
    const b = server.db.registerNewAccount("repeat-b", "pw").account!;
    const keyA = server.world.issueSessionToken(a);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    const enter = (name: string, key = 0) => newC2SPacket(6).writeU8(1).writeStr(name).writeU32(key);
    const barrier = async () => {
      client.send(newC2SPacket(14).writeU32(123).writeU32(0));
      await client.waitForOpcode(18);
    };
    client.send(enter(a.loginId, keyA)); // initial handoff carries the issued token
    await client.waitForOpcode(13);
    const session = server.world.sessionsByUid.get(a.uid)!;
    client.send(enter(b.loginId)); // unexpected re-entry directly from lobby
    await barrier();
    expect(session.accounts.map(acct => acct.uid)).toEqual([a.uid]);
    expect(server.world.sessionsByUid.get(a.uid)).toBe(session);
    expect(server.world.sessionsByUid.has(b.uid)).toBe(false);
    client.send(newC2SPacket(13));
    await client.waitForOpcode(75);
    client.send(enter(b.loginId)); // account swapping is not re-entry
    await barrier();
    expect(session.accounts.map(acct => acct.uid)).toEqual([a.uid]);
    expect(server.world.sessionsByUid.has(b.uid)).toBe(false);
    client.clearOpcode(13);
    client.send(enter(a.loginId)); // preserve known same-account select-to-lobby flow
    await client.waitForOpcode(13);
    expect(session.accounts.map(acct => acct.uid)).toEqual([a.uid]);
    expect(session.channelId).toBe(1);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});


test("failed full-form PE check does not auto-create an account", () => {
  const server = new BnbTwV22Server({ sqlitePath: ":memory:", autoRegister: true, strictPeCrc: true, adminHttpPort: -1 });
  let disconnected = false;
  const session = new PlayerSession(1, "channel", "127.0.0.1", 0, () => {}, () => { disconnected = true; });
  try {
    const packet = new PacketWriter(undefined, 0).writeU8(1).writeStr("crc-rejected-new")
      .writeU32(1).writeU32(2).writeU8(0).writeU32(0).writeU32(0);
    expect(handleAuthPacket(session, 6, new PacketReader(packet.toPayloadBytes(), 0), server.world)).toBe(true);
    expect(disconnected).toBe(true);
    expect(server.db.getAccountByLoginId("crc-rejected-new")).toBeNull();
    expect(session.accounts).toHaveLength(0);
    expect(server.world.sessionsByUid.size).toBe(0);
  } finally { server.stop(); }
});

test("a stale channel session cannot reclaim a UID through same-connection re-entry", async () => {
  const server = testServer();
  const oldClient = new SimulatedBnbClient();
  const newClient = new SimulatedBnbClient();
  try {
    const account = server.db.registerNewAccount("stale-reentry", "pw").account!;
    const handoffKey = server.world.issueSessionToken(account);
    await server.start();
    const packet = () => newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(handoffKey);
    await oldClient.connect("127.0.0.1", server.config.channelTcpPort);
    oldClient.send(packet()); await oldClient.waitForOpcode(13);
    const oldSession = server.world.sessionsByUid.get(account.uid)!;
    oldClient.send(newC2SPacket(13)); await oldClient.waitForOpcode(75);
    await newClient.connect("127.0.0.1", server.config.channelTcpPort);
    newClient.send(packet()); await newClient.waitForOpcode(13);
    const newerSession = server.world.sessionsByUid.get(account.uid)!;
    expect(newerSession).not.toBe(oldSession);
    // The newer handoff takes over the UID index and disconnects the old
    // session, so the stale connection is gone rather than left split-brain.
    const start = Date.now();
    while (server.world.sessions.has(oldSession.sessionId)) {
      if (Date.now() - start > 2000) throw new Error("old session was not disconnected");
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(server.world.sessionsByUid.get(account.uid)).toBe(newerSession);
    expect(oldSession.stageId).not.toBe(newerSession.stageId);
    // Even a directly dispatched re-entry on the dead session object is
    // ignored: its accounts are no longer indexed to it.
    expect(handleAuthPacket(oldSession, 6, new PacketReader(packet().toPayloadBytes(), 0), server.world)).toBe(true);
    expect(server.world.sessionsByUid.get(account.uid)).toBe(newerSession);
    expect(oldSession.accounts.map((acct) => acct.uid)).toEqual([account.uid]);
    newClient.send(newC2SPacket(14).writeU32(2).writeU32(0));
    expect((await newClient.waitForOpcode(18)).readU32()).toBe(2);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { oldClient.close(); newClient.close(); server.stop(); }
});

test("same-connection 2P re-entry must preserve both ordered accounts", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const a = server.db.registerNewAccount("repeat-dual-a", "pw").account!;
    const b = server.db.registerNewAccount("repeat-dual-b", "pw").account!;
    const c = server.db.registerNewAccount("repeat-dual-c", "pw").account!;
    const keyA = server.world.issueSessionToken(a);
    const keyB = server.world.issueSessionToken(b);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    const enter = (ids: string[], keys: number[] = ids.map(() => 0)) => {
      const p = newC2SPacket(6).writeU8(ids.length);
      ids.forEach((id, i) => p.writeStr(id).writeU32(keys[i]!));
      return p;
    };
    const barrier = async () => { client.send(newC2SPacket(14).writeU32(1).writeU32(0)); await client.waitForOpcode(18); };
    client.send(enter([a.loginId, b.loginId], [keyA, keyB])); await client.waitForOpcode(13); // initial: issued tokens
    const session = server.world.sessionsByUid.get(a.uid)!;
    client.send(newC2SPacket(13)); await client.waitForOpcode(75);
    for (const ids of [[a.loginId], [b.loginId, a.loginId], [a.loginId, c.loginId], [a.loginId, a.loginId]]) {
      client.send(enter(ids)); await barrier();
      expect(session.accounts.map(acct => acct.uid)).toEqual([a.uid, b.uid]);
      expect(server.world.sessionsByUid.get(a.uid)).toBe(session);
      expect(server.world.sessionsByUid.get(b.uid)).toBe(session);
      expect(server.world.sessionsByUid.has(c.uid)).toBe(false);
    }
    client.clearOpcode(13);
    client.send(enter([a.loginId, b.loginId])); await client.waitForOpcode(13);
    expect(session.accounts.map(acct => acct.uid)).toEqual([a.uid, b.uid]);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("C2S 6 from a room does not reset the room or replace its occupant", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const a = server.db.registerNewAccount("room-reentry-a", "pw").account!;
    const b = server.db.registerNewAccount("room-reentry-b", "pw").account!;
    const keyA = server.world.issueSessionToken(a);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    client.send(newC2SPacket(6).writeU8(1).writeStr(a.loginId).writeU32(keyA)); // initial handoff with token
    await client.waitForOpcode(13);
    const session = server.world.sessionsByUid.get(a.uid)!;
    const create = newC2SPacket(75).writeStr("room").writeStr("").writeU8(0).writeU8(8);
    for (let i = 0; i < 8; i++) create.writeU8(0);
    client.send(create);
    expect((await client.waitForOpcode(79)).readU8()).toBe(0);
    const roomNo = session.roomNo;
    const stage = session.stageId;
    const room = server.world.roomsByChannel.get(session.channelId)!.get(roomNo)!;
    expect(roomNo).toBeGreaterThan(0);
    expect(room.slots[0]!.user!.uid).toBe(a.uid);
    client.send(newC2SPacket(6).writeU8(1).writeStr(b.loginId).writeU32(0));
    client.send(newC2SPacket(14).writeU32(1).writeU32(0));
    await client.waitForOpcode(18);
    expect(session.roomNo).toBe(roomNo);
    expect(session.stageId).toBe(stage);
    expect(session.accounts.map(acct => acct.uid)).toEqual([a.uid]);
    expect(room.slots[0]!.sessionId).toBe(session.sessionId);
    expect(server.world.sessionsByUid.has(b.uid)).toBe(false);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("strict PE CRC still denies a tokenless short handoff without any CRC fields", async () => {
  const server = new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: true, strictPeCrc: true,
  });
  const client = new SimulatedBnbClient();
  try {
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    // The short form still carries no CRC fields (strictPeCrc never sees
    // them), but tokenless admission is denied before anything else.
    client.send(newC2SPacket(6).writeU8(1).writeStr("short-no-crc").writeU32(0));
    await expectNoOpcodeBeforePeerClose(client, 13);
    expect(server.db.getAccountByLoginId("short-no-crc")).toBeNull();
    expect(server.world.sessionsByUid.size).toBe(0);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("missing short-form 1P/2P entries or u32 fields do not auto-create or attach accounts", () => {
  const server = new BnbTwV22Server({ sqlitePath: ":memory:", autoRegister: true, adminHttpPort: -1 });
  try {
    const packets = [
      new PacketWriter(undefined, 0).writeU8(1).writeStr("partial-one"),
      new PacketWriter(undefined, 0).writeU8(2).writeStr("partial-dual-a").writeU32(0),
      new PacketWriter(undefined, 0).writeU8(2).writeStr("partial-dual-a").writeU32(0).writeStr("partial-dual-b"),
      new PacketWriter(undefined, 0).writeU8(2).writeStr("partial-dual-a").writeU32(0).writeU16(4).writeU8(1),
    ];
    for (const packet of packets) {
      let disconnected = false;
      const session = new PlayerSession(1, "channel", "127.0.0.1", 0, () => {}, () => { disconnected = true; });
      expect(handleAuthPacket(session, 6, new PacketReader(packet.toPayloadBytes(), 0), server.world)).toBe(true);
      expect(disconnected).toBe(true);
      expect(session.accounts).toHaveLength(0);
      expect(server.world.sessionsByUid.size).toBe(0);
      for (const id of ["partial-one", "partial-dual-a", "partial-dual-b"]) {
        expect(server.db.getAccountByLoginId(id)).toBeNull();
      }
    }
  } finally { server.stop(); }
});

test("2P handoff rejects a missing or duplicate account without changing session indexes", () => {
  const server = testServer();
  try {
    const a = server.db.registerNewAccount("atomic-a", "pw", "atomic-nick").account!;
    const current = new PlayerSession(998, "channel", "127.0.0.1", 0, () => {}, () => {});
    current.accounts = [a];
    server.world.sessionsByUid.set(a.uid, current);
    for (const second of ["unknown-account", a.loginId, a.nickname, "ATOMIC-NICK"]) {
      let disconnected = false;
      const session = new PlayerSession(999, "channel", "127.0.0.1", 0, () => {}, () => { disconnected = true; });
      const packet = new PacketWriter(undefined, 0).writeU8(2).writeStr(a.loginId).writeU32(0).writeStr(second).writeU32(0);
      expect(handleAuthPacket(session, 6, new PacketReader(packet.toPayloadBytes(), 0), server.world)).toBe(true);
      expect(disconnected).toBe(true);
      expect(session.accounts).toHaveLength(0);
      expect(server.world.sessionsByUid.get(a.uid)).toBe(current);
      expect(server.db.getAccountByLoginId("unknown-account")).toBeNull();
    }
  } finally { server.stop(); }
});

test("2P auto-created accounts and starter items roll back on later failure or duplicate UID", () => {
  const server = new BnbTwV22Server({ sqlitePath: ":memory:", autoRegister: true, adminHttpPort: -1 });
  try {
    for (const second of [" ", "atomic-created", " ATOMIC-CREATED "]) {
      let disconnected = false;
      const session = new PlayerSession(999, "channel", "127.0.0.1", 0, () => {}, () => { disconnected = true; });
      const before = server.db.db.query("SELECT COUNT(*) AS n FROM user_items").get() as { n: number };
      const packet = new PacketWriter(undefined, 0).writeU8(2).writeStr("atomic-created").writeU32(0).writeStr(second).writeU32(0);
      expect(handleAuthPacket(session, 6, new PacketReader(packet.toPayloadBytes(), 0), server.world)).toBe(true);
      expect(disconnected).toBe(true);
      expect(session.accounts).toHaveLength(0);
      expect(server.world.sessionsByUid.size).toBe(0);
      expect(server.db.getAccountByLoginId("atomic-created")).toBeNull();
      expect(server.db.db.query("SELECT COUNT(*) AS n FROM user_items").get()).toEqual(before);
    }
  } finally { server.stop(); }
});

test("tokenless initial handoffs never reach account or item creation", () => {
  const server = new BnbTwV22Server({ sqlitePath: ":memory:", autoRegister: true, adminHttpPort: -1 });
  const session = new PlayerSession(999, "channel", "127.0.0.1", 0, () => {}, () => {});
  const originalGrant = server.db.grantUserItem.bind(server.db);
  let calls = 0;
  const spy = spyOn(server.db, "grantUserItem").mockImplementation((...args) => {
    calls++;
    return originalGrant(...args);
  });
  try {
    const packet = new PacketWriter(undefined, 0).writeU8(2).writeStr("atomic-error-a").writeU32(0).writeStr("atomic-error-b").writeU32(0);
    expect(handleAuthPacket(session, 6, new PacketReader(packet.toPayloadBytes(), 0), server.world)).toBe(true);
    // Denial happens before any lookup/creation path: the starter-item
    // grant (and any injected failure in it) is never reached.
    expect(calls).toBe(0);
    expect(server.db.getAccountByLoginId("atomic-error-a")).toBeNull();
    expect(server.db.getAccountByLoginId("atomic-error-b")).toBeNull();
    expect(server.db.db.query("SELECT COUNT(*) AS n FROM user_items").get()).toEqual({ n: 0 });
    expect(session.accounts).toHaveLength(0);
    expect(server.world.sessionsByUid.size).toBe(0);
  } finally { spy.mockRestore(); server.stop(); }
});


test("tokenless legacy handoff no longer creates accounts", async () => {
  const server = new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: true,
  });
  const client = new SimulatedBnbClient();
  try {
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    client.send(newC2SPacket(6).writeU8(2).writeStr("atomic-new-a").writeU32(0).writeStr("atomic-new-b").writeU32(0));
    await expectNoOpcodeBeforePeerClose(client, 13);
    expect(server.db.getAccountByLoginId("atomic-new-a")).toBeNull();
    expect(server.db.getAccountByLoginId("atomic-new-b")).toBeNull();
    expect(server.db.db.query("SELECT COUNT(*) AS n FROM user_items").get()).toEqual({ n: 0 });
    expect(server.world.sessionsByUid.size).toBe(0);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("banned handoff account is rejected and any earlier auto-creation is rolled back", () => {
  const server = new BnbTwV22Server({ sqlitePath: ":memory:", autoRegister: true, adminHttpPort: -1 });
  try {
    const banned = server.db.registerNewAccount("banned-handoff", "pw").account!;
    server.db.db.prepare("UPDATE accounts SET banned_until = ? WHERE uid = ?")
      .run(Math.floor(Date.now() / 1000) + 3600, banned.uid);
    for (const names of [[banned.loginId], ["created-before-ban", banned.loginId]]) {
      let disconnected = false;
      const session = new PlayerSession(999, "channel", "127.0.0.1", 0, () => {}, () => { disconnected = true; });
      const w = new PacketWriter(undefined, 0).writeU8(names.length);
      for (const name of names) w.writeStr(name).writeU32(0);
      expect(handleAuthPacket(session, 6, new PacketReader(w.toPayloadBytes(), 0), server.world)).toBe(true);
      expect(disconnected).toBe(true);
      expect(session.accounts).toHaveLength(0);
      expect(server.world.sessionsByUid.size).toBe(0);
      expect(server.db.getAccountByLoginId("created-before-ban")).toBeNull();
    }
    expect(server.db.getUserItems(banned.uid)).toHaveLength(2);
    server.db.db.prepare("UPDATE accounts SET banned_until = ? WHERE uid = ?")
      .run(Math.floor(Date.now() / 1000) - 1, banned.uid);
    expect(server.db.resolveChannelHandoffAccounts([banned.loginId], false)?.[0]?.uid).toBe(banned.uid);
  } finally { server.stop(); }
});

test("an active ban prevents same-connection select-to-lobby re-entry", async () => {
  const server = testServer();
  const client = new SimulatedBnbClient();
  try {
    const account = server.db.registerNewAccount("banned-reentry", "pw").account!;
    const handoffKey = server.world.issueSessionToken(account);
    await server.start();
    await client.connect("127.0.0.1", server.config.channelTcpPort);
    const handoff = (key = 0) => newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(key);
    client.send(handoff(handoffKey)); await client.waitForOpcode(13); // initial handoff with token
    const session = server.world.sessionsByUid.get(account.uid)!;
    client.send(newC2SPacket(13)); await client.waitForOpcode(75);
    const selectStage = session.stageId;
    server.db.db.prepare("UPDATE accounts SET banned_until = ? WHERE uid = ?")
      .run(Math.floor(Date.now() / 1000) + 3600, account.uid);
    client.send(handoff());
    client.send(newC2SPacket(14).writeU32(1).writeU32(0)); await client.waitForOpcode(18);
    expect(session.stageId).toBe(selectStage);
    expect(session.channelId).toBe(0);
    expect(server.world.sessionsByUid.get(account.uid)).toBe(session);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { client.close(); server.stop(); }
});

test("short handoff uid claim admits only same-IP departure continuity", async () => {
  const server = testServer();
  const clients: SimulatedBnbClient[] = [];
  try {
    const account = server.db.registerNewAccount("uid-claim", "pw").account!;
    const handoffKey = server.world.issueSessionToken(account, 2);
    await server.start();

    // Establish a channel session with the account, then close it so a
    // same-IP departure record exists (the real-client short-form reselect).
    const first = new SimulatedBnbClient(); clients.push(first);
    await first.connect("127.0.0.1", server.config.channelTcpPort);
    first.send(newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(handoffKey));
    await first.waitForOpcode(13);
    expect(server.world.sessionsByUid.get(account.uid)).toBeDefined();
    first.close();
    await first.waitForClose();
    await waitForCondition(() => !server.world.sessionsByUid.has(account.uid), "first channel session cleanup");
    expect(server.world.uidHandoffDepartures.get(account.uid)?.ip).toBe("127.0.0.1");

    // 1) uid claim (value = public uid, no key) from the same IP inside the
    //    grace window is admitted and routed by the account's record (target 2).
    const reselect = new SimulatedBnbClient(); clients.push(reselect);
    await reselect.connect("127.0.0.1", server.config.channelTcpPort);
    reselect.send(newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(account.uid));
    await reselect.waitForOpcode(13);
    const admitted = server.world.sessionsByUid.get(account.uid)!;
    expect(admitted.accounts.map((a) => a.uid)).toEqual([account.uid]);
    expect(admitted.channelId).toBe(2);
    reselect.close();
    await reselect.waitForClose();
    await waitForCondition(() => !server.world.sessionsByUid.has(account.uid), "reselected channel session cleanup");

    // 2) a fresh uid claim with no departure record (takeover shape) denies.
    server.world.uidHandoffDepartures.delete(account.uid);
    const fresh = new SimulatedBnbClient(); clients.push(fresh);
    await fresh.connect("127.0.0.1", server.config.channelTcpPort);
    fresh.send(newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(account.uid));
    await expectNoOpcodeBeforePeerClose(fresh, 13);
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);

    // 3) a departure recorded for another address denies the same claim.
    server.world.uidHandoffDepartures.set(account.uid, { ip: "203.0.113.7", atMs: Date.now() });
    const crossIp = new SimulatedBnbClient(); clients.push(crossIp);
    await crossIp.connect("127.0.0.1", server.config.channelTcpPort);
    crossIp.send(newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(account.uid));
    await expectNoOpcodeBeforePeerClose(crossIp, 13);
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);

    // 4) an expired departure (past the 60s grace window) denies.
    server.world.uidHandoffDepartures.set(account.uid, { ip: "127.0.0.1", atMs: Date.now() - 61_000 });
    const stale = new SimulatedBnbClient(); clients.push(stale);
    await stale.connect("127.0.0.1", server.config.channelTcpPort);
    stale.send(newC2SPacket(6).writeU8(1).writeStr(account.loginId).writeU32(account.uid));
    await expectNoOpcodeBeforePeerClose(stale, 13);
    expect(server.world.sessionsByUid.has(account.uid)).toBe(false);
    expect(server.router.failedOpcodes.size).toBe(0);
  } finally { for (const c of clients) c.close(); server.stop(); }
});
