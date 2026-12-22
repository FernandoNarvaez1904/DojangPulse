# Ji Do Kwan · DojangPulse

[School portal](https://app.jidokwantkd.com) · [Backend and release guide](dojang-core/README.md) · [API inventory](docs/api.md)

One installation serves one school. TanStack Start hosts the Spanish sign-in
page, private authentication flows and oRPC on a Cloudflare Worker. The
school backend uses D1, private R2 storage, scheduled work and Cloudflare
Queues. The management dashboards are separate future work.

Public registration is disabled. Access is by administrator invitation.
