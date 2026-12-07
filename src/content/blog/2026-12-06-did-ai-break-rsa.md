---
title: "Did AI Break RSA? Len Adleman on What Matters for PQC"
slug: did-ai-break-rsa-len-adleman-pqc
description: Turing Award winner Len Adleman doubts AI broke RSA. Federal and industry statements still urge faster post-quantum migration. Here is what to do first.
category: security
pubDate: 2026-12-06T12:00:00.000Z
draft: false
fmContentType: blog
tags:
  - Post-Quantum Cryptography
  - RSA
  - Cryptography
  - Cybersecurity
keywords:
  - Post-Quantum Cryptography
  - Len Adleman
  - RSA encryption
  - PQC migration
  - X25519MLKEM768
---

_Last updated: December 6, 2026._

> **TL;DR:** Nobody has publicly shown that AI broke RSA, and the U.S. government sees no immediate, widespread threat to current encryption. Still, the clock is real: Chrome plans to act on March 15, 2027, Cloudflare targets full post-quantum by the end of 2027, and some regulators want quantum-resistant key exchange as early as 2027.

A busy week for all of us. First came the hype wave claiming AI had cracked modern encryption (following the lattice-cryptography rumors I debunked in [my previous post](/blog/anthropics-lattice-papers-why-crypto-agility-matters/)), followed by the usual reaction where everyone dismisses the noise and goes back to doing nothing. That complacency is the real headache.

Then came the wake-up call: a federal joint statement from [ONCD, NSA, and CISA](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities), alongside a coordinated [joint statement from Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography). The agencies noted that American AI companies recently shared discoveries affecting the security of some encryption currently in use, though in their current assessment, they see no immediate and widespread threat to existing cryptography. The message was still a collective slap: stop stalling and accelerate migration to Post-Quantum Cryptography (PQC).

The vendors moved too. [Cloudflare](https://blog.cloudflare.com/project-quantum-leap/) pulled its full post-quantum target forward from 2029 to 2027 and reports that 73% of human connections to its network already use post-quantum encryption. [AWS's PQC migration guide](https://aws.amazon.com/security/post-quantum-cryptography/migrating-to-post-quantum-cryptography/) lays out practical steps for upgrading load balancers and PKI.

While the internet was on fire, I found some calm and perspective in Ted Hesser's podcast interview with Turing Award winner and RSA co-inventor **Len Adleman** ([_I Asked an RSA Inventor If AI Could Break His Encryption_](https://www.youtube.com/live/F_amnD9Hw80)). Adleman strongly doubts that AI labs have cracked RSA. There is still no publicly known fast classical factoring algorithm after more than 50 years. At the same time, he argues AI combined with proof-checking tools like Lean has already blown past human mathematicians in theoretical math, comparing this moment to a new evolutionary kingdom ("Computa").

![How RSA works and where Adleman stands on the AI rumors](../../assets/rsa_len_adleman.png)
_Generated with AI and reviewed against the Ted Hesser Podcast interview._

**The clocks that matter:**

- **March 15, 2027:** Chrome plans to stop trusting ECDSA P-256 CA keys (details in my next post).
- **End of 2027:** Cloudflare's target to be fully post-quantum.
- **2027 to 2029:** The earliest regulator deadlines for quantum-resistant key exchange and authentication, according to AWS's summary.

## What This Actually Means for Security Teams

Splitting the rumor mill from reality leaves two practical takeaways:

- **Don't panic, but PQC is not a 2030s problem:** The real risk today isn't an AI model instantly factoring a 2048-bit key. For encryption and key exchange, the active threat is "harvest now, decrypt later": adversaries capture encrypted traffic today and decrypt it once a large, fault-tolerant quantum computer exists. Long-lived infrastructure that takes years to upgrade makes this worse.
  - Signatures and certificates cannot be harvested and decrypted later, so their deadline is before a capable quantum computer arrives.
  - For long-lived roots of trust (firmware, devices, code signing), that window is already close enough to plan for.
- **Prioritize crypto agility over algorithm lock-in:** Whether the pressure comes from quantum hardware or future mathematical breakthroughs, hardcoding cryptographic assumptions into custom software, legacy appliances, and vendor contracts is what leaves organizations exposed.

If you haven't started your cryptographic inventory yet, start here:

1. **Map where RSA and ECC keys live** across your TLS endpoints, SSH infrastructure, APIs, and code-signing pipelines.
2. **Enable hybrid key exchange** (such as `X25519MLKEM768`) on load balancers, CDNs, and gateways that support it. It requires TLS 1.3—set the TLS policy explicitly so defaults do not fall back to older settings, and test with your firewalls and proxies first. [my previous link for your reference](/blog/post-quantum-tls-don-certificates-start/)
3. **Audit your certificate chains and SSH key defaults** ahead of upcoming vendor changes, which I will walk through in my next post.

_(Next up: the infrastructure fallout from this same wave. Chrome plans to stop trusting ECDSA P-256 CA keys on March 15, 2027, and OpenSSH has committed a change that makes ECDSA NIST P-384 the default for new `ssh-keygen` keys. Both moves push away from 256-bit ECC, though P-384 is a classical stopgap, not post-quantum. As of December 6, 2026, no stable OpenSSH release has the change, and existing Ed25519 keys are not affected. I'll show how to check whether your own setup is affected.)_
