# ASV remediation completion and explanation letter — 2026-09-30

## Current conclusion

**B. 服务器已修复，但仍缺平台 Attestation/范围声明，不能宣称通过。**

This supersedes the initial operational conclusion in `asv-review-2026-09-30.md`. The original report still contains 15 FAIL rows (14 OpenSSH rows and one public-config finding), 19 PASS rows and 27 information rows; no new ASV result or passing AoSC exists yet. Counts must not be relabelled as a new zero-FAIL scan.

## Changes and provenance

The merchant explicitly authorized direct SSH upgrade and required TCP/22 to remain available. OpenSSH portable 10.5p1 was obtained from the official OpenBSD CDN and its SHA-256 checked against the [upstream 10.5 release notes](https://www.openssh.org/releasenotes.html).

Source: `https://cdn.openbsd.org/pub/OpenBSD/OpenSSH/portable/openssh-10.5p1.tar.gz`

Verified SHA-256 (base64): `1E0oqDnqna+WnMaRUP3lmRCys5Nh2tgaO9bL0ZIY2xE=`.

The distribution repository did not offer this upstream version. This is a separately maintained upstream installation, not a claim that the vendor RPM version changed. The original vendor binaries remain available for rollback but do not serve TCP/22. Future upstream security releases must be applied to this independent installation.

| Item | Active path / behavior | Backup |
|---|---|---|
| New sshd | `/opt/openssh/10.5p1/sbin/sshd` | Original vendor `/usr/sbin/sshd` retained |
| New SSH configuration | `/etc/ssh/sshd_config.asv` | `/root/dannyarvex-backups/ssh-20260930/sshd_config` preserves prior vendor config |
| Service override | `/etc/systemd/system/sshd.service.d/99-asv-openssh.conf` | Prior unit text and any pre-existing drop-ins under SSH backup directory |
| TCP timestamps disabled | `/etc/sysctl.d/99-asv-timestamps.conf` | `tcp-timestamps-before` in SSH backup directory |
| Nginx strict CSP and previous HSTS/canonical rules | `/etc/nginx/conf.d/dannyarvex.com.conf` | `/root/dannyarvex-backups/strict-csp-20260930/site-before.conf` |
| New storefront release | `/var/www/dannyarvex.com/releases/20260930-csp` | Prior release pointer recorded in `strict-csp-20260930/previous-release.txt` |
| Local fonts and licenses | `/fonts/`, `/css/fonts-local.css` | Original release retained |
| Externalized inline code/styles | `/js/inline/`, `/js/csp-events.js`, `/css/inline-migrated.css` | Original release retained |

The SSH configuration references existing host-key files in place. Private keys were not exported or regenerated. Authentication remains key-based; password and keyboard-interactive authentication are disabled. Cloud instance-connect AuthorizedKeysCommand was preserved. SFTP uses the internal subsystem. Forwarding, X11 forwarding and agent forwarding are disabled. Port number and firewall allow rules were not hidden or changed to exclude ASV.

OpenSSH build dependencies came from existing system repositories; the PAM runtime was updated from 1.3.1-39 to 1.3.1-40 as part of that dependency transaction. The OpenSSH service rollback does not roll back this package update.

## Validation and rollback procedure

1. Verified the upstream archive hash; built under `/root/asv-build-20260930` with prefix `/opt/openssh/10.5p1` and PAM support. Used `make install-nokeys`.
2. Validated with `/opt/openssh/10.5p1/sbin/sshd -t -f /etc/ssh/sshd_config.asv`.
3. Ran an isolated daemon bound only to `127.0.0.1:22222` and verified a separate public-key login through the old SSH connection's local tunnel. No additional public management port was opened.
4. Scheduled a five-minute systemd rollback before replacing the service ExecStart. The override uses Type=simple and does not apply the old command-line crypto-policy override, which was why weak algorithms differed from `sshd -T` output.
5. Restarted sshd and verified a fresh connection over public TCP/22 with the existing key and known host identity. Confirmed the actual executable/version, then cancelled rollback and stopped the canary. The local tunnel was closed.
6. Ran `sysctl -p /etc/sysctl.d/99-asv-timestamps.conf`. An externally initiated TLS connection was observed on the origin's public interface: its SYN-ACK options contained MSS/SACK/window-scale and no timestamp option. No packet payload or client address is included here.
7. Backed up Nginx and previous web pointer, staged a new release, ran `nginx -t`, then switched the pointer and reloaded. No website shutdown was used.

Manual SSH rollback: run `/root/dannyarvex-backups/ssh-20260930/rollback-sshd.sh` from an existing administrative session or cloud console. It removes only the new service override, validates the original daemon configuration, and restarts the original vendor service. It deliberately does not delete new binaries or host keys. The timer is now inactive.

Web rollback: restore the previous release pointer and backed-up site configuration, run `nginx -t`, then reload. Do not restore older Stripe services or expose configuration files through the document root.

## Verified results

- Public network SSH banner: `SSH-2.0-OpenSSH_10.5`; actual sshd reports 10.5p1.
- Negotiated cipher offer: AES-GCM, ChaCha20-Poly1305, AES-CTR; no CBC.
- Negotiated KEX/MAC offers use modern SHA-2/Curve25519 algorithms; no SHA-1.
- Port 22 continues to accept the existing maintenance login. Nginx and order-payment service remain active.
- No extra public SSH port was left behind.
- Storefront and payment pages send a CSP with default-src and frame-ancestors, no wildcard, no unsafe-inline or unsafe-eval, and no data: source.
- Static inline script blocks, executable HTML event attributes and inline style attributes were externalized. The event bridge dispatches a fixed list of named UI actions and does not evaluate arbitrary JavaScript.
- Fonts no longer use Google-hosted stylesheet/font requests. Fourteen font files and three OFL licenses are hosted locally. Google Fonts SRI findings are addressed by removing those external dependencies from the live pages.
- Password and card-security-code inputs now explicitly have `autocomplete="off"`. Browser password-manager behavior is not represented as fully controllable.
- HSTS and canonical-host/source-scan-host behavior from the earlier remediation remain intact.
- Browser regression: Gray/Medium product variant selection, add to cart, remove another item, checkout with matching variant and USD 36.98 total all succeeded without relevant console/CSP errors. No card data or payment was submitted.
- 16 backend tests and 13 storefront/security regression tests passed. Live pricing passed for all 79 products. Health and valid signed webhook probes returned 200; invalid signature returned 401; retired Stripe route returned 404.

## Residual ASV interpretation items

`/api/payments/config` remains intentionally public and returns only the two public Accept.js identifiers. It is not a private administration endpoint. Blocking it or requiring account login would break guest checkout without addressing a real privilege boundary. ASV adjudication is required; no finding was concealed by renaming the URL.

The official payment library remains necessary and dynamically loads its companion script. No unsupported immutable SRI pin was added to mutable provider-managed code. Exact trusted payment hosts are allowed by CSP, card information is tokenized directly with the provider, and private gateway credentials remain server-only. This is a residual PASS/Special Note explanation, not an unresolved newly confirmed high-severity exploit. Review the provider's deployment requirements with ASV rather than claiming that the script does not process card data.

OpenSSH 10.5p1 meets the supplied scanner's recommended upgrade version. Version remediation is not a new ASV report; supplier-disputed/local-hardware issues such as Rowhammer may still need applicability discussion if repeated by the new scan.

## Draft message for the ASV — not sent

Subject: Remediation and exception review request — scan.dannyarvex.com, 30 September 2026

Please review the following remediation and interpretation evidence for our scan:

1. The public SSH service on TCP/22 has been upgraded to the actual upstream portable OpenSSH 10.5p1 executable. The public banner is OpenSSH_10.5. External key-exchange inspection confirms CBC ciphers and SHA-1 KEX/MAC algorithms are no longer offered. Password authentication is disabled. TCP/22 is intentionally retained for legitimate maintenance and has not been hidden from scanning. Please re-scan and review any residual CVE applicability against the actual new version.
2. Please adjudicate “Possible direct URL access to protected page” for `/api/payments/config`. This is an intentionally public guest-checkout bootstrap endpoint returning only the API login identifier and public Accept.js client key required by the provider's documented browser flow. It does not return the Transaction Key, Signature Key, personal information or order records. Private order operations enforce session ownership and origin checks. Please identify any demonstrated unauthorized privileged action, or consider this a false positive.
3. CSP has been tightened across the site, HSTS is enabled, local fonts replaced the external font dependencies, and TCP timestamps are disabled. Please reassess these previously passing/potential findings as appropriate.
4. The payment provider's Accept.js and companion script remain required for card tokenization. They are obtained over HTTPS from the official provider domain and restricted by CSP. Unlike fonts, these scripts do participate in payment-data collection/transmission, so we are not declaring them unrelated to cardholder data or removed. Please advise what evidence you require for their SRI observation, script inventory/change control and Special Note acceptance.
5. The DNS-only scan host serves the real payment-related website. The canonical domain remains its production entry point through Cloudflare and must be scoped according to that role. www now redirects to the canonical domain. The three Cloudflare MX records provide third-party email routing and have not been deleted. Please confirm the appropriate scope declarations rather than treating aliases or routing infrastructure as automatically excluded.
6. Please provide access to, or help complete, the Scope Validation, Special Note Declarations, vulnerability dispute adjudication and Final Approval workflow. Once a new compliant result and required attestations are approved, please make the final passing AoSC available for download.

No private credentials, card data or personal identity documents should be attached to this message. This draft has not been sent and no attestation has been signed on the merchant's behalf.
