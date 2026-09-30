# ASV report review and remediation — 2026-09-30

Initial assessment status: **C. 仍有失败漏洞或公网暴露，不建议重新扫描。** This historical snapshot is superseded by the later remediation in `asv-follow-up-2026-09-30.md`. The merchant subsequently authorized direct SSH upgrade while retaining port 22; the later report records the actual 10.5p1 service and completed web hardening.

The supplied report remains FAIL. No replacement ASV report or approved passing AoSC was obtained. The merchant instructed that public TCP/22 remain available. This document contains no credential values or customer contact information.

## 1. Complete source review and counts

Read all 17 pages of `ScanReport.pdf` and the complete `ScanDetails.csv`. The CSV has a title/preamble and a second scope-discovery table; it must not be imported as a single ordinary header-first table. No attachment instructions were executed.

| Classification | Raw count | Unique name + CVE + host + port |
|---|---:|---:|
| PCI Compliant? = FAIL | 15 | 15 |
| PCI Compliant? = PASS | 19 | 19 |
| Services / informational findings | 27 | 26 |
| Total technical findings | 61 | 60 |

All FAIL findings target `scan.dannyarvex.com` / `47.252.86.84`: 14 OpenSSH CVE rows on TCP/22, and one possible protected-page access finding on TCP/443. Five FAIL rows are high severity and ten are medium. There are two distinct failing detection types, explaining the PDF cover's count of two. This is not a count of two CVEs.

The 19 PASS rows comprise nine OpenSSH CVE rows plus ten other findings: absent CSP, weak CSP, HSTS, password autocomplete, SSH CBC, SSH weak KEX, SSH weak MAC, Google Fonts SRI, payment-library SRI, and TCP timestamps. Two DoS CVEs explicitly remain PASS in the PDF despite their version-match listing. None of these PASS rows was relabelled FAIL.

The PDF has four Special Note categories: remote access software, embedded external links/code, SHA1/deprecated protocols, and payment-page scripts. The CSV additionally lists five related hosts for scope review: the canonical domain, www, and the three Cloudflare Email Routing MX hosts. These are not five extra vulnerability failures.

## 2. OpenSSH FAIL attribution

Installed server/client packages: `8.0p1-30.0.1.1.al8.x86_64`. The enabled Alibaba Cloud Linux repository listed this as its newest available OpenSSH build at inspection. The network banner still advertises OpenSSH 8.0. Version-only matching cannot account for distribution backports, but a backport assertion is not an ASV-approved exception.

| FAIL CVE | Evidence / current disposition |
|---|---|
| CVE-2023-38408 | Installed RPM changelog explicitly records fix at 8.0p1-18. Submit vendor backport evidence. |
| CVE-2019-16905 | Report requires experimental XMSS support. `ssh -Q key` does not list XMSS. Request vendor confirmation of build applicability; not marked resolved here. |
| CVE-2026-35385 | Explicit changelog fix at 8.0p1-29. |
| CVE-2021-41617 | Explicit changelog fix at 8.0p1-11. |
| CVE-2023-51767 | Report describes a local/co-location Rowhammer threat and supplier dispute. Needs vendor/ASV applicability decision, not a web-server or TLS change. |
| CVE-2025-26465 | Explicit changelog fix at 8.0p1-26. |
| CVE-2023-51385 | Changelog 8.0p1-22 states shell-metacharacter rejection in username/hostname. Submit corroborating vendor advisory. |
| CVE-2023-48795 | Changelog 8.0p1-22/-23 states Terrapin fix. External SSH KEX advertises `kex-strict-s-v00@openssh.com`. Submit backport evidence; do not infer vulnerability solely from the banner. |
| CVE-2020-14145 | Explicit changelog fix at 8.0p1-9. |
| CVE-2023-51384 | Upstream advisory identifies destination-constraint behavior in ssh-agent 8.9–9.5. Installed version is 8.0 plus vendor patches. Request distribution feature/applicability confirmation. |
| CVE-2026-55655 | Explicit changelog fix at 8.0p1-30. |
| CVE-2026-73282 | No matching fix evidence found in inspected changelog. Vendor clarification or supported update remains required. |
| CVE-2025-32728 | No explicit matching backport found. Review DisableForwarding applicability and obtain vendor guidance; not marked fixed. |
| CVE-2026-35414 | Explicit changelog fix at 8.0p1-29. |

Seven FAIL CVEs have explicit named fixes in the inspected changelog; two have descriptive matching fixes requiring corroboration. The remaining five require further applicability/patch evidence. All exceptions still require ASV acceptance. No unsupported source-built SSH replacement was installed and no version banner was concealed.

External pre-authentication KEX inspection confirms CBC ciphers, SHA1 MAC/KEX and public SSH remain. `sshd -T` by itself differs from some negotiated algorithms, so it was not treated as the actual network result. SSH upgrade/reload and firewall restriction were not attempted without a verified alternative management channel. Password authentication is disabled; public-key authentication is enabled. Port 22 remains in the real attack surface and must not be falsely declared out of scope.

Sources: [OpenSSH security advisories](https://www.openssh.org/security.html), [Alibaba Cloud Linux update procedure](https://www.alibabacloud.com/help/en/alinux/user-guide/use-yum-to-perform-security-updates-1), [Alibaba Cloud Linux security announcements](https://www.alibabacloud.com/help/en/alinux/product-overview/security-bulletin). Exact installed RPM changelog and repository listing were inspected on the host; no maintainer contact details are reproduced here.

## 3. Protected-page finding — proposed false-positive dispute

The PDF identifies `/api/payments/config`. Its unauthenticated response contains exactly the field names `apiLoginId` and `clientKey`; values are deliberately omitted from this report. These are public browser-tokenization identifiers, not the Transaction Key or Webhook Signature Key. This endpoint is intentionally available to guest buyers and creates a same-site HttpOnly session. It is not an account-administration or private-order endpoint.

The [official Accept.js documentation](https://developer.authorize.net/api/reference/features/acceptjs.html) demonstrates supplying API login ID and public client key to the browser. Server transaction credentials remain in a root-only environment file. Order operations enforce session ownership and POST origin validation. The existing ownership-isolation test passes; an unauthenticated request to an order resource returns 404.

Suggested dispute text:

> Please review “Possible direct URL access to protected page” for `/api/payments/config`. This is an intentionally public guest-checkout bootstrap endpoint returning only the two public Accept.js identifiers. It exposes no private payment credentials, personal data, account-management operation or order data. The integration follows the payment provider's documented browser tokenization flow. Please identify any specific unauthorized privileged action if additional evidence is required, or adjudicate the finding as a false positive. Private order operations are session-isolated; evidence can be supplied without disclosing credential values.

No login requirement or scan-only blocking rule was added to this public endpoint. Its FAIL status remains pending ASV adjudication.

## 4. Changes applied and rollback

Backup directory: `/root/dannyarvex-backups/asv-20260930/` (0700).

| Change | Live file | Backup |
|---|---|---|
| Host-only HSTS, checkout CSP response header, baseline frame/object/base restrictions elsewhere, www canonical redirect, scan HTTP self-redirect | `/etc/nginx/conf.d/dannyarvex.com.conf` | `site-before.conf` |
| Remove payment CSP wildcard hosts and data-image source | `/var/www/dannyarvex.com/current/checkout.html` | `checkout-before.html` |

Repository counterparts: `deploy/nginx/dannyarvex.com.conf` and `checkout.html`.

Commands applied after copying the two original files into the backup directory:

```sh
cp /tmp/danny-asv-site-20260930.conf /etc/nginx/conf.d/dannyarvex.com.conf
nginx -t
cp /tmp/danny-asv-checkout-20260930.html /var/www/dannyarvex.com/current/checkout.html
systemctl reload nginx
systemctl is-active nginx
systemctl is-active dannyarvex-orders
```

Both services reported active. Nginx validation succeeded before reload. Rollback restores both backed-up files, validates with `nginx -t`, then reloads. No keys/certificates were copied, printed, changed or rotated as part of this remediation. No management-port/firewall rule or Cloudflare DNS/MX was changed.

Checkout CSP now allows only exact payment script/connection/frame hosts, exact font hosts, same-origin assets, and `frame-ancestors 'self'` in the HTTP header. No card data was submitted during verification. General storefront pages still use inline handlers; their response header provides frame/object/base restrictions only. A full default-src/script-src refactor and SRI decisions remain optional PASS-finding work, not falsely reported as complete.

HSTS is `max-age=31536000` without includeSubDomains or preload. Existing certificate/renewal configuration supports the three served names. TLS cipher/protocol configuration was not changed because external negotiation already meets the requested protocol policy.

## 5. External evidence and limitations

Evidence was collected from the operator's Windows environment over the Internet, not from origin localhost. Local Nmap/OpenSSL executables were unavailable; Python sockets, TLS and HTTPS were used for protocol-level checks. This is not represented as a full Nmap service scan or a replacement ASV scan.

| Check | Observed result |
|---|---|
| Public DNS-over-HTTPS scan A | 47.252.86.84 |
| Scan AAAA | No AAAA answer |
| Main/www A | Cloudflare edge addresses |
| Main AAAA | Cloudflare IPv6 edge addresses; not evidence of a second origin |
| MX | All three Cloudflare routing hosts retained |
| External TCP/22 | SSH banner received; open |
| External TCP/80 | HTTP 301 received |
| External TCP/443 | Certificate-verified TLS 1.3 handshake |
| External TCP/3000,3389 | Timed out from this vantage point; not a universal reachability guarantee |
| TLS 1.0,1.1 | Remote protocol-version alerts with legacy-capable cipher setup; rejected |
| TLS 1.2,1.3 | Handshake succeeded |
| Scan HTTP /checkout | 301 to HTTPS on the same scan hostname |
| Scan HTTPS /checkout | 200, HSTS and strict checkout CSP present |
| Scan missing path | 404 with HSTS/header restrictions |
| Scan /api/health | 200 |
| Main checkout in real browser | Card form and quote loaded; no relevant console/CSP error |
| www in real browser | Navigated to canonical main-domain checkout |
| Direct external TLS to source IP using www SNI/Host | HTTP 301 to canonical `/checkout` |
| Direct external source GET /checkout, main vs scan Host | Both HTTP 200; SHA-256 bodies identical: `0c4d585f26e96df55b1f470a93848ca790ab756713163103f18c35db0a322661` |

Some automated requests to Cloudflare-proxied main/www returned 403 from this environment while the normal browser loaded successfully. No Cloudflare exception, scanning block or bypass rule was added. The DNS-only scan hostname returned normal responses. ASV should assess the edge's role and scope rather than using these differing results to falsely exclude the production hostname.

Origin listener inspection: Nginx on 80/443, SSH on 22; Node/Next.js ports 3000,4000,4100,4200,4300 and PostgreSQL 5432 are loopback-only. The server hosts other applications; only this site's configuration was changed. Cloud security group multiplicity/load balancer inventory was not accessible in this session, so neither was asserted absent.

## 6. Required declarations and remaining steps

1. Submit the OpenSSH package/backport/applicability evidence for ASV review. Obtain vendor-supported remediation or explicit applicability evidence for unproven entries before treating those FAILs as resolved. Keeping TCP/22 open does not itself prove every reported CVE applies, but leaves the scanner-visible finding unresolved until repaired or adjudicated.
2. Submit the public-bootstrap endpoint dispute above. Do not put private credentials or complete endpoint values into the ticket.
3. Remote access Special Note: SSH is needed for maintenance and retained. Do not select Disabled/Removed. Document actual controls and remaining weak algorithms honestly.
4. SHA1 Special Note belongs to SSH. HTTPS TLS1.0/1.1 rejection does not resolve it. Do not claim SHA1 disabled.
5. Fonts: HTTPS presentation-only dependencies. Payment library and payment-page script: necessary tokenization/payment logic and cannot truthfully be declared unrelated to card data. Accept.js sends card information directly to the provider; the merchant backend receives an opaque token. Do not select Disabled/Removed for resources that remain loaded, and do not claim ASV-approved secure implementation before review.
6. The PDF already lists five customer-designated exclusions, but their correctness still needs review. MX hosts are third-party routing infrastructure. The production canonical domain remains a payment entry point behind Cloudflare and cannot be excluded merely for being proxied. www is now a redirect-only alias; seek ASV acceptance of its scope description. The scan hostname serves the actual catalogue and payment application.
7. Complete the platform's actual Scope, Special Notes, Dispute and Final Approval workflow. Portal permissions and available buttons were not inspected because no portal session/URL was supplied. No declaration or customer attestation was signed on the merchant's behalf. The supplied AoSC-format PDF explicitly says FAIL and is not a passing AoSC.

Only after technical remediation or accepted exceptions, a new zero-FAIL report and all required approvals may a passing AoSC be claimed. Website-side changes alone do not satisfy that condition.
