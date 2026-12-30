// Public access is explicitly enabled only on the private VPS, with a real
// Turnstile secret. Origin is not treated as authentication.
export const PUBLIC_ORIGIN = "https://kennejhow.github.io";
export const PUBLIC_HOSTNAME = "kennejhow.github.io";
export const PUBLIC_ACTION = "jreis_demo";
export const PUBLIC_PATH = "/api/public-demo";
export const DAILY_CAP_BRL = 0.60;

export function createPublicGate(env, staging, verifyFetch = fetch) {
  const secret = env.TURNSTILE_SECRET || "";
  if (!staging || env.PUBLIC_DEMO_ENABLED !== "true" || env.DEMO_MODE !== "generative"
    || env.AI_ENABLED !== "true" || secret.length < 20 || /^(?:1x|2x|3x)0{8}/.test(secret)) return null;
  return async function verify(token) {
    if (typeof token !== "string" || !token.trim() || token.length > 2048) return false;
    try {
      const response = await verifyFetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"},
        body:new URLSearchParams({secret,response:token}),
        signal:AbortSignal.timeout(5000), redirect:"error"
      });
      if (!response.ok) return false;
      const data = await response.json();
      return data.success === true && data.hostname === PUBLIC_HOSTNAME && data.action === PUBLIC_ACTION;
    } catch { return false; }
  };
}
