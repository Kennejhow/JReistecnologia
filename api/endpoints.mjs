// The only additional cleartext route is the fixed internal Docker service in this private VPS project.
export function validWebhookUrl(endpoint, isAI, privateStaging) {
  try {
    const url = new URL(endpoint);
    if (url.username || url.password || (isAI && url.pathname !== "/webhook/jreis-demo-luna")) return false;
    if (url.protocol === "https:") return true;
    if (url.protocol !== "http:") return false;
    if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return true;
    return Boolean(privateStaging && isAI && endpoint === "http://jreis_n8n:5678/webhook/jreis-demo-luna");
  } catch { return false; }
}
