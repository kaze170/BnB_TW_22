import { expect } from "bun:test";
import { newC2SPacket, type SimulatedBnbClient } from "../src/net/client-simulator.ts";

let nextBarrierTag = 0xf0000000;

/**
 * Flush all earlier client-to-server work on this TCP connection by waiting
 * for an in-order C->S 14 / S->C 18 heartbeat response. This avoids using a
 * short silence timeout as proof that a packet was ignored.
 */
export async function waitForServerPacketBarrier(client: SimulatedBnbClient): Promise<void> {
  const tag = nextBarrierTag++ >>> 0;
  client.send(newC2SPacket(14).writeU32(tag).writeU32(0));
  for (;;) {
    const response = await client.waitForOpcode(18);
    if (response.readU32() === tag) return;
  }
}

/** Assert the opcode was not emitted before the server processed a later heartbeat. */
export async function expectNoOpcodeAfterServerBarrier(
  client: SimulatedBnbClient,
  opcode: number,
): Promise<void> {
  await waitForServerPacketBarrier(client);
  expect(client.hasOpcode(opcode)).toBe(false);
}

/** Assert an initial handoff was rejected by observing the peer close, not a timer window. */
export async function expectNoOpcodeBeforePeerClose(
  client: SimulatedBnbClient,
  opcode: number,
): Promise<void> {
  await client.waitForClose();
  expect(client.hasOpcode(opcode)).toBe(false);
}

/** Wait for an observable server-side state transition with a generous guard. */
export async function waitForCondition(
  predicate: () => boolean,
  description: string,
  timeoutMs = 4000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error(`Timed out waiting for ${description}`);
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
  }
}
