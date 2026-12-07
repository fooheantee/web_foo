---
title: Chrome's P-256 CA Cutoff and OpenSSH's P-384 Shift
slug: chrome-p256-ca-distrust-openssh-p384-default
description: Chrome plans to distrust ECDSA P-256 CA keys on March 15, 2027, and OpenSSH just defaulted ssh-keygen to P-384. Here is how to check your setup and prepare.
category: security
pubDate: 2026-12-07T13:39:11.126Z
draft: false
fmContentType: blog
tags:
  - Post-Quantum Cryptography
  - TLS
  - OpenSSH
  - Cryptography
  - Cybersecurity
keywords:
  - ECDSA P-256
  - secp256r1
  - Chrome CA distrust
  - OpenSSH P-384
  - ssh-keygen default
---

_Last updated: December 7, 2026._

> **TL;DR:** On December 3, 2026, Chrome and OpenSSH both moved away from 256-bit elliptic curves on the same day. I checked my own site, and it is affected.

> - **Chrome** plans to stop trusting ECDSA P-256 Certificate Authority (CA) keys on March 15, 2027. Check your **intermediate and root CA**, not your leaf certificate.
> - **OpenSSH** committed an upstream change that makes `ssh-keygen` default to ECDSA NIST P-384 instead of Ed25519. No stable release has it yet, and your existing Ed25519 keys keep working.
> - **Neither change is post-quantum.** P-384 is a classical stopgap while real post-quantum authentication matures.

In [my previous post](/blog/did-ai-break-rsa-len-adleman-pqc/), I covered why you shouldn't panic over "AI broke RSA" rumors, and why the federal and industry post-quantum warnings are still a real wake-up call.

On December 3, 2026, two separate parts of our daily infrastructure made concrete moves on the exact same day. **Google Chrome** announced plans to stop trusting ECDSA P-256 (`secp256r1`) CA keys, and **OpenSSH** committed an upstream change switching default `ssh-keygen` keys from Ed25519 to ECDSA NIST P-384.

Two different protocols, yet the direction is identical. Both ecosystems are widening their classical security margins toward 384-bit curves while true post-quantum authentication matures across existing fleets. On the web, that means Merkle Tree Certificates (MTCs). In SSH, it means hybrid ML-DSA.

## Part 1: Chrome Plans to Stop Trusting ECDSA P-256 CA Keys

[Google announced](https://blog.google/security/keeping-https-connections-safe-in-chrome/) (also covered by [Ars Technica](https://arstechnica.com/security/2026/12/chrome-will-stop-trusting-popular-https-certificates-in-march/)) that **as of March 15, 2027, Chrome intends to stop trusting HTTPS certificates that chain to CA keys using ECDSA P-256 (`secp256r1`)**. If a site still chains to a P-256 CA after that date, Chrome plans to show visitors a full-page security warning.

One important distinction before you start replacing certificates: **this rule targets Intermediate CA and Root CA keys, not your site's leaf key.** Having an ECDSA P-256 leaf certificate does not trigger the block. Google does strongly encourage moving server keys off P-256 and enabling hybrid `X25519MLKEM768` key exchange, but that is separate from the March deadline.

The replacement certificate must come from a CA that does not use a P-256 key. Google says it should ideally be CNSA 1.0 compliant (such as P-384 or RSA-3072 and up).

This is not a niche issue. [BleepingComputer's analysis](https://www.bleepingcomputer.com/news/security/google-chrome-to-block-ecdsa-p-256-ca-certs-amid-cryptography-warnings/) found that about 27.5% of the roughly 629M publicly trusted TLS certificates issued in November 2026 were signed by a P-256 issuing CA, across 64 such CAs. That explains why so many Google- and Cloudflare-fronted sites show up in the check.

### How to Check Your Certificate Chain

Which method should you use? The browser check is fastest and the closest match to what Chrome sees. The OpenSSL check is best for scripts and automation. The PowerShell check shows your local Windows trust store.

**Option 1: Browser Check (Fastest, Matches Chrome's Trust Store)**

1. Open your site in Chrome or Edge and click the **View site information** icon next to the URL.
2. Select **Connection is secure** > **Certificate is valid**, then open the **Details** tab.
3. Click the **Intermediate CA** and **Root CA** rows in the hierarchy (ignore the top Leaf row) and check the **Public Key** field for `ECC (256 Bits)` or `secp256r1`.

**Option 2: PowerShell (Checks Against Your Local Windows Trust Store)**

_(Note: This uses Windows PowerShell 5.1. The `ServicePoint.Certificate` property comes back empty in PowerShell 7+.)_

```powershell
$d = "heantee.foo"
try { Invoke-WebRequest "https://$d" -UseBasicParsing -ErrorAction Stop | Out-Null } catch {}
$chain = New-Object Security.Cryptography.X509Certificates.X509Chain
$null = $chain.Build([Net.ServicePointManager]::FindServicePoint("https://$d").Certificate)

$chain.ChainElements | ForEach-Object {
    $c = $_.Certificate
    $key = [Security.Cryptography.X509Certificates.ECDsaCertificateExtensions]::GetECDsaPublicKey($c)
    if (-not $key) { $key = [Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPublicKey($c) }
    [PSCustomObject]@{
        Subject   = ($c.Subject -split ',')[0]
        Algorithm = "$($c.PublicKey.Oid.FriendlyName) ($($key.KeySize)-bit)"
    }
}
```

**Option 3: Bash (Checks the Chain Sent by Your Server)**

_(Note: OpenSSL prints `secp256r1` / P-256 as `prime256v1`.)_

```bash
D=heantee.foo
openssl s_client -connect "$D:443" -servername "$D" -showcerts </dev/null 2>/dev/null \
  | openssl storeutl -noout -text -certs /dev/stdin 2>/dev/null \
  | grep -E "Subject:|ASN1 OID:|Public-Key:"
```

### Turns Out, My Own Site Is Affected

I ran both checks against `heantee.foo`, and sure enough, my site uses one of the affected chains:

![PowerShell output showing the leaf, the WE1 intermediate and a GlobalSign root, all ECC 256-bit](../../assets/P-256_ps_output.png)

_WE1 = ECC (256-bit) → affected._

![OpenSSL output showing the WE1 intermediate with prime256v1 and GTS Root R4 with secp384r1](../../assets/P-256_bash_output.png)

_WE1 = prime256v1 → affected._

Notice why the two outputs show different roots. PowerShell builds the chain using your local Windows trust store, resolving `WE1` up to `GlobalSign ECC Root CA - R4`. (The script trims each subject at the first comma, so the output only shows `CN=GlobalSign`.) OpenSSL prints what the server sends, which ends at `GTS Root R4`, a root that uses `secp384r1`. Chrome uses its own root store, so the decisive finding is the issuing Intermediate CA: Google Trust Services `WE1`, which signs with a P-256 key.

### What I Plan to Do Next

Since `heantee.foo` runs behind Cloudflare's managed edge certificates, I do not manually upload leaf certificates. That makes the fix straightforward, as long as I verify it rather than assuming it happens silently:

- **Monitor automatic CA rotation:** Google Trust Services has shifted default issuance to RSA chains under `GTS Root R1` while deploying P-384 intermediates, and Let's Encrypt's ECDSA intermediates already use P-384. Once GTS and Cloudflare complete the switch, my next scheduled 90-day renewal should rotate off `WE1` automatically. One side effect to watch: my leaf certificate may change from ECDSA to RSA along the way.
- **Check CA settings first, and only toggle Universal SSL off-peak:** I have a reminder set for late January 2027 to re-run the check. If `WE1` is still in the chain, I will check Cloudflare's dashboard or Universal SSL API settings first. If I need to disable and re-enable Universal SSL to force a re-issuance, I will do it off-peak, since toggling it can cause a brief HTTPS outage.
- **Verify both ECDSA and RSA chains:** CDNs can serve different chains depending on the client, so once the cert rotates, I will verify both paths via SSL Labs alongside my CLI checks.
- **Keep `X25519MLKEM768` enabled and watch for MTCs:** Hybrid post-quantum key exchange protects traffic today, while Merkle Tree Certificates (expected from CAs in early 2027) will handle post-quantum authentication.

## Part 2: OpenSSH Commits ECDSA NIST P-384 as the New `ssh-keygen` Default

On the exact same day, OpenSSH developer Damien Miller committed a tiny patch to `ssh-keygen.c` ([commit `5b63da2`](https://github.com/openssh/openssh-portable/commit/5b63da2) in `openssh-portable`, and the matching change in OpenBSD-current, as [covered by undeadly.org](https://www.undeadly.org/cgi?action=article;sid=20261205121940)). It changes two constants: `DEFAULT_KEY_TYPE_NAME` goes from `ed25519` to `ecdsa`, and `DEFAULT_BITS_ECDSA` goes from `256` to `384`. Default RSA key sizes stay unchanged at 3,072 bits.

A follow-up commit on the same day reordered the default signature algorithm preferences ([commit `0b47a8f`](https://github.com/openssh/openssh-portable/commit/0b47a8f)). The hybrid `ssh-mldsa44-ed25519` now comes first and `ecdsa-sha2-nistp384` second, ahead of standalone `ssh-ed25519`. A day later, on December 4, OpenSSH added initial support for composite `ssh-mldsa87-p384` ([commit `fc6f265`](https://github.com/openssh/openssh-portable/commit/fc6f265)). That type is not enabled by default yet.

Before anyone starts panicking about Ed25519 being "broken," keep three facts straight:

1. **No stable OpenSSH release has this change yet.** As of December 7, 2026, the latest stable release is `10.6p2`, which still defaults to Ed25519. The change will land in a future release.
2. **Existing Ed25519 keys still work.** This commit only changes what bare `ssh-keygen` generates when you omit `-t`. It does not deprecate `ssh-ed25519` or lock out your current `~/.ssh/id_ed25519` keys.
3. **SSH user keys are for authentication, not session encryption.** "Harvest now, decrypt later" targets key exchange, where OpenSSH already defaults to hybrid `mlkem768x25519-sha256`. For interactive login keys, migration can wait until a cryptographically relevant quantum computer gets close. Long-lived signatures, such as SSH certificates, deserve earlier attention.

### Where This Will Actually Bite Teams

Even without an emergency revocation, a silent default change in `ssh-keygen` will trip up real workflows once Linux distributions pick up the next OpenSSH release:

- **Automation and onboarding scripts:** Any provisioning script, Ansible playbook, or developer setup doc that runs bare `ssh-keygen` and then looks for `~/.ssh/id_ed25519` will break once `ssh-keygen` starts writing `~/.ssh/id_ecdsa` instead.
- **Cloud and Git platform support:** GitHub and GitLab accept `ecdsa-sha2-nistp384`. Some cloud platforms, notably AWS EC2 key pairs and Azure DevOps, still reject ECDSA keys in favor of RSA or Ed25519.
- **Strict `sshd_config` allowlists:** Bastion and jump hosts with tight `PubkeyAcceptedAlgorithms` or `HostKeyAlgorithms` lists may reject `ecdsa-sha2-nistp384` unless explicitly permitted.

### What to Do Now for SSH

- **Do not rush-rotate existing Ed25519 keys:** There is no public evidence that Ed25519 is broken.
- **Pin `-t` and `-f` in every script:** Update automation and internal docs to call `ssh-keygen -t ed25519 -f ...` (or `-t ecdsa -b 384 -f ...`) explicitly, so you never rely on upstream defaults.
- **Audit `PubkeyAcceptedAlgorithms` across your fleet:** Check your `sshd_config` templates (`ssh -Q PubkeyAcceptedAlgorithms`) before OS upgrades roll out, so P-384 keys are not blocked where you intend to allow them.
- **Test hybrid ML-DSA only where your build supports it:** Run `ssh -Q key | grep -i mldsa` first. If it lists `ssh-mldsa44-ed25519`, you can try `ssh-keygen -t mldsa44-ed25519` in non-critical environments. If the output is empty, wait for a release that includes it or use a development build.

## Where This Leaves Us

Neither change makes your TLS or SSH setup quantum-safe. Both buy classical breathing room while post-quantum authentication matures. The real takeaway from this week is to make your certificate renewals, CDN settings, and SSH key-generation scripts explicit and automated, so algorithm changes become routine config updates rather than fire drills.

|                     | Chrome                                                               | OpenSSH                                               |
| ------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| **What changes**    | Distrust of ECDSA P-256 CA keys                                      | `ssh-keygen` default moves to ECDSA P-384             |
| **When**            | March 15, 2027                                                       | Next release, not yet scheduled                       |
| **Who is affected** | Sites whose chain includes a P-256 CA                                | Scripts and tools that rely on bare `ssh-keygen`      |
| **What to do**      | Check your intermediate and root CAs, then renew from a non-P-256 CA | Pin `-t` and `-f`, and audit `sshd_config` allowlists |

I will re-run my own check in late January 2027 and update this post with what I find. What does your chain look like? Run one of the three checks above and see.
