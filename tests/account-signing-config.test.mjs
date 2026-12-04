import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const authModule = new URL("../src/features/account/auth-server.ts", import.meta.url);
const accountConfigModule = new URL("../src/features/account/account-config.ts", import.meta.url);
const cookiesFixture = `data:text/javascript,${encodeURIComponent(`
  let names;
  export function setCookieNames(value) { names = value; }
  export async function cookies() {
    if (!names) throw new Error("Missing request context");
    return { getAll: () => names.map((name) => ({ name })) };
  }
`)}`;

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only" && [authModule.href, accountConfigModule.href].includes(context.parentURL)) {
      return { url: "data:text/javascript,export%20%7B%7D", shortCircuit: true };
    }
    if (context.parentURL === authModule.href) {
      if (specifier === "next/headers") return nextResolve(cookiesFixture, context);
      if (specifier === "next/server") return nextResolve(`${specifier}.js`, context);
      if (specifier === "../daily-challenge/challenge-contracts") {
        return nextResolve(`${specifier}.ts`, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

let auth;
try {
  auth = await import(authModule.href);
} finally {
  hook.deregister();
}

test("keeps accounts unavailable until the signing key is valid", async (context) => {
  const env = {
    ACCOUNTS_ENABLED: "1",
    SUPABASE_AUTH_URL: "https://accounts.example",
    SUPABASE_AUTH_KEY: "test-key",
    ACCOUNT_SITE_URL: "https://roadmath.example",
  };
  context.mock.property(process, "env", { ...env, ACCOUNT_PROGRESS_SECRET: "" });
  const { accountConfig, getAccountConfiguration, openAccount } = auth;

  assert.equal(accountConfig(), null);
  assert.equal(await openAccount(), null);
  assert.equal(getAccountConfiguration().status, "unavailable");

  process.env.ACCOUNT_PROGRESS_SECRET = "z".repeat(64);
  assert.equal(accountConfig(), null);
  assert.equal(getAccountConfiguration().status, "unavailable");

  process.env.ACCOUNT_PROGRESS_SECRET = "ab".repeat(32) + "\n";
  assert.equal(getAccountConfiguration().status, "unavailable");

  process.env.ACCOUNT_PROGRESS_SECRET = "a".repeat(63) + "\n";
  assert.equal(getAccountConfiguration().status, "unavailable");

  process.env.ACCOUNT_PROGRESS_SECRET = "aB".repeat(32);
  assert.equal(accountConfig()?.site, env.ACCOUNT_SITE_URL);
  assert.equal(getAccountConfiguration().status, "enabled");

  process.env.ACCOUNTS_ENABLED = "0";
  assert.equal(accountConfig(), null);
  assert.equal(await openAccount(), null);
  assert.equal(getAccountConfiguration().status, "disabled");
});

test("recognizes account cookies without consulting authentication", async () => {
  const { setCookieNames } = await import(cookiesFixture);
  setCookieNames(["appearance", "ensinamath-google-flow", "ensinamath-google-auth-code-verifier"]);
  assert.equal(await auth.hasAccountCookies(), false);

  for (const name of ["ensinamath-account-owner", "ensinamath-google-auth", "ensinamath-google-auth.1"]) {
    setCookieNames([name]);
    assert.equal(await auth.hasAccountCookies(), true);
  }
});
