import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, test } from "bun:test";
import { createDefaultConfig, isLoopbackAddress, localConnectHostForBind, SERVER_DEFAULTS, validatePort, validatePublicIpv4 } from "../src/config.ts";
import { buildDefaultMultisvrSsdBytes, parseMultisvrSsdBytes } from "../src/crypto/multisvr-builder.ts";

describe("server configuration", () => {
  test("documented defaults and isolated channel copies", () => {
    const a = createDefaultConfig({}, {});
    const b = createDefaultConfig({}, {});
    expect(a.bindHost).toBe(SERVER_DEFAULTS.bindHost);
    expect(a.publicIp).toBe(SERVER_DEFAULTS.publicIp);
    expect(a.udpDatagramMode).toBe("compat");
    expect(a.strictChannelHandoff).toBe(false);
    expect(a.traceTcpPackets).toBe(false);
    expect([a.gatewayTcpPort, a.gatewayUdpPort, a.channelTcpPort, a.channelUdpPort, a.guildTcpPort, a.adminHttpPort])
      .toEqual([3838, 3839, 3840, 3841, 3850, -1]);
    a.channels[0]!.name = "changed";
    expect(b.channels[0]!.name).not.toBe("changed");
  });

  test("loopback deployment hints cover common IPv4, IPv6, and localhost forms", () => {
    for (const address of [
      "127.0.0.1", "127.255.0.1", "localhost", "LOCALHOST.", "game.localhost",
      "::1", "0:0:0:0:0:0:0:1", "[::1]", "::1%lo0",
      "::ffff:127.0.0.1", "::ffff:7f00:1", "0:0:0:0:0:ffff:7f00:1",
    ]) {
      expect(isLoopbackAddress(address)).toBe(true);
    }
    for (const address of ["0.0.0.0", "192.168.1.4", "example.com", "::2", "::ffff:0808:0808"]) {
      expect(isLoopbackAddress(address)).toBe(false);
    }
  });

  test("local simulator connections respect the server bind interface", () => {
    expect(localConnectHostForBind("0.0.0.0")).toBe("127.0.0.1");
    expect(localConnectHostForBind("::")).toBe("::1");
    expect(localConnectHostForBind("0:0:0:0:0:0:0:0")).toBe("::1");
    expect(localConnectHostForBind("192.0.2.4")).toBe("192.0.2.4");
    expect(localConnectHostForBind("2001:db8::4")).toBe("2001:db8::4");
    expect(localConnectHostForBind("localhost")).toBe("localhost");
  });

  test("overrides take priority, UDP derives from TCP unless specified, zero means ephemeral", () => {
    const config = createDefaultConfig({ gatewayTcpPort: 0, publicIp: "192.0.2.1", autoRegister: false }, {
      BNB_PUBLIC_IP: "bad value is ignored when overridden",
      BNB_GATEWAY_PORT: "invalid but overridden",
      BNB_CHANNEL_PORT: "5000",
      BNB_CHANNEL_UDP_PORT: "6000",
      BNB_BIND_HOST: "127.0.0.1",
      BNB_ADMIN_PORT: "-1",
      BNB_AUTO_REGISTER: "1",
      BNB_STRICT_PE_CRC: "true",
      BNB_STRICT_CHANNEL_HANDOFF: "1",
      BNB_SQLITE_PATH: ":memory:",
      BNB_CLIENT_ROOT_DIR: ".",
    });
    expect([config.gatewayTcpPort, config.gatewayUdpPort, config.channelTcpPort, config.channelUdpPort]).toEqual([0, 0, 5000, 6000]);
    expect(config.bindHost).toBe("127.0.0.1");
    expect(config.publicIp).toBe("192.0.2.1");
    expect(config.adminHttpPort).toBe(-1);
    expect(config.sqlitePath).toBe(":memory:");
    expect(config.clientRootDir).toBe(resolve("."));
    expect(config.autoRegister).toBe(false);
    expect(config.strictPeCrc).toBe(true);
    expect(config.strictChannelHandoff).toBe(true);
    expect(createDefaultConfig({ strictChannelHandoff: false }, { BNB_STRICT_CHANNEL_HANDOFF: "invalid" }).strictChannelHandoff).toBe(false);
    expect(createDefaultConfig({}, { BNB_ADMIN_PORT: "8080" }).adminHttpPort).toBe(8080);
    expect(createDefaultConfig({ adminHttpPort: -1 }, { BNB_ADMIN_PORT: "8080" }).adminHttpPort).toBe(-1);
    expect(createDefaultConfig({}, { BNB_GATEWAY_PORT: "5000" }).gatewayUdpPort).toBe(5001);
    expect(createDefaultConfig({}, { BNB_GATEWAY_PORT: "65535", BNB_GATEWAY_UDP_PORT: "0" }).gatewayUdpPort).toBe(0);
    expect(createDefaultConfig({}, { BNB_TRACE_TCP: "1" }).traceTcpPackets).toBe(true);
    expect(createDefaultConfig({}, { BNB_TRACE_TCP: "0" }).traceTcpPackets).toBe(false);
    expect(createDefaultConfig({ traceTcpPackets: true }, { BNB_TRACE_TCP: "invalid" }).traceTcpPackets).toBe(true);
  });

  test("UDP datagram mode reads environment, validates, and respects overrides", () => {
    expect(createDefaultConfig({}, { BNB_UDP_DATAGRAM_MODE: "frame-only" }).udpDatagramMode).toBe("frame-only");
    expect(createDefaultConfig({ udpDatagramMode: "compat" }, { BNB_UDP_DATAGRAM_MODE: "invalid" }).udpDatagramMode).toBe("compat");
    expect(createDefaultConfig({ udpDatagramMode: "frame-only" }, { BNB_UDP_DATAGRAM_MODE: "compat" }).udpDatagramMode).toBe("frame-only");
    for (const value of ["", "strict", "FRAME-ONLY", "frame-only "]) {
      expect(() => createDefaultConfig({}, { BNB_UDP_DATAGRAM_MODE: value })).toThrow("udpDatagramMode");
    }
    expect(() => createDefaultConfig({ udpDatagramMode: "bad" as never }, {})).toThrow("udpDatagramMode");
  });

  test("bad configuration fails early instead of silently wrapping values", () => {
    for (const value of ["", "abc", "3.5", "65536", "-1", " 123"]) {
      expect(() => createDefaultConfig({}, { BNB_GATEWAY_PORT: value })).toThrow();
    }
    expect(() => createDefaultConfig({}, { BNB_GATEWAY_PORT: "65535" })).toThrow("gatewayUdpPort");
    for (const ip of ["localhost", "::1", "256.1.2.3", "127.0.0.1x", ""]) expect(() => validatePublicIpv4(ip)).toThrow();
    expect(validatePublicIpv4("203.0.113.9")).toBe("203.0.113.9");
    for (const value of [0, -1, 65536, NaN, 1.5]) expect(() => validatePort(value, "endpoint")).toThrow();
    expect(validatePort(65535, "endpoint")).toBe(65535);
    expect(() => createDefaultConfig({}, { BNB_ADMIN_PORT: "-2" })).toThrow();
    expect(() => createDefaultConfig({}, { BNB_AUTO_REGISTER: "maybe" })).toThrow();
    expect(() => createDefaultConfig({}, { BNB_STRICT_CHANNEL_HANDOFF: "maybe" })).toThrow();
    expect(() => createDefaultConfig({}, { BNB_TRACE_TCP: "maybe" })).toThrow();
    expect(() => createDefaultConfig({}, { BNB_BIND_HOST: " " })).toThrow();
  });

  test("SSD CLI uses configured gateway port, legacy alias and explicit arguments in precedence order", () => {
    const dir = mkdtempSync(join(tmpdir(), "bnb-config-test-"));
    try {
      const script = resolve(import.meta.dir, "../tools/gen-multisvr-ssd.ts");
      const cases = [
        { args: [], env: { BNB_GATEWAY_PORT: "5500", BNB_PUBLIC_IP: "192.0.2.10" }, expected: { ip: "192.0.2.10", port: 5500 } },
        { args: [], env: { BNB_GATEWAY_PORT: "5500", BNB_LOGIN_TCP_PORT: "5600", BNB_PUBLIC_IP: "192.0.2.10" }, expected: { ip: "192.0.2.10", port: 5600 } },
        { args: ["198.51.100.5", "5700"], env: { BNB_GATEWAY_PORT: "invalid", BNB_LOGIN_TCP_PORT: "5600", BNB_PUBLIC_IP: "invalid" }, expected: { ip: "198.51.100.5", port: 5700 } },
      ];
      for (const [i, c] of cases.entries()) {
        const out = join(dir, `out-${i}.ssd`);
        const result = Bun.spawnSync([process.execPath, script, ...c.args], {
          env: { PATH: process.env.PATH, HOME: process.env.HOME, ...c.env, BNB_MULTISVR_OUTPUT_PATH: out },
          stdout: "pipe", stderr: "pipe",
        });
        expect(result.exitCode).toBe(0);
        expect(parseMultisvrSsdBytes(new Uint8Array(readFileSync(out)))[0]!.endpoints[0]).toEqual(c.expected);
        expect([...readFileSync(out)]).toEqual([...buildDefaultMultisvrSsdBytes(c.expected.ip, c.expected.port)]);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
