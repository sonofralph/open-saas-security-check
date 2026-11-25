#!/usr/bin/env node
// Open SaaS Security Check (prototype). Black-box, read-only, no dependencies.
// Usage: node check.mjs https://example.com [--idor config.json]
// Checks what any buyer can verify from outside: transport, headers, cookies.
import { argv, exit } from "node:process";

const target = argv[2];
if (!target) { console.error("Usage: node check.mjs <https://site> [--idor config.json]"); exit(2); }

const results = [];
const add = (id, ok, what, fix) => results.push({ id, ok, what, fix });

const res = await fetch(target, { redirect: "manual" });
const h = (n) => res.headers.get(n);

add("https", target.startsWith("https://"), "Site is served over HTTPS", "Serve everything over HTTPS only.");
const hsts = h("strict-transport-security");
add("hsts", !!hsts, "Strict-Transport-Security header present", "Add HSTS so browsers refuse plain HTTP.");
add("nosniff", h("x-content-type-options") === "nosniff", "X-Content-Type-Options: nosniff", "Add the nosniff header.");
const csp = h("content-security-policy");
add("csp", !!csp, "Content-Security-Policy header present", "Add a CSP to limit where scripts can load from.");
add("frame", !!(h("x-frame-options") || /frame-ancestors/.test(csp || "")), "Clickjacking protection (X-Frame-Options or frame-ancestors)", "Block framing by other sites.");
add("referrer", !!h("referrer-policy"), "Referrer-Policy header present", "Limit what URLs leak to third parties.");
add("no-powered-by", !h("x-powered-by"), "Does not advertise its framework (X-Powered-By)", "Remove the X-Powered-By header.");

for (const c of res.headers.getSetCookie?.() ?? []) {
  const name = c.split("=")[0];
  add(`cookie-${name}`, /;\s*secure/i.test(c) && /;\s*httponly/i.test(c), `Cookie "${name}" is Secure and HttpOnly`, "Set Secure and HttpOnly on session cookies.");
}

// Optional cross-tenant check: needs two test accounts YOU own. Never use real customer data.
const i = argv.indexOf("--idor");
if (i > -1) {
  const cfg = JSON.parse((await import("node:fs")).readFileSync(argv[i + 1], "utf8"));
  // cfg: { urlOfBsRecord, cookieOfUserA }  -> user A must NOT be able to read user B's record
  const r = await fetch(cfg.urlOfBsRecord, { headers: { cookie: cfg.cookieOfUserA }, redirect: "manual" });
  add("tenant-isolation", [401, 403, 404].includes(r.status), `User A requesting User B's record returned ${r.status} (want 401/403/404)`, "Scope every query by the signed-in customer, not by the ID in the URL.");
}

let fails = 0;
for (const r of results) { if (!r.ok) fails++; console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.what}${r.ok ? "" : `\n      fix: ${r.fix}`}`); }
console.log(`\n${results.length - fails}/${results.length} passed`);
exit(fails ? 1 : 0);
