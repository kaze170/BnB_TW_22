import { describe, expect, test } from "bun:test";
import { GameDatabase } from "../src/db/database.ts";

function legacyHash(pw: string): string {
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update("BnB_TW_V22_Salt:" + pw);
  return hasher.digest("hex");
}

function readHash(db: GameDatabase, loginId: string): string {
  const row = db.db
    .query("SELECT password_hash AS h FROM accounts WHERE login_id = ?")
    .get(loginId) as { h: string };
  return row.h;
}

function insertLegacyRow(db: GameDatabase, loginId: string, storedHash: string): void {
  db.db
    .prepare(
      `INSERT INTO accounts (login_id, nickname, password_hash, sex, level, grade, exp, lucci, cash, bonus_pt)
       VALUES (?, ?, ?, 0, 5, 3, 1200, 88000, 15000, 2000)`,
    )
    .run(loginId, loginId, storedHash);
}

describe("password storage", () => {
  test("new accounts use per-account salt scrypt, not the legacy global salt", () => {
    const db = new GameDatabase(":memory:");
    try {
      const a = db.registerNewAccount("scrypt-a", "same-pw").account!;
      const b = db.registerNewAccount("scrypt-b", "same-pw").account!;
      const hashA = readHash(db, "scrypt-a");
      const hashB = readHash(db, "scrypt-b");
      expect(hashA.startsWith("scrypt$8192$8$1$")).toBe(true);
      expect(hashA).not.toMatch(/^[0-9a-f]{64}$/); // never the legacy bare hex
      expect(hashA).not.toBe(hashB); // per-account salt: same password, different rows
      expect(hashA.split("$")[4]).toHaveLength(32); // 16-byte salt in hex
      expect(hashA.split("$")[5]).toHaveLength(64); // 32-byte derived key in hex
      expect(db.authenticateOrAutoCreate("scrypt-a", "same-pw", false).status).toBe(0);
      expect(db.authenticateOrAutoCreate("scrypt-a", "wrong-pw", false).status).toBe(1);
    } finally {
      db.close();
    }
  });

  test("legacy global-salt SHA-256 rows verify and upgrade on first successful login", () => {
    const db = new GameDatabase(":memory:");
    try {
      const pw = "legacy-pw";
      insertLegacyRow(db, "legacy-user", legacyHash(pw));
      expect(readHash(db, "legacy-user")).toBe(legacyHash(pw));

      // Wrong password: rejected and the legacy row is left untouched.
      expect(db.authenticateOrAutoCreate("legacy-user", "wrong", false).status).toBe(1);
      expect(readHash(db, "legacy-user")).toBe(legacyHash(pw));

      // Correct password: accepted and transparently re-hashed to scrypt.
      expect(db.authenticateOrAutoCreate("legacy-user", pw, false).status).toBe(0);
      const upgraded = readHash(db, "legacy-user");
      expect(upgraded.startsWith("scrypt$8192$8$1$")).toBe(true);
      expect(upgraded).not.toBe(legacyHash(pw));

      // After the upgrade both the new and old password checks behave.
      expect(db.authenticateOrAutoCreate("legacy-user", pw, false).status).toBe(0);
      expect(db.authenticateOrAutoCreate("legacy-user", "wrong", false).status).toBe(1);
    } finally {
      db.close();
    }
  });

  test("auto-create writes scrypt hashes; disabled auto-register and empty ids fail closed", () => {
    const db = new GameDatabase(":memory:");
    try {
      const created = db.authenticateOrAutoCreate("auto-pw", "secret", true);
      expect(created.status).toBe(0);
      expect(readHash(db, "auto-pw").startsWith("scrypt$8192$8$1$")).toBe(true);

      expect(db.authenticateOrAutoCreate("auto-pw-off", "secret", false).status).toBe(2);
      expect(db.getAccountByLoginId("auto-pw-off")).toBeNull();
      expect(db.authenticateOrAutoCreate("   ", "secret", true).status).toBe(2);
      expect(db.authenticateOrAutoCreate("auto-pw", "secret", false).status).toBe(0);
    } finally {
      db.close();
    }
  });

  test("password change rehashes to scrypt and invalidates the old password", () => {
    const db = new GameDatabase(":memory:");
    try {
      db.registerNewAccount("chg-user", "old-pw");
      expect(readHash(db, "chg-user").startsWith("scrypt$")).toBe(true);

      expect(db.updateAccountPassword("chg-user", "new-pw")).toBe(true);
      expect(readHash(db, "chg-user").startsWith("scrypt$8192$8$1$")).toBe(true);
      expect(db.authenticateOrAutoCreate("chg-user", "old-pw", false).status).toBe(1);
      expect(db.authenticateOrAutoCreate("chg-user", "new-pw", false).status).toBe(0);

      expect(db.updateAccountPassword("missing-user", "x")).toBe(false);
      expect(db.updateAccountPassword("chg-user", "")).toBe(false);
      expect(db.authenticateOrAutoCreate("chg-user", "new-pw", false).status).toBe(0);
    } finally {
      db.close();
    }
  });

  test("register rejects empty passwords (C17 closed: no default password)", () => {
    const db = new GameDatabase(":memory:");
    try {
      expect(db.registerNewAccount("def-pw", "").status).toBe(2);
      expect(db.getAccountByLoginId("def-pw")).toBeNull();
      expect(db.registerNewAccount("def-pw2", "real-pw").status).toBe(0);
    } finally {
      db.close();
    }
  });

  test("active ban short-circuits before password verification", () => {
    const db = new GameDatabase(":memory:");
    try {
      insertLegacyRow(db, "banned-pw", legacyHash("any"));
      db.db
        .prepare("UPDATE accounts SET banned_until = ? WHERE login_id = ?")
        .run(Math.floor(Date.now() / 1000) + 3600, "banned-pw");
      expect(db.authenticateOrAutoCreate("banned-pw", "wrong", false).status).toBe(4);
      expect(readHash(db, "banned-pw")).toBe(legacyHash("any")); // no upgrade on banned
    } finally {
      db.close();
    }
  });

  test("auto-account creation rejects an empty password", () => {
    const db = new GameDatabase(":memory:");
    try {
      const created = db.authenticateOrAutoCreate("empty-pw", "", true);
      expect(created.status).not.toBe(0);
      expect(created.account).toBeUndefined();
      expect(db.getAccountByLoginId("empty-pw")).toBeNull();

      // Non-empty auto-registration still works, and the rejected empty
      // attempt must not have minted a wide-open row behind it.
      const ok = db.authenticateOrAutoCreate("empty-pw", "real-pw", true);
      expect(ok.status).toBe(0);
      expect(db.authenticateOrAutoCreate("empty-pw", "real-pw", false).status).toBe(0);
      expect(db.authenticateOrAutoCreate("empty-pw", "", false).status).toBe(1);
    } finally {
      db.close();
    }
  });

  test("tampered or foreign password_hash formats fail closed", () => {
    const db = new GameDatabase(":memory:");
    try {
      insertLegacyRow(db, "foreign-a", "not-a-hash");
      expect(db.authenticateOrAutoCreate("foreign-a", "anything", false).status).toBe(1);

      // Well-formed scrypt wrapper but with out-of-bounds parameters.
      insertLegacyRow(db, "foreign-b", "scrypt$999999$8$1$" + "aa".repeat(16) + "$" + "bb".repeat(32));
      expect(db.authenticateOrAutoCreate("foreign-b", "anything", false).status).toBe(1);

      // Valid shape but the salt/hash lengths are wrong.
      insertLegacyRow(db, "foreign-c", "scrypt$8192$8$1$" + "aa".repeat(8) + "$" + "bb".repeat(32));
      expect(db.authenticateOrAutoCreate("foreign-c", "anything", false).status).toBe(1);
    } finally {
      db.close();
    }
  });
});
