# Installation and release runbook

## Provisioning

Use the Domains and VV account. Each environment needs independent D1,
R2, job and dead-letter queues, Worker secrets, a verified mail sender,
and its own HTTPS origin. Use the resource names in deployment.ts and the
two job Worker configs. Keep R2 private. Disable public workers.dev routes.
Configure Cloudflare Access for staging before enabling its domain. Allow
the dedicated smoke-test service token. Restrict email delivery in staging
to controlled inboxes.

| Environment | Domain | Database |
|---|---|---|
| staging | staging-app.jidokwantkd.com | jidokwan-dojang-staging |
| production | app.jidokwantkd.com | jidokwan-dojang |

Set BETTER_AUTH_SECRET on both the app and execution Worker within an
environment. They must agree for invitation delivery. Keep the production
secret unchanged. Set CLASS_QR_SECRET independently on the app. Never
commit secret files. The scheduler needs only D1 and the producer binding.

In GitHub create protected staging and production environments. Each needs
CLOUDFLARE_API_TOKEN with minimal rights for the specified D1 and Workers
deployments, CLOUDFLARE_ACCOUNT_ID and EMAIL_FROM variables. Staging also
requires STAGING_DB_ID, ACCESS_ID, ACCESS_SECRET, SMOKE_EMAIL and
SMOKE_PASSWORD. Use the staging D1 UUID from deployment.ts and a synthetic
staff account. The production environment must allow main only.

Before enabling automatic releases, build and deploy staging once using
the environment-specific bindings, apply the migrations and initialize it.
Provision the staging service account through the invitation flow. The
first deployment needs its secrets established using Cloudflare's secure
secret provisioning process. Never echo the secret values into build logs.

## Bootstrap

Run the following with the correct remote credentials from dojang-core.
Use staging first. The operator script verifies the database name and UUID.
School configuration is a JSON object validated by schoolInput. Supply
name, address, phone, timezone, locale, currency, precision, billingDay,
graceDays, firstMonth (full, next or prorated), receiptPrefix, adultAge
and correctionHours. The school must select all values explicitly.

```sh
pnpm db:migrate:staging
pnpm school:initialize staging /private/path/to/settings.json
pnpm admin:bootstrap staging verified-admin@example.com
```

Bootstrap creates a one-time invitation for the verified owner. It requires
an initialized school and no existing administrator or pending administrator
invitation. Schedule and execution Workers deliver it. Complete activation
and enroll an authenticator. Store backup codes securely. Public signup
remains disabled. Use /#recover for password recovery. Recovery never removes
the second factor. A verified existing administrator can invite a second
administrator before staff onboarding. Keep two independent administrators.

## Release

Set repository variable DEPLOYMENTS_ENABLED to true only after provisioning.
A main push runs checks and then staging. An authenticated staging smoke
test verifies the deployed revision, portal, readiness, session and protected
read APIs. Full write scenarios run against disposable D1 in CI. Production
uses the same SHA after staging succeeds. The migration step records a D1
Time Travel bookmark before applying SQL and checks foreign keys afterward.

For the first production rollout, wait for a healthy deployed release before
running school:initialize and admin:bootstrap with production as the explicit
target. Skip bootstrap if an administrator already exists. Never use the
production command as a development shortcut.

## Incident response

Disable DEPLOYMENTS_ENABLED and cancel pending promotions during an incident.
Compare /version and the GitHub SHA. Check /health and /ready, Worker exceptions,
queue depth, dead letters, failed delivery attempts and D1 constraints. Check
outbox rows with completed_at null and an expired lease. Diagnose uncertain
email delivery before replay. Receipt generation uses deterministic object keys.
Reissue expired invitations from the admin API.

Restore the prior compatible Worker versions for application failures.
Preserve D1 after a failed release. Review any writes since the recorded
bookmark before considering a restore. Prefer forward fixes. Rehearse recovery
in isolated staging before restoring a production database.
