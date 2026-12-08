import { expect, test } from "bun:test";
import { PlayerSession } from "../src/models/world-state.ts";
import { BnbTwV22Server } from "../src/server.ts";

// A12: UDP endpoint claims (legacy-bind probe, legacy relay source UIDs, raw
// bind/relay, address+slot guesses) must come from the same address as the
// account's live TCP session. The relay consults world.canClaimUdpUid for
// every claim and fails closed when no policy is wired.
test("canClaimUdpUid binds UDP endpoint claims to the live TCP session address", () => {
  const server = new BnbTwV22Server({
    bindHost: "127.0.0.1", publicIp: "127.0.0.1", gatewayTcpPort: 0, gatewayUdpPort: 0,
    channelTcpPort: 0, channelUdpPort: 0, guildTcpPort: 0, adminHttpPort: -1,
    sqlitePath: ":memory:", autoRegister: false, strictChannelHandoff: false,
  });
  try {
    const remote = new PlayerSession(1, "channel", "203.0.113.5", 0, () => {}, () => {});
    server.world.sessionsByUid.set(42, remote);
    expect(server.world.canClaimUdpUid(42, "203.0.113.5")).toBe(true); // same address
    expect(server.world.canClaimUdpUid(42, "198.51.100.7")).toBe(false); // spoofed address
    expect(server.world.canClaimUdpUid(7, "203.0.113.5")).toBe(false); // no live session

    // Loopback sessions (test fixtures) only accept loopback claims — an
    // external address can never claim a 127.0.0.1 session's UID.
    const local = new PlayerSession(2, "channel", "127.0.0.1", 0, () => {}, () => {});
    server.world.sessionsByUid.set(43, local);
    expect(server.world.canClaimUdpUid(43, "127.0.0.1")).toBe(true);
    expect(server.world.canClaimUdpUid(43, "::1")).toBe(true);
    expect(server.world.canClaimUdpUid(43, "198.51.100.7")).toBe(false);
  } finally {
    server.stop();
  }
});
