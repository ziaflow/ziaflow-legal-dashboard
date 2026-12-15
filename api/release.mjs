import { release } from "../release.js";
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  if (
    !req.body ||
    typeof req.body !== "object" ||
    typeof req.body.packet !== "string" ||
    Buffer.byteLength(req.body.packet) > 250000
  )
    return res.status(400).json({ message: "Invalid review packet." });
  const [status, result] = release(
    req.body,
    process.env.ELEANOR_VANCE_RELEASE_PUBLIC_KEY,
  );
  return res.status(status).json(result);
}
