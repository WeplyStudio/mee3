# auth.md — jayss.id

Authentication, authorization, and access discovery for **AI agents**, automated clients, and developers interacting with [jayss.id](https://jayss.id).

## Audience

This document is written for automated agents, crawlers, coding assistants, and API integrators reading public portfolio content or interacting with `jayss.id` endpoints.

## Public Access (No Authentication Required)

All public portfolio content and discovery resources are read-only and require **no credentials, API keys, or registration**:

- Homepage & routes with Markdown negotiation: send `Accept: text/markdown` to any public path (for example `GET https://jayss.id/` or `GET https://jayss.id/project/zylo`).
- Direct Markdown endpoint: `GET https://jayss.id/api/markdown?path=/`
- API Catalog (RFC 9727): `GET https://jayss.id/.well-known/api-catalog`
- OpenAPI Specification: `GET https://jayss.id/openapi.json`
- Agent context documents: `GET https://jayss.id/llms.txt` and `GET https://jayss.id/llms-full.txt`
- Health endpoint: `GET https://jayss.id/api/health`

Usage preferences are published via `Content-Signal: ai-train=no, search=yes, ai-input=yes` in `/robots.txt` and response headers.

## Provisioning & Contact Endpoint

Automated self-service agent registration is **not enabled** on `jayss.id` (no anonymous credentials or API keys are issued programmatically).

To request maintainer access, integration credentials, or report issues:

- **Web form & meeting booking**: `https://jayss.id/contact`
- **Public message submission endpoint**: `POST https://jayss.id/api/contact` (JSON body: `name`, `email`, `message`; rate-limited)
- **Email**: `hello@itsjason.my.id`

## Supported Authentication Methods

| Scope | Method | Details |
| --- | --- | --- |
| Public reads & discovery | `none` | Open HTTP GET / HEAD requests with no credentials |
| Public contact & booking notifications | `rate-limited` | Unauthenticated `POST /api/contact` and public `POST /api/send-booking-email` actions protected by honeypot and IP rate limits |
| Admin / maintainer operations | `Bearer` (JWT / Firebase ID token) | RS256 Firebase Authentication ID tokens restricted to verified maintainer accounts |

## Credential Use

Protected maintainer endpoints (such as admin booking confirmation, link updates, rejection, or cancellation via `POST /api/send-booking-email`) validate tokens from the standard HTTP `Authorization` header:

```http
Authorization: Bearer <firebase-id-token>
```

- Tokens must be issued by `https://securetoken.google.com/caramel-bonfire-pt3g1` with `email_verified: true` and match an authorized maintainer identity.
- Protected Resource Metadata is published at [`/.well-known/oauth-protected-resource`](https://jayss.id/.well-known/oauth-protected-resource).
- Never embed or send credentials in query strings.
- Do not probe restricted routes (`/admin`, `/dashboard`, `/book/*`) or submit synthetic `POST` requests during passive scans.
