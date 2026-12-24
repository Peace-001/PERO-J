import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { validateNetwork } from "../src/validateNetwork.js";
import { extractAddresses } from "../src/index.js";

// ── helpers ────────────────────────────────────────────────────────────────────

let exitCode = null;
let exitMessage = null;

const originalExit = process.exit;
const originalError = console.error;

beforeEach(() => {
  exitCode = null;
  exitMessage = null;
  process.exit = (code) => {
    exitCode = code;
    throw new Error(`process.exit(${code})`);
  };
  console.error = (...args) => {
    exitMessage = args.join(" ");
  };
});

afterEach(() => {
  process.exit = originalExit;
  console.error = originalError;
});

// ── tests ──────────────────────────────────────────────────────────────────────

describe("validateNetwork()", () => {
  it("exits with code 1 when passphrase mismatches", async () => {
    process.env.NETWORK_PASSPHRASE = "Test SDF Network ; September 2015";
    const fakeRpc = { getNetwork: () => Promise.resolve({ passphrase: "Standalone Network ; February 2017" }) };

    let threw = false;
    try {
      await validateNetwork(fakeRpc);
    } catch (err) {
      threw = true;
    }
    assert.equal(threw, true);
    assert.equal(exitCode, 1);
  });

  it("does not exit when passphrase matches", async () => {
    process.env.NETWORK_PASSPHRASE = "Standalone Network ; February 2017";
    const fakeRpc = { getNetwork: () => Promise.resolve({ passphrase: "Standalone Network ; February 2017" }) };

    await validateNetwork(fakeRpc);
    assert.equal(exitCode, null);
  });

  it("exits with code 1 when RPC call fails", async () => {
    process.env.NETWORK_PASSPHRASE = "Standalone Network ; February 2017";
    const fakeRpc = { getNetwork: () => Promise.reject(new Error("connection refused")) };

    let threw = false;
    try {
      await validateNetwork(fakeRpc);
    } catch (err) {
      threw = true;
    }
    assert.equal(threw, true);
    assert.equal(exitCode, 1);
  });

  it("skips validation when NETWORK_PASSPHRASE is not set", async () => {
    delete process.env.NETWORK_PASSPHRASE;
    const fakeRpc = { getNetwork: () => Promise.resolve({ passphrase: "any-passphrase" }) };

    await validateNetwork(fakeRpc);
    assert.equal(exitCode, null);
  });
});

// ── extractAddresses tests ─────────────────────────────────────────────────────

// Known-good strkeys generated from deterministic inputs via @stellar/stellar-sdk.
const VALID_G = "GCS3KUY6EM7YIUSG6YG3G7LRA3CPL2NY5JA7WRHPKNFYVN4RBK6IIKQH";
const VALID_G2 = "GBMO4JEYOHRJZLD6IFNYTEU3ZC7P2H2VG5ECPDMC4O2IDLA67QIBBKJF";
const VALID_C = "CAAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQC526";
const VALID_C2 = "CABAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAFNSZ";
// 56-char strings with bad checksums — rejected by StrKey validation.
const INVALID_G = "GCS3KUY6EM7YIUSG6YG3G7LRA3CPL2NY5JA7WRHPKNFYVN4RBK6IIKQA";
const INVALID_C = "CAAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQCAIBAEAQC52A";

describe("extractAddresses()", () => {
  it("extracts G... account addresses from a flat array", () => {
    const result = extractAddresses([VALID_G, VALID_G2]);
    assert.deepEqual(result.sort(), [VALID_G, VALID_G2].sort());
  });

  it("extracts C... contract addresses from a flat array", () => {
    const result = extractAddresses([VALID_C, VALID_C2]);
    assert.deepEqual(result.sort(), [VALID_C, VALID_C2].sort());
  });

  it("extracts both G... and C... addresses together", () => {
    const result = extractAddresses([VALID_G, VALID_C]);
    assert.deepEqual(result.sort(), [VALID_G, VALID_C].sort());
  });

  it("ignores 56-char strings with invalid checksums", () => {
    const result = extractAddresses([INVALID_G, INVALID_C]);
    assert.deepEqual(result, []);
  });

  it("extracts addresses from deeply nested objects", () => {
    const nested = { a: { b: { c: { d: VALID_G } } } };
    const result = extractAddresses(nested);
    assert.deepEqual(result, [VALID_G]);
  });

  it("terminates cleanly when depth exceeds maxDepth (no RangeError)", () => {
    // Build an object nested 40 levels deep — beyond the default maxDepth of 32.
    let obj = { addr: VALID_G };
    for (let i = 0; i < 40; i++) {
      obj = { child: obj };
    }
    let result;
    assert.doesNotThrow(() => {
      result = extractAddresses(obj);
    });
    // The address is buried below depth 32, so it won't be found — but no throw.
    assert.ok(Array.isArray(result));
  });

  it("terminates cleanly on cyclic objects (no RangeError)", () => {
    const obj = { addr: VALID_G };
    obj.self = obj; // cycle
    let result;
    assert.doesNotThrow(() => {
      result = extractAddresses(obj);
    });
    assert.deepEqual(result, [VALID_G]);
  });

  it("terminates cleanly on cyclic arrays (no RangeError)", () => {
    const arr = [VALID_G];
    arr.push(arr); // cyclic reference
    let result;
    assert.doesNotThrow(() => {
      result = extractAddresses(arr);
    });
    assert.deepEqual(result, [VALID_G]);
  });

  it("excludes C... addresses when includeContracts is false", () => {
    const result = extractAddresses([VALID_G, VALID_C], new Set(), { includeContracts: false });
    assert.deepEqual(result, [VALID_G]);
  });

  it("deduplicates repeated addresses", () => {
    const result = extractAddresses([VALID_G, VALID_G, VALID_C, VALID_C]);
    assert.equal(result.filter((a) => a === VALID_G).length, 1);
    assert.equal(result.filter((a) => a === VALID_C).length, 1);
  });

  it("returns empty array for null input", () => {
    assert.deepEqual(extractAddresses(null), []);
  });

  it("returns empty array for undefined input", () => {
    assert.deepEqual(extractAddresses(undefined), []);
  });
});
