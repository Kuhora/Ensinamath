import "server-only";

type AccountConfig = {
  url: string;
  key: string;
  site: string;
  secure: boolean;
  signingKey: Buffer;
};

type AccountConfiguration = { status: "enabled"; config: AccountConfig } | { status: "disabled" | "unavailable" };

export function readAccountSigningKey() {
  const value = process.env.ACCOUNT_PROGRESS_SECRET;
  return value?.length === 64 && !/[^0-9a-f]/i.test(value) ? Buffer.from(value, "hex") : null;
}

export function getAccountConfiguration(): AccountConfiguration {
  if (process.env.ACCOUNTS_ENABLED !== "1") return { status: "disabled" };
  const { SUPABASE_AUTH_URL: url, SUPABASE_AUTH_KEY: key, ACCOUNT_SITE_URL: site } = process.env;
  const signingKey = readAccountSigningKey();
  if (!url || !key || !site || !signingKey) return { status: "unavailable" };
  try {
    const auth = new URL(url);
    const app = new URL(site);
    if (auth.origin !== url || app.origin !== site) return { status: "unavailable" };
    for (const endpoint of [auth, app]) {
      if (endpoint.protocol !== "https:" && !(endpoint.protocol === "http:" && endpoint.hostname === "127.0.0.1")) {
        return { status: "unavailable" };
      }
    }
    return { status: "enabled", config: { url, key, site, secure: app.protocol === "https:", signingKey } };
  } catch {
    return { status: "unavailable" };
  }
}

export function accountConfig() {
  const configuration = getAccountConfiguration();
  return configuration.status === "enabled" ? configuration.config : null;
}
