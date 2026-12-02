import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import { AccessToken } from "livekit-server-sdk";

const app = express();
app.set("trust proxy", 1);
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10kb" }));

app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

const {
  LIVEKIT_API_KEY,
  LIVEKIT_API_SECRET,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  PORT = 10000
} = process.env;

const missing = [
  ["LIVEKIT_API_KEY", LIVEKIT_API_KEY],
  ["LIVEKIT_API_SECRET", LIVEKIT_API_SECRET],
  ["SUPABASE_URL", SUPABASE_URL],
  ["SUPABASE_ANON_KEY", SUPABASE_ANON_KEY]
].filter(([, value]) => !value);

if (missing.length) {
  console.error("Missing required environment variables:", missing.map(([key]) => key).join(", "));
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

app.get("/", (_req, res) => {
  res.type("text").send("Gatherly voice token server is running.");
});

app.post("/api/livekit-token", async (req, res) => {
  try {
    const authorization = req.get("authorization") || "";
    const accessToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!accessToken) {
      return res.status(401).json({ error: "Sign in to Gatherly first." });
    }

    const { data, error } = await supabase.auth.getUser(accessToken);
    if (error || !data?.user) {
      return res.status(401).json({ error: "Your sign-in session is invalid. Please sign in again." });
    }

    const { room, identity, name } = req.body || {};
    if (
      typeof room !== "string" || !/^[-a-zA-Z0-9_]{1,120}$/.test(room) ||
      typeof identity !== "string" || identity !== data.user.id ||
      typeof name !== "string" || name.length > 80
    ) {
      return res.status(400).json({ error: "Invalid room or user details." });
    }

    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: data.user.id,
      name: name.trim().slice(0, 80) || "Gatherly user",
      ttl: "10m"
    });

    token.addGrant({
      roomJoin: true,
      room,
      canPublish: true,
      canSubscribe: true
    });

    return res.json({ token: await token.toJwt() });
  } catch (error) {
    console.error("Token creation failed:", error);
    return res.status(500).json({ error: "Could not create a voice token." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Gatherly token server listening on port ${PORT}`);
});
