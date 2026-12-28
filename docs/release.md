# Installation and release runbook

## Production

Deploy only to `app.jidokwantkd.com` in the Domains and VV account.
Use the existing `jidokwan-dojang` D1 database, the private
`jidokwan-dojang-private` R2 bucket and the `jidokwan-dojang-jobs` and
`jidokwan-dojang-failed` queues. Disable public workers.dev routes.
Local development and disposable Miniflare tests use separate bindings.

Keep BETTER_AUTH_SECRET on the app only. Provision a separate matching
INVITATION_SECRET on the app and execution Worker for signing invitations.
The scheduler needs only D1 and the queue producer.
Keep all secret files outside source control.

Configure a single protected GitHub environment named `production`, restricted
to main. Set CLOUDFLARE_ACCOUNT_ID as a variable and CLOUDFLARE_API_TOKEN
as a secret with permissions for the Worker deployments, routes, D1 migrations,
queues and storage bindings. Provision the required resources and Worker
secrets before enabling automatic deployments.

## Email delivery

Cloudflare Email Sending delivers invitations and password resets from
`portal@notify.jidokwantkd.com`. This is an outbound address. The sending
subdomain has its own DNS records. To change the sender, verify the new
domain in Cloudflare and set the environment variable `EMAIL_FROM` before
building the execution Worker.

On Workers Free, [Cloudflare restricts delivery to verified destinations](https://developers.cloudflare.com/email-service/configuration/send-bindings/).
Check the destination before issuing an invitation. Keep activation and reset
links out of logs and issue reports.

## Release

Run `pnpm verify` in dojang-core. CI runs these checks and builds both
background Workers. The tests exercise sign-in, protected reads, invitations,
recovery and write scenarios with disposable D1 and simulated delivery.

Set the repository variable DEPLOYMENTS_ENABLED to true after provisioning.
On a push to main, a successful verification job allows the production job to
run. It checks the current main commit and Cloudflare account, builds all
three Workers and runs deployment dry runs. The migration command checks
the database name and UUID, records a D1 Time Travel bookmark before applying
SQL and checks foreign keys afterward. The deployment publishes the execution
Worker, scheduler and portal. Production smoke checks verify the deployed
revision, health, readiness, login page and anonymous access restrictions.

### Upgrade through migration 0012

Migration 0012 permanently removes tournament results, tournaments, audit
events, audit context and entity snapshots. It also clears obsolete tournament
permission overrides. Before applying it to an existing school, retain the D1
bookmark and plan a maintenance window. The old Worker needs the removed
tables for writes. Keep traffic paused from migration until the updated
Workers pass smoke checks. A Worker-only rollback to an older build will
break writes after this migration.

### Upgrade through migration 0013

Inventory existing rank names before upgrading. The fixed Taekwondo catalog
preserves numeric keys and public identifiers and adds unique enum codes.
Unknown names or duplicate mappings stop the migration. Resolve ambiguous
mappings with the school before applying it. Review any open exam entries
and cycle rules for transitions outside the new paths. Existing records
remain intact. The updated API expects rank codes in place of opaque IDs.

## First installation

After the first healthy release, initialize the school only if it has no
settings. Run the commands with the production credentials from dojang-core.
Supply a private JSON file validated by schoolInput with name, address,
phone, timezone, locale, adultAge and correctionHours.
The school must select all values explicitly.

```sh
pnpm school:initialize production /private/path/to/settings.json
pnpm admin:bootstrap production verified-admin@example.com
```

Skip bootstrap if an administrator already exists. Bootstrap creates a
one-time invitation for the verified owner. It requires an initialized
school and no existing administrator or pending administrator invitation.
The scheduler and execution Workers deliver it. Complete activation and
enroll an authenticator. Store backup codes securely. Public signup remains
disabled. Use /#recover for password recovery. Recovery preserves the second
factor. A verified administrator can invite a second administrator.

## Incident response

Disable DEPLOYMENTS_ENABLED and cancel pending releases during an incident.
Compare /version and the GitHub SHA. Check /health and /ready, Worker exceptions,
queue depth, dead letters, failed delivery attempts and D1 constraints. Check
outbox rows with completed_at null and an expired lease. Diagnose uncertain
email delivery before replay.
Reissue expired invitations from the admin API.

Restore the prior compatible Worker versions for application failures.
Preserve D1 after a failed release. Review any writes since the recorded
bookmark before considering a restore. Prefer forward fixes.

For an optional Time Travel recovery drill outside the deployment process,
leave DOJANG_ENV unset and run `pnpm db:rehearse --disposable`. This creates
a temporary D1 database, applies migrations, checks recovery of a synthetic
group and deletes only that temporary database after checking its name and
UUID. This drill runs independently of releases.

The scheduler emits a structured `job-backlog` error every 15 minutes for
incomplete jobs with six attempts or a wait over one hour. The execution
Worker emits `job-failed` on individual failures. Route these events to the
school's alert destination when configuring Cloudflare observability.


## Upgrade to 0017

For installations before 0016, check the student plan prerequisite in migration 0016 before proceeding. Preserve the historical migrations.

Migration 0017 permanently removes memberships, charges, payments, reversals and receipts from D1. Export and verify any records required for retention before applying it. Separately retain or dispose of existing private receipt PDFs in R2 according to school policy. The migration only changes D1.

Pause writes and scheduled jobs during the upgrade. Release the application, execution and scheduler Workers together. Verify an existing public card link, student creation, class attendance and exam registration.

## Upgrade to 0018

Take a D1 recovery bookmark and pause writes before rebuilding the schedule, class and examination tables. Apply 0017 first. Verify permanent JDK codes, existing rosters, past grades and promotions after migration. Verify group conflicts when rescheduling classes.

The migration removes the teaching role and invalidates affected sessions. Other roles remain intact. Accounts with no remaining role have no portal access. Former teaching profiles without a linked student role are archived and unlinked to preserve historical records. Grades keep their scores without identifying the grader. Administrators handle classes, attendance, assessments and promotions.
