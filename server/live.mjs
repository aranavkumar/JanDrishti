export function liveToken(env) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    const fail = (status, message) => { res.statusCode = status; res.end(JSON.stringify({ error: message })); };
    if (req.method !== "POST") return fail(405, "Use POST.");
    if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress) ||
      !["http://" + req.headers.host, "https://" + req.headers.host].includes(req.headers.origin)) return fail(403, "Start the call from the local JanDrishti app.");
    const key = env.GEMINI_CALL_API_KEY || env.GEMINI_API_KEY;
    if (!key) return fail(503, "Set the voice API key and restart the server.");
    try {
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
        method: "POST", signal: AbortSignal.timeout(12000),
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ uses: 1, expireTime: new Date(Date.now()+15*60000).toISOString(), newSessionExpireTime: new Date(Date.now()+60000).toISOString() })
      });
      if (!response.ok) return fail(502, "Call Agent access was declined (" + response.status + "). Check key access and quota.");
      const {name} = await response.json();
      if (!name) return fail(502, "Call Agent received no session token.");
      res.end(JSON.stringify({ token: name, model: env.GEMINI_LIVE_MODEL || "gemini-2.5-flash-native-audio-preview-12-2025" }));
    } catch { fail(502, "Could not reach the call service. Check your connection and retry."); }
  };
}
