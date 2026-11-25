# Open SaaS Security Check (prototype)

A free, open, black-box security check that a small clinic, restaurant, hotel or
nonprofit can run against any web app it depends on, without paying a consultant.

Status: prototype, version 0.0.1. Not yet published. See `docs/ARCHITECTURE.md`
for the full build plan.

## Why this exists

Small organizations buy software with no way to check it. They get a vendor PDF or
nothing. Larger buyers ask for pen-test reports and compliance badges that cost more
than a small team can pay. This project makes the basic checks cheap, open and
readable by non-experts, so a buyer can ask any vendor to pass the same public tests.

## Run it today

Requires Node 20 or later. No dependencies.

```bash
node check.mjs https://example.com
```

It makes a few read-only requests and reports PASS or FAIL with a plain-language fix.
It currently checks HTTPS, HSTS, nosniff, a Content-Security-Policy, clickjacking
protection, Referrer-Policy, framework disclosure, and cookie flags. An optional
cross-customer check needs two test accounts that you own:

```bash
node check.mjs https://app.example.com --idor idor.json
```

## Rules of use

Only run this against systems you own or have written permission to test. The checks
are passive or light read-only requests. The project will never include exploitation,
brute forcing or load testing.

## Licence

Apache License 2.0. See `LICENSE`.
