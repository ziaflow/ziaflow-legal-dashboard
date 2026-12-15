import { verify } from "node:crypto";
export function release({ packet, signature }, key) {
  if (!key)
    return [
      503,
      {
        message:
          "Release locked: the responsible attorney’s public verification key has not been configured.",
      },
    ];
  if (
    typeof packet !== "string" ||
    typeof signature !== "string" ||
    signature.length > 2048
  )
    return [400, { message: "Invalid review packet." }];
  try {
    if (
      !verify(null, Buffer.from(packet), key, Buffer.from(signature, "base64"))
    )
      return [
        403,
        {
          message:
            "Signature does not match this draft and its assigned attorney.",
        },
      ];
    const p = JSON.parse(packet);
    if (
      p.attorney !== "Eleanor Vance" ||
      p.decision !== "release" ||
      p.version !== 1 ||
      !Array.isArray(p.claims) ||
      !p.claims.length ||
      !p.claims.every(
        (c) =>
          c.checked === true &&
          [c.text, c.source, c.pin, c.quote].every(
            (s) => typeof s === "string" && s.trim(),
          ),
      )
    )
      return [
        422,
        { message: "The packet is incomplete or contains unchecked claims." },
      ];
    return [
      200,
      {
        draft:
          `${p.draft}\n${p.title}\nReleased by ${p.attorney}\n\n` +
          p.claims
            .map((c) => `${c.text}\n[${c.source}, ${c.pin}]`)
            .join("\n\n"),
      },
    ];
  } catch {
    return [
      403,
      { message: "The signature or review packet could not be verified." },
    ];
  }
}
