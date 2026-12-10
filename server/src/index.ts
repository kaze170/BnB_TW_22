import { isLoopbackAddress } from "./config.ts";
import { BnbTwV22Server } from "./server.ts";

const server = new BnbTwV22Server();
await server.start();

console.log("=============================================================");
console.log("  台灣爆爆王 BnB Taiwan v22 Playable Server (CA.exe CNation=8)");
console.log("=============================================================");
console.log(
  `  Login  TCP : ${server.config.bindHost}:${server.config.gatewayTcpPort}  | MTUDP: :${server.config.gatewayUdpPort}`,
);
console.log(
  `  Channel TCP: ${server.config.bindHost}:${server.config.channelTcpPort}  | MTUDP: :${server.config.channelUdpPort}`,
);
console.log(
  `  Advertised : ${server.config.publicIp} (S->C 7 channel redirect to TCP :${server.config.channelTcpPort})`,
);
if (isLoopbackAddress(server.config.publicIp) || isLoopbackAddress(server.config.bindHost)) {
  console.warn(
    `  WARNING: a loopback address is configured. This works only when CA.exe runs on this same computer; remote clients need a reachable BNB_PUBLIC_IP and non-loopback BNB_BIND_HOST, plus firewall/NAT access to TCP ${server.config.gatewayTcpPort} and ${server.config.channelTcpPort}.`,
  );
}
if (server.config.traceTcpPackets) {
  console.log("  TCP Trace : enabled (session/role/peer/opcode/length/counts only; no packet payloads or credentials)");
}
console.log(`  UDP policy : ${server.config.udpDatagramMode} (not authentication)`);
console.log(`  Shop   TCP : ${server.config.bindHost}:${server.config.guildTcpPort}`);
console.log(
  server.httpServer
    ? `  Admin HTTP : http://${server.config.bindHost}:${server.config.adminHttpPort}`
    : "  Admin HTTP : disabled",
);
if (server.httpServer) {
  console.warn("  WARNING: Admin HTTP has no authentication and permits cross-origin access; isolate it.");
}
console.log(
  `  Assets     : ${server.assets.maps.length} maps, ${server.assets.bombers.length} bombers, ${server.assets.mounts.length} mounts, ${server.assets.fieldItems.length} field items`,
);
console.log("=============================================================");

const shutdown = () => {
  console.log("\n[BnB TW v22] Shutting down server...");
  server.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
