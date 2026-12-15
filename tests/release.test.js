import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { release } from "../release.js";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const p = {
  version: 1,
  decision: "release",
  attorney: "Eleanor Vance",
  title: "Matter",
  draft: "Motion",
  claims: [
    {
      checked: true,
      text: "Claim",
      source: "Exhibit A",
      pin: "p.1",
      quote: "The passage",
    },
  ],
};
const signed = (data) => {
  const packet = JSON.stringify(data);
  return {
    packet,
    signature: sign(null, Buffer.from(packet), privateKey).toString("base64"),
  };
};
test("only the signed reviewed version can leave review", () => {
  const data = signed(p);
  assert.equal(release(data, publicKey)[0], 200);
  assert.equal(
    release({ ...data, packet: data.packet + " " }, publicKey)[0],
    403,
  );
  assert.equal(release(data, null)[0], 503);
  assert.equal(
    release(signed({ ...p, attorney: "Another lawyer" }), publicKey)[0],
    422,
  );
  assert.equal(
    release(
      signed({ ...p, claims: [{ ...p.claims[0], checked: false }] }),
      publicKey,
    )[0],
    422,
  );
});
