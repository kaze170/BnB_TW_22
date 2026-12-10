import { expect, test } from "bun:test";
import { newC2SPacket, SimulatedBnbClient } from "../src/net/client-simulator.ts";
import { BnbTwV22Server } from "../src/server.ts";
import { KEY_STR_SEEDS } from "../src/crypto/cipher.ts";
import { expectNoOpcodeAfterServerBarrier, waitForServerPacketBarrier } from "./test-helpers.ts";

function testServer() {
  return new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false,
  });
}

// `C->S 10` is the world/channel-LIST REQUEST on the real client (chapter-6
// audit callpoints `0x00563721:[str] | 0x00567400:[] | 0x005B2878:[str]`;
// the S->C 4 handlers emit `[10, str worldName]` per world or an empty body),
// answered with S->C 10 (list) + S->C 12 (counts). A 4-byte little-endian
// index `<= 0xFFFF` keeps the documented select -> S->C 7 redirect.
async function loginClient(server: BnbTwV22Server, nick: string): Promise<SimulatedBnbClient> {
  const client = new SimulatedBnbClient();
  const account = server.db.registerNewAccount(nick, "pw").account!;
  await client.connect("127.0.0.1", server.config.gatewayTcpPort);
  const login = newC2SPacket(2);
  login.writeU8(1).writeKeyStr(account.loginId, KEY_STR_SEEDS.LOGIN_ID).writeKeyStr("pw", KEY_STR_SEEDS.LOGIN_PW);
  client.send(login);
  const s4 = await client.waitForOpcode(4);
  expect(s4.readU8()).toBe(0);
  return client;
}

async function expectListAnswer(client: SimulatedBnbClient): Promise<void> {
  const list = await client.waitForOpcode(10);
  expect(list.readU8()).toBe(1); // S->C 10 [u8(1), SmartStream(channel2)]
  const counts = await client.waitForOpcode(12);
  expect(counts.readU16()).toBeGreaterThan(0); // S->C 12 [u16 chCnt, ...]
  await waitForServerPacketBarrier(client);
  expect(client.hasOpcode(7)).toBe(false);
}

test("empty C->S 10 answers the channel list (S->C 10 + S->C 12), not a redirect", async () => {
  const server = testServer();
  try {
    await server.start();
    const client = await loginClient(server, "opcode10-empty-list");
    try {
      client.send(newC2SPacket(10));
      await expectListAnswer(client);
    } finally {
      client.close();
    }
  } finally {
    server.stop();
  }
});

test("str C->S 10 (world name) answers the channel list, not a redirect", async () => {
  const server = testServer();
  try {
    await server.start();
    const client = await loginClient(server, "opcode10-str-list");
    try {
      // `[u8 len]`-shaped 3-byte body -> remaining < 4 branch.
      client.send(newC2SPacket(10).writeStr("A"));
      await expectListAnswer(client);
      // `[u16 len][bytes]` 4-byte body ("TW") -> u32 >= 0x200000 branch.
      client.send(newC2SPacket(10).writeStr("TW"));
      await expectListAnswer(client);
    } finally {
      client.close();
    }
  } finally {
    server.stop();
  }
});

test("4-byte small-index C->S 10 keeps answering the S->C 7 select redirect", async () => {
  const server = testServer();
  try {
    await server.start();
    const client = await loginClient(server, "opcode10-idx-select");
    try {
      client.send(newC2SPacket(10).writeU32(1));
      const redirect = await client.waitForOpcode(7);
      expect(redirect.readU8()).toBe(1); // status = allow
      expect(redirect.readU8()).toBe(0); // worldId
      expect(redirect.readU32()).toBe(1); // channelIdx (target 2 -> wire 1)
      redirect.readU32();
      redirect.readU16();
      await expectNoOpcodeAfterServerBarrier(client, 10);
      expect(client.hasOpcode(12)).toBe(false);
    } finally {
      client.close();
    }
  } finally {
    server.stop();
  }
});
