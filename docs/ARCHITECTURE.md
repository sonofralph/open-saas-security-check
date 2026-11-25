# Architecture and build scoping

Written 2026-11-25 so anyone can pick this up later. Status: only the passive header
and cookie checks exist (`check.mjs`). Everything else below is a plan.

## 1. Goal and non-goals

Goal: let a non-expert check, in about an afternoon, whether a web app they depend on
meets a basic, public security baseline, and produce a result they can share.

Non-goals (decided, do not drift):
- No exploitation, brute forcing, fuzzing, load testing or scraping of data.
- No replacement for a real penetration test. It is a floor, not a certificate.
- No hosted service holding other people's credentials in version 1.
- Not tied to any one vendor or to Elqar. Elqar is a first test subject, not a dependency.

## 2. Users

1. Owners or managers of small clinics, restaurants and hotels (non-technical). Need
   plain language and a one-page result.
2. Volunteers and freelance IT helpers who support them. Need a CLI and JSON output.
3. Small software vendors who need credible evidence before a bigger customer signs.
4. Contributors who add checks.

## 3. Check tiers

Each check belongs to one tier. The tier decides what access it needs and what risk it carries.

**Tier 0, passive (no login, read-only):** HTTPS and redirect behaviour, HSTS, security
headers (CSP, nosniff, frame protection, Referrer-Policy, Permissions-Policy),
framework disclosure, cookie flags (Secure, HttpOnly, SameSite), TLS version, email
domain protection (SPF, DKIM, DMARC), a published security contact (security.txt),
exposed common files (robots.txt leaks, .git, .env checked by a single GET each).

**Tier 1, authenticated, two test accounts the tester owns:**
- Cross-customer access: account A requests account B's record by changing an ID,
  expects 401, 403 or 404.
- Role limits: a low-privilege user requests an admin-only page or API, expects denial.
- Session end: after logout and after password change, the old session no longer works.
- Login protection: repeated wrong passwords trigger a delay or lockout (bounded to a
  small fixed number of attempts, never a brute force).
- Safe error pages: errors do not reveal stack traces or internal paths.

**Tier 2, attestations (human answers, not automated):** Does the vendor test restoring
backups? Is two-step login available? Who do you call in an incident? Where is data
stored? Is there a named security contact? Answers are recorded with a date and a link
to evidence if any.

## 4. Core design

- Language: Node 20+, ES modules, zero runtime dependencies for the core.
- A check is an object: `{ id, tier, title, severity, run(ctx) }`.
  `run` returns `{ status: "pass" | "fail" | "skip" | "error", detail, fix, evidence }`.
- `ctx` provides a rate-limited `fetch`, the target URL, config, and a logger. All
  network access goes through `ctx.fetch` so limits and the allowlist are enforced in one place.
- Registry: checks live in `checks/tier0`, `checks/tier1`, `checks/tier2`, loaded by a
  small runner. Adding a check is adding one file.
- Config file `saas-check.json`: target origin, two test accounts (as cookies or
  tokens), record URLs for the cross-customer test, which tiers to run. Secrets stay
  local; the tool never transmits them anywhere except the target.
- Safe mode default: only the target's own origin, max 2 requests per second, a hard
  cap on total requests per run, a visible user agent naming the tool.
- Output: terminal summary, `report.json` (stable schema) and `report.html` (one
  readable page, plain language, no jargon, print-friendly).

## 5. Scoring and the shareable result

- Each result has a severity (high, medium, low). A run produces a list of failures with
  fixes, not a grade out of 100. A single letter grade invites gaming and false comfort.
- The report states exactly what was and was not checked, the date, the tool version,
  and the line "this is a baseline, not a security certificate".
- A vendor can publish its own `report.json`. Anyone can re-run the same version and compare.

## 6. Safety and ethics

- Prominent notice: only test systems you own or have written permission to test.
- Tier 1 requires the tester to confirm ownership of both test accounts.
- No default target. The tool never scans ranges or lists of hosts.
- A `SECURITY.md` explains responsible disclosure for findings about third-party products.

## 7. Testing the tool itself

- A deliberately weak demo app in `fixtures/weak-app` (missing headers, an unscoped
  record endpoint) and a hardened twin in `fixtures/strong-app`. The test suite runs the
  checker against both and expects the exact failures and passes.
- Unit tests per check using `node --test` (built in, no dependency).
- CI via GitHub Actions: run tests on Node 20 and 22.

## 8. Repository layout

```
check.mjs            current single-file prototype (to be split)
src/runner.mjs       loads checks, runs them, builds results
src/context.mjs      rate-limited fetch, allowlist, logging
src/report/          json.mjs, html.mjs
checks/tier0/ tier1/ tier2/
fixtures/weak-app fixtures/strong-app
docs/ARCHITECTURE.md docs/CHECKS.md docs/PILOT.md
LICENSE README.md SECURITY.md CONTRIBUTING.md
```

## 9. Milestones and rough effort

Estimates are for one developer working part time, and are guesses to be revisited.

1. Foundations (about 1 week): split the prototype into runner plus check files, add
   the result schema, add `node --test`, add CI.
2. Tier 0 complete (about 1 week): the full list in section 3, TLS and email-domain
   checks, `report.json`.
3. Tier 1 (about 2 weeks): config format, two-account test, role test, session-end test,
   login-protection test, with the fixtures proving each one.
4. Report and plain-language pass (about 1 week): `report.html`, wording reviewed with
   a real non-technical owner.
5. Tier 2 attestations (about 1 week): question set and a way to record answers.
6. Pilot (about 6 to 8 weeks, runs alongside): see `docs/PILOT.md`.
7. Hand-off (about 2 weeks): contribution guide, maintainers, and a long-term home.

## 10. Pilot plan (to be written in `docs/PILOT.md`)

Recruit 3 to 5 small clinics or hospitality businesses. For each, run the tool against
the main software they depend on, with the owner present. Record: time taken, what
confused them, what failed, what they did next. Publish anonymised lessons.

## 11. Open decisions (the founder decides)

- Public repo name and organisation (not created yet).
- Whether the long-term home is a nonprofit, a co-op or a fiscal host.
- Whether Tier 2 attestations are in version 1 or version 2.
- Which pilot organisations to approach, and consent wording.
- Whether to accept outside contributions before the pilot ends.

## 12. Risks

- Scope creep into a full scanner. Mitigation: the non-goals in section 1.
- False reassurance from a green result. Mitigation: explicit "not a certificate" wording.
- Misuse against systems the user does not own. Mitigation: ownership confirmation,
  rate limits, no default target.
- A single maintainer. Mitigation: a hand-off milestone and a named long-term home.
