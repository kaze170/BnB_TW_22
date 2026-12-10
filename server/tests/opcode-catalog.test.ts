import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "bun:test";
import catalog from "../src/protocol/opcode-catalog.json";
import {
  CA_EXE_C2S_OPCODES,
  CA_EXE_S2C_OPCODES,
  MTUDP_OPCODE_CATALOG,
  SERVER_COMPAT_C2S_OPCODES,
} from "../src/protocol/opcodes.ts";

const root = resolve(import.meta.dir, "../..");
const linesByFile = new Map<string, string[]>();
function sourceLine(reference: string): string {
  const match = /^(server\/src\/.+\.ts):(\d+)$/.exec(reference);
  if (!match) throw new Error(`Invalid source reference: ${reference}`);
  const file = match[1]!;
  let lines = linesByFile.get(file);
  if (!lines) {
    lines = readFileSync(resolve(root, file), "utf8").split("\n");
    linesByFile.set(file, lines);
  }
  const line = lines[Number(match[2]) - 1];
  if (line === undefined) throw new Error(`Stale source reference: ${reference}`);
  return line;
}

describe("traceable opcode catalog", () => {
  test("enumerates the complete union without duplicates and keeps directions separate", () => {
    for (const list of [catalog.c2s, catalog.s2c, catalog.udpP2p, catalog.udpServerProbe]) {
      expect(new Set(list.map(e => e.opcode)).size).toBe(list.length);
      expect(list.map(e => e.opcode)).toEqual([...list.map(e => e.opcode)].sort((a, b) => a - b));
      expect(list.every(e => e.name.length > 0 && e.key.length > 0)).toBe(true);
    }
    expect(catalog.c2s.filter(e => e.inRegistry).map(e => e.opcode)).toEqual([...CA_EXE_C2S_OPCODES]);
    expect(catalog.c2s.filter(e => e.inCompatList).map(e => e.opcode)).toEqual([...SERVER_COMPAT_C2S_OPCODES]);
    expect(catalog.s2c.filter(e => e.inRegistry).map(e => e.opcode)).toEqual([...CA_EXE_S2C_OPCODES]);
    expect(catalog.udpP2p.map(e => e.opcode)).toEqual(MTUDP_OPCODE_CATALOG.map(e => e.udpOp));
    expect(catalog.udpServerProbe.map(e => e.opcode)).toEqual([2, 5]);
    expect(catalog.udpServerProbe[0]!.namespace).not.toBe(catalog.udpP2p[2]!.namespace);
    expect(catalog.c2s).toHaveLength(187);
    expect(catalog.s2c).toHaveLength(245);
  });

  test("spec header, TOC, and chapter table row counts stay in sync with the catalog", () => {
    const specLines = readFileSync(resolve(root, "BNB_TW_V22_SERVER_SPEC.md"), "utf8").split("\n");
    // Chapter 6 index rows (numeric opcodes + dynamic-parameter rows) between "### 6.1" and "### 6.2".
    const ch6Start = specLines.findIndex(l => l.startsWith("### 6.1"));
    const ch6End = specLines.findIndex((l, i) => i > ch6Start && l.startsWith("### 6.2"));
    expect(ch6Start).toBeGreaterThanOrEqual(0);
    expect(ch6End).toBeGreaterThan(ch6Start);
    const ch6Rows = specLines.slice(ch6Start, ch6End).filter(l => /^\| `/.test(l));
    // Chapter 7 index rows after "### 7.1" up to the next chapter.
    const ch7Start = specLines.findIndex(l => l.startsWith("### 7.1"));
    const ch7End = specLines.findIndex((l, i) => i > ch7Start && l.startsWith("## "));
    expect(ch7Start).toBeGreaterThanOrEqual(0);
    expect(ch7End).toBeGreaterThan(ch7Start);
    const ch7Rows = specLines.slice(ch7Start, ch7End).filter(l => /^\| `\d/.test(l));

    expect(ch6Rows).toHaveLength(186);
    expect(ch7Rows).toHaveLength(242);

    // TOC and chapter headings quote the row counts of their own tables.
    const toc6 = specLines.find(l => l.startsWith("6. [第六章"))!;
    const toc7 = specLines.find(l => l.startsWith("7. [第七章"))!;
    expect(toc6).toContain(`（${ch6Rows.length} 項索引`);
    expect(toc7).toContain(`（${ch7Rows.length} 項索引`);
    expect(specLines.find(l => l.startsWith("## 第七章"))!).toContain(`（${ch7Rows.length} 項）`);
    expect(specLines.find(l => l.startsWith("### 7.1"))!).toContain(`全部 ${ch7Rows.length} 項`);

    // Header inventory quotes catalog union lengths and the chapter-7 spec table size.
    const header = specLines.find(l => l.startsWith("> **規格範圍**"))!;
    expect(header).toContain(
      `${catalog.c2s.length - SERVER_COMPAT_C2S_OPCODES.length} 組 C->S、${SERVER_COMPAT_C2S_OPCODES.length} 組相容輔助（聯集 ${catalog.c2s.length}）`,
    );
    expect(header).toContain(
      `${catalog.s2c.length} 組 S->C（本規格第七章索引 ${ch7Rows.length} 項＋伺服器 handler 補列 ${catalog.s2c.length - ch7Rows.length}）`,
    );
    expect(header).toContain(`${catalog.udpP2p.length} 組 MTUDP`);
    expect(header).toContain(`${catalog.udpServerProbe.length} 組伺服器 UDP 探測`);

    // Union composition: chapter tables are subsets of the catalog; server-only additions are pinned.
    const specC2sOps = new Set<number>();
    for (const l of ch6Rows) {
      const m = /^\| `(\d+)`/.exec(l);
      if (m) specC2sOps.add(Number(m[1]));
    }
    const specS2cOps = new Set<number>();
    for (const l of ch7Rows) {
      const m = /^\| `(\d+)`/.exec(l);
      if (m) specS2cOps.add(Number(m[1]));
    }
    expect(catalog.c2s.filter(e => !specC2sOps.has(e.opcode)).map(e => e.opcode)).toEqual([15, 47, 124, 319]);
    expect(catalog.s2c.filter(e => !specS2cOps.has(e.opcode)).map(e => e.opcode)).toEqual([55, 131, 287]);
    expect(catalog.c2s.filter(e => specC2sOps.has(e.opcode)).length).toBe(specC2sOps.size);
    expect(catalog.s2c.filter(e => specS2cOps.has(e.opcode)).length).toBe(specS2cOps.size);
  });

  test("documentation line citations resolve to their intended anchors", () => {
    // Each citation fragment must exist in the citing file, and the cited line must
    // still contain the intended anchor keyword (guards against line-shift drift).
    const citations: Array<{
      file: string;
      fragment: string;
      target: string;
      line: number;
      keyword: string;
    }> = [
      { file: "server/README.md", fragment: "`:943`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 943, keyword: "sub_op == 5" },
      { file: "server/README.md", fragment: "`:935`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 935, keyword: "已檢視闖關元件在 150 分支" },
      { file: "server/README.md", fragment: "`:709`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 709, keyword: "| `118`" },
      { file: "server/README.md", fragment: "`:924`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 924, keyword: "0x004EA340" },
      { file: "server/README.md", fragment: "`:342-343`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 342, keyword: "已更正" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:943`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 943, keyword: "sub_op == 5" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:935`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 935, keyword: "已檢視闖關元件在 150 分支" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:705`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 705, keyword: "| `114`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:2602`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 2602, keyword: "C->S 114" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:1369`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 1369, keyword: "S->C 150" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:700`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 700, keyword: "| `109`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:695`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 695, keyword: "| `104`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:649-651`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 649, keyword: "| `34`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:742`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 742, keyword: "| `255`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:773`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 773, keyword: "| `301`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:1347`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 1347, keyword: "S->C 135" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:2608`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 2608, keyword: "C->S 108" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:2573`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 2573, keyword: "CAdminPopupDlg" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:2432`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 2432, keyword: "坐騎拾取" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:2628`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 2628, keyword: "測試涵蓋部分處理器" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:706`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 706, keyword: "| `115`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:709`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 709, keyword: "| `118`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:924`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 924, keyword: "0x004EA340" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:339`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 339, keyword: "計時量" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:624`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 624, keyword: "| `1`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:639`", target: "BNB_TW_V22_SERVER_SPEC.md", line: 639, keyword: "| `18`" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:21`", target: "server/README.md", line: 21, keyword: "opcode4 註冊已有 login-role 閘" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:418`", target: "server/tools/generate-opcode-catalog.py", line: 418, keyword: "五建構點同構" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:483`", target: "server/tools/generate-opcode-catalog.py", line: 483, keyword: "ctor3 空形" },
      { file: "AUDIT_INVENTORY.md", fragment: "`:3709`", target: "server/tests/server-e2e.test.ts", line: 3709, keyword: "Step C" },
    ];
    const cache = new Map<string, string[]>();
    const linesOf = (file: string) => {
      let ls = cache.get(file);
      if (!ls) {
        ls = readFileSync(resolve(root, file), "utf8").split("\n");
        cache.set(file, ls);
      }
      return ls;
    };
    for (const c of citations) {
      const citing = linesOf(c.file).join("\n");
      expect(citing).toContain(c.fragment);
      const targetLine = linesOf(c.target)[c.line - 1];
      expect(targetLine, `${c.target}:${c.line} for ${c.file} ${c.fragment}`).toContain(c.keyword);
    }
  });

  test("preserves documented disagreements instead of silently resolving them", () => {
    expect(catalog.s2c.filter(e => e.inSpec && !e.inRegistry).map(e => e.opcode)).toEqual([1, 53, 266]);
    expect(catalog.s2c.filter(e => e.inRegistry && !e.inSpec).map(e => e.opcode)).toEqual([55, 131, 287]);
    const c32 = catalog.c2s.find(e => e.opcode === 32)!;
    expect(c32.name).toContain("CEKeyDlg");
    expect(c32.knownDisagreement).toContain("尚非 EKey");
    expect(catalog.c2s.find(e => e.opcode === 117)!.serverCases).toHaveLength(2);
    expect(catalog.c2s.find(e => e.opcode === 6)!.clientAudit!.server).toContain("強制驗證 S→C 4 簽發的 session key");
    expect(catalog.c2s.find(e => e.opcode === 6)!.clientAudit!.server).toContain("作頻道選擇提示");
    expect(catalog.c2s.find(e => e.opcode === 104)!.knownDisagreement).toContain("停用");
    expect(catalog.c2s.find(e => e.opcode === 337)!.knownDisagreement).toContain("vipFlag");
    expect(catalog.c2s.find(e => e.opcode === 21)!.clientAudit!.server).toContain("仍未充分檢查");
    expect(catalog.c2s.find(e => e.opcode === 153)!.knownDisagreement).toContain("純解析");
    expect(catalog.c2s.find(e => e.opcode === 136)!.knownDisagreement).toContain("CNetSyncMan");
    expect(catalog.c2s.find(e => e.opcode === 137)!.knownDisagreement).toContain("115/116");
    expect(catalog.s2c.find(e => e.opcode === 153)!.knownDisagreement ?? "").not.toContain("未充分驗證");
    expect(catalog.c2s.find(e => e.opcode === 8)!.clientAudit!.wire).toContain("Crash_CA.dmp");
    expect(catalog.c2s.find(e => e.opcode === 10)!.clientAudit!.server).toContain("清單請求");
    expect(catalog.c2s.find(e => e.opcode === 12)!.clientAudit!.wire).toContain("5 個 str、2 個 u32");
    expect(catalog.c2s.find(e => e.opcode === 34)!.clientAudit!.server).toContain("不一致");
    expect(catalog.c2s.find(e => e.opcode === 38)!.clientAudit!.server).toContain("不驗證");
    expect(catalog.s2c.find(e => e.opcode === 243)!.knownDisagreement).toContain("日期");
    expect(catalog.c2s.find(e => e.opcode === 108)!.clientAudit!.wire).toContain("虛擬方法");
    expect(catalog.s2c.find(e => e.opcode === 107)!.knownDisagreement).toContain("練習");
    expect(catalog.c2s.find(e => e.opcode === 109)!.clientAudit!.wire).toContain("300");
    expect(catalog.c2s.find(e => e.opcode === 114)!.clientAudit!.wire).toContain("2 個 u8");
    expect(catalog.c2s.find(e => e.opcode === 114)!.knownDisagreement).toContain("結算");
    expect(catalog.c2s.find(e => e.opcode === 116)!.knownDisagreement).toContain("次序相反");
    expect(catalog.c2s.find(e => e.opcode === 117)!.clientAudit!.wire).toContain("8/9/10");
    expect(catalog.s2c.find(e => e.opcode === 150)!.knownDisagreement).toContain("逐筆 2 個 u8");
    expect(catalog.s2c.find(e => e.opcode === 137)!.knownDisagreement).toContain("才讀 u32");
    expect(catalog.s2c.find(e => e.opcode === 149)!.knownDisagreement).toContain("兔子分支");
    expect(catalog.notice).toContain("not verified");
  });

  test("spot-checked client evidence still contains the referenced packet constructors", () => {
    const client = readFileSync(resolve(root, "CA.exe.c"), "utf8");
    const body = (name: string, next: string) => {
      const start = client.indexOf(name);
      expect(start).toBeGreaterThanOrEqual(0);
      const end = client.indexOf(next, start + name.length);
      expect(end).toBeGreaterThan(start);
      return client.slice(start, end);
    };
    const login = body("void __thiscall sub_5D8BD8(", "//----- (005D8E12)");
    expect(login).toContain("possible_ctor_or_dtor_2(v17, 2, 2u)");
    const ekey = body("void __thiscall sub_55FB0B(", "//----- (0055");
    expect(ekey).toContain("possible_ctor_or_dtor_2(v10, 32)");
    const ekeyLogin = body("void __thiscall sub_561394(", "//----- (00561689)");
    expect(ekeyLogin).toContain("possible_ctor_or_dtor_1(v16, 33, 2u)");
    const realName = body("void __thiscall sub_493A3F(", "//----- (0049");
    expect(realName).toContain("n47 = 47");
    expect(realName).toContain("CSendPacket::sub_6956C0(v15, (int)v19)");
    expect(realName).toContain("CSendPacket::sub_6956C0(v15, (int)v20)");
  });

  test("every reviewed client callsite retains its marked source range and evidence anchors", () => {
    const clientLines = readFileSync(resolve(root, "CA.exe.c"), "utf8").split("\n");
    const reviewed = catalog.c2s.filter(entry => entry.clientAudit !== null);
    expect(reviewed.map(entry => entry.opcode)).toEqual([0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 20, 21, 27, 28, 29, 31, 32, 33, 34, 35, 36, 37, 38, 40, 44, 46, 47, 72, 100, 108, 109, 114, 115, 116, 117, 297, 298, 299, 300, 301]);
    for (const entry of reviewed) {
      const audit = entry.clientAudit!;
      expect(entry.nameBasis).toBe("client-decompiled-partial");
      expect(audit.scope).toBe("selected-client-callsites-only");
      expect(audit.wire.length).toBeGreaterThan(0);
      expect(audit.server.length).toBeGreaterThan(0);
      for (const source of audit.sources) {
        expect(source.path).toBe("CA.exe.c");
        expect(clientLines[source.startLine - 1]).toContain(source.address.slice(2));
        const text = clientLines.slice(source.startLine - 1, source.endLine).join("\n");
        for (const anchor of source.anchors) expect(text).toContain(anchor);
      }
    }
  });

  test("subcommand entries retain direction, selector, distinct values and source evidence", () => {
    const entries = catalog.subcommands;
    expect(entries).toHaveLength(140);
    const keys = entries.map(e => `${e.direction}:${e.opcode}:${e.selector}:${e.operator}:${e.value}`);
    expect(new Set(keys).size).toBe(keys.length);
    const values = (direction: string, opcode: number) =>
      entries.filter(e => e.direction === direction && e.opcode === opcode).map(e => e.value).sort((a, b) => a - b);
    expect(values("S2C", 107)).toEqual([0, 0, 1, 1]);
    expect(values("C2S", 109)).toEqual([0, 1]);
    expect(values("S2C", 137)).toEqual([0, 1, 2]);
    expect(values("C2S", 113)).toEqual(Array.from({length: 16}, (_, i) => i));
    expect(values("S2C", 144)).toEqual(Array.from({length: 16}, (_, i) => i));
    expect(values("C2S", 117)).toEqual([0, 1, 2, 8, 9, 10]);
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 117 && e.value === 2)!.selectorId).toBe("game-npc-event-u16-after-object");
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 117 && e.value === 0)!.observation).toContain("暫不處理");
    expect(values("C2S", 118)).toEqual([1, 2, 3, 4]);
    expect(values("C2S", 119)).toEqual([0, 1, 2, 3, 4]);
    expect(values("C2S", 146)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(values("C2S", 273)).toEqual([0, 1, 2, 4]);
    const s149 = (selector: string) => entries.filter(e => e.direction === "S2C" && e.opcode === 149 && e.selectorId === selector).map(e => e.value).sort((a,b) => a-b);
    expect(s149("game-component-type-u16")).toEqual([4, 14]);
    expect(s149("rabbit-script-subop")).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s149("stage-clear-object-state-byte-peek")).toEqual([0, 1, 2, 3, 4, 8, 9, 10]);
    expect(values("C2S", 100)).toEqual([0, 1, 2, 3, 5, 255]);
    expect(values("C2S", 298)).toEqual([0, 1]);
    expect(values("S2C", 126)).toEqual(Array.from({length: 18}, (_, i) => i + 1));
    expect(values("S2C", 127)).toEqual(Array.from({length: 18}, (_, i) => i + 1));
    expect(values("S2C", 242)).toEqual([10, 11, 12, 13, 14, 17]);
    expect(values("S2C", 243)).toEqual([15]);
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 100 && e.value === 5)!.observation).toContain("已設專屬分支");
    expect(entries.find(e => e.direction === "S2C" && e.opcode === 243 && e.value === 15)!.observation).toContain("u8 count");
    expect(entries.find(e => e.direction === "S2C" && e.opcode === 127 && e.value === 14)!.observation).toContain("重複扣稅");
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 72 && e.value === 2)!.operator).toBe("gte");
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 113 && e.value === 5)!.observation).toContain("不可視為對稱");
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 146 && e.value === 5)!.observation).toContain("席位 0..7");
    expect(entries.find(e => e.direction === "C2S" && e.opcode === 146 && e.value === 5)!.observation).toContain("剩餘毫秒」錯");
    for (const e of entries) {
      const parent = e.direction === "C2S" ? catalog.c2s : catalog.s2c;
      expect(parent.some(p => p.opcode === e.opcode)).toBe(true);
      expect(e.name.length).toBeGreaterThan(0);
      expect(e.evidence.length).toBeGreaterThan(0);
      for (const ref of e.evidence) {
        let lines = linesByFile.get(ref.path);
        if (!lines) {
          lines = readFileSync(resolve(root, ref.path), "utf8").split("\n");
          linesByFile.set(ref.path, lines);
        }
        expect(ref.startLine).toBeGreaterThan(0);
        expect(ref.endLine).toBeGreaterThanOrEqual(ref.startLine);
        expect(ref.endLine).toBeLessThanOrEqual(lines.length);
        if (ref.path === "CA.exe.c") expect(lines[ref.startLine - 1]).toContain(ref.scope);
        const block = lines.slice(ref.startLine - 1, ref.endLine).join("\n");
        for (const anchor of ref.anchors) expect(block).toContain(anchor);
      }
    }
  });

  test("static handler, builder and literal-writer references still point to the named code", () => {
    for (const entry of catalog.c2s) {
      for (const ref of entry.serverCases) {
        expect(sourceLine(ref)).toMatch(new RegExp(`\\bcase ${entry.opcode}:`));
      }
    }
    for (const entry of catalog.s2c) {
      for (const ref of entry.serverLiteralWriters) {
        expect(sourceLine(ref)).toMatch(new RegExp(`new PacketWriter\\(\\s*${entry.opcode}\\s*[,)]`));
      }
      for (const builder of entry.serverBuilders) {
        expect(sourceLine(builder.source)).toContain(`function ${builder.name}(`);
      }
    }
  });

  test("C->S 131 and Bula 138-142 catalog shapes track the corrected spec", () => {
    const expected = [
      "0x004F1525 / 0x004F17A1:[u8 cnt, cnt×[u8 itemTypeId, u8 colX, u8 rowY]]",
      "0x004E9C99:[u8 slotIdx, u8 cnt, cnt×[u8 x, u8 y]]",
      "0x004FAF56:[u8 slotIdx, u8 cnt, cnt×[u8 x, u8 y], u8 bonusDropCnt, bonusDropCnt×[u8 itemType, u8 rowY, u8 colX]]",
      "0x004FB764:[u8(0)]",
      "0x0058585E:[u8 itemType, u8 rowY, u8 colX]（魂／蛋掉落回報）；另有拾取形 [u8 slotIdx, u8 cellIdx, u8 itemTypeId]",
      "0x004E8A8A:[u8 slotIdx, u8 mountItemTypeId, u8 dstRowY, u8 dstColX]",
    ];
    expect([131, 138, 139, 140, 141, 142].map(op => catalog.c2s.find(e => e.opcode === op)!.specSenderAndShape)).toEqual(expected);
  });
});

describe("audit inventory citation guard", () => {
  const report = readFileSync(resolve(root, "AUDIT_INVENTORY.md"), "utf8");
  const citationPath: Record<string, string> = {
    README: "server/README.md",
    spec: "BNB_TW_V22_SERVER_SPEC.md",
    "world-state": "server/src/models/world-state.ts",
    "game-handler": "server/src/handlers/game-handler.ts",
    "auth-handler": "server/src/handlers/auth-handler.ts",
    "strict-channel-handoff": "server/src/protocol/strict-channel-handoff.ts",
    "channel-handoff": "server/src/protocol/channel-handoff.ts",
    server: "server/src/server.ts",
    config: "server/src/config.ts",
    database: "server/src/db/database.ts",
    cipher: "server/src/crypto/cipher.ts",
    "opcode-catalog": "server/src/protocol/opcode-catalog.json",
    "generate-opcode-catalog": "server/tools/generate-opcode-catalog.py",
    "opcode-catalog.test": "server/tests/opcode-catalog.test.ts",
    "udp-server": "server/src/net/udp-server.ts",
    "admin-handler": "server/src/admin/admin-handler.ts",
    types: "server/src/models/types.ts",
    "packet-io": "server/src/crypto/packet-io.ts",
    "packet-router": "server/src/handlers/packet-router.ts",
    "room-handler": "server/src/handlers/room-handler.ts",
    "lobby-handler": "server/src/handlers/lobby-handler.ts",
    "shop-social": "server/src/handlers/shop-social-handler.ts",
  };
  const keys = Object.keys(citationPath).sort((a, b) => b.length - a.length);
  const citationPattern = new RegExp(
    "`?(?:server/)?(" +
      keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") +
      ")(?:\\.ts|\\.md|\\.py|\\.json)?`?\\s*[:：]\\s*(\\d{1,5})(?:\\s*[-–]\\s*(\\d{1,5}))?",
    "g",
  );
  const lineCache = new Map<string, string[]>();
  function inventoryLine(fileKey: string, lineNo: number): string {
    const path = citationPath[fileKey]!;
    let lines = lineCache.get(path);
    if (!lines) {
      lines = readFileSync(resolve(root, path), "utf8").split("\n");
      lineCache.set(path, lines);
    }
    const line = lines[lineNo - 1];
    if (line === undefined) throw new Error(`Stale inventory citation: ${fileKey}:${lineNo}`);
    return line;
  }

  test("every file:line citation in AUDIT_INVENTORY.md resolves to an existing line", () => {
    let matched = 0;
    citationPattern.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = citationPattern.exec(report)) !== null) {
      const fileKey = m[1]!;
      const start = Number(m[2]);
      const end = m[3] === undefined ? start : Number(m[3]);
      expect(citationPath[fileKey]).toBeDefined();
      inventoryLine(fileKey, start);
      if (end !== start) inventoryLine(fileKey, end);
      matched += 1;
    }
    // Guard against the extraction pattern rotting silently.
    expect(matched).toBeGreaterThanOrEqual(50);
  });

  test("critical inventory citations pin their content", () => {
    expect(inventoryLine("world-state", 385)).toContain("verifySessionToken");
    expect(inventoryLine("world-state", 197)).toContain("DEFAULT_CUSTOM_FUSE_MS");
    expect(inventoryLine("world-state", 966)).toContain("Soft destructible brick");
    expect(inventoryLine("spec", 835)).toContain("LOGIN_*");
    expect(inventoryLine("spec", 835)).toContain("opcode4");
    expect(inventoryLine("spec", 78)).toContain("0x00668E80");
    expect(inventoryLine("spec", 2473)).toContain("S->C 155");
    expect(inventoryLine("README", 24)).toContain("scrypt");
    expect(inventoryLine("README", 74)).toContain("rngSeed");
    expect(inventoryLine("README", 74)).toContain("未證");
    expect(inventoryLine("spec", 932)).toContain("不支持");
    expect(inventoryLine("auth-handler", 1040)).toContain('session.role !== "login"');
    expect(inventoryLine("auth-handler", 1059)).toContain("if (!password)");
    expect(inventoryLine("database", 590)).toContain("!password");
    expect(inventoryLine("game-handler", 134)).toContain("shieldUntilMs");
  });
});
