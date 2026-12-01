---
title: "Anthropic's Lattice Papers: Why Crypto Agility Matters"
slug: anthropics-lattice-papers-why-crypto-agility-matters
description: Anthropic didn't break ML-KEM or ML-DSA, and you shouldn't pause your TLS migration. Here is what CIRG found and why crypto agility matters more now.
category: security
pubDate: 2026-12-01T16:01:21.082Z
draft: false
fmContentType: blog
tags:
  - pqc
  - cryptography
  - tls
  - crypto-agility
keywords:
  - post-quantum cryptography
  - anthropic lattice papers
  - ml-kem
  - crypto agility
---

A few weeks ago, I wrote about how you can turn on [post-quantum TLS key exchange](/blog/post-quantum-tls-don-certificates-start/) today without waiting to reissue a single certificate. Naturally, the internet then spent last weekend convinced that an AI lab had broken modern encryption.

One rumour in particular got people’s attention: had an AI lab found a way to break RSA? That was the speculation before the papers were public.

On November 30, Anthropic published four mathematical papers on lattice cryptography. The same day, the Cryptography Incident Review Group (CIRG) published an initial assessment. The reality is less cinematic and more interesting.

**The short version:** Nobody broke ML-KEM or ML-DSA, the papers aren't about RSA at all, and these findings aren’t a reason to pause your post-quantum migration or undo the hybrid TLS setup from my last post. Still, they change how I’d build the migration.

> A note on sources: I haven’t read Anthropic’s four papers. For what the research found and what it means for today’s standards, I’m relying on [CIRG’s initial assessment](https://cirg.org/statements/1/). The recommendations about how I’d run a TLS migration are my own unless I attribute them to CIRG or another source.

## Who checked the claim?

Anthropic shared its results with several CIRG members on November 16, two weeks before going public. CIRG describes itself as an independent group of cryptographers who review and help navigate cryptanalytic advances. Their assessment gave engineers something better to work with than social media speculation.

CIRG asked the question that matters to anyone deploying these standards: what would this new method actually cost against the versions we use?

Their answer was striking. Against today's standardized settings for ML-KEM (which establishes shared secrets) and ML-DSA (which creates digital signatures), the new method needs vastly more computation than the best attacks already known. Those older attacks are already far beyond practical reach. CIRG says that even 2<sup>1000</sup> quantum operations would fall far short of what the attack needs against the smallest standardized settings, ML-KEM-512 and ML-DSA-44.

## What Anthropic actually found

A lattice is a regular arrangement of points that can extend across many dimensions. Lattice cryptography relies on mathematical problems involving these points that are believed to be hard to solve. ML-KEM and ML-DSA use structured lattices: their extra algebraic structure helps make the schemes efficient, but it also gives researchers something specific to study. Unstructured designs lack the particular structure this result uses.

The headline result is a new quantum algorithm for certain structured lattice problems. As each structured component gets larger, with the number of components held fixed, the cost of the new attack grows more slowly than for previously known approaches. That's a change in the long-run theoretical picture, not a cheaper attack at today's settings.

Here's the detail that's easy to miss. The algorithmic advantage appears as each underlying mathematical component (the polynomial ring degree, _n_) gets larger. ML-KEM and ML-DSA keep each component fixed at the same size (_n_ = 256) and reach higher security levels by stacking more of those components together (increasing the module rank). So "the attack scales better" does not translate directly into "the higher-security versions are easier to break."

### What changed and what didn’t

- **RSA and elliptic-curve cryptography:** The papers didn’t target them. The original reason to migrate hasn’t changed.
- **ML-KEM and ML-DSA:** The new attack scales better in theory, but it costs far more at today’s settings than attacks researchers already knew about.
- **Unstructured lattices:** Anthropic reported no faster quantum attack on mainstream systems based on these designs. Other findings strengthened their theoretical foundations. That’s a reason to keep studying alternatives, not a reason to switch today.

The open question is whether researchers can turn this insight into a cheaper attack on the parameters people actually deploy. CIRG expects the attack to improve over time, though that practical result hasn't been shown.

One more detail I liked: CIRG says it used AI models to help optimize the attack and estimate its cost. AI is now on both sides of the cryptanalysis table.

## Three myths worth clearing up

**"Post-quantum encryption is already broken."**
No. The finding concerns certain structured lattice problems, not all post-quantum cryptography. CIRG's assessment found nothing that compromises ML-KEM or ML-DSA. Also, ML-DSA is a digital signature standard, not an encryption standard.

**"We're just waiting for a big enough quantum computer."**
That misses the more important comparison. Even on paper, the new method is far more expensive at current settings than attacks researchers already knew about. The real question is whether the algorithm itself can improve enough to change that.

**"We should pause the migration until the research settles."**
CIRG recommends the opposite. Pausing leaves systems on RSA and elliptic curve cryptography, which a future quantum computer could break with far fewer resources than this new method needs. The UK's National Cyber Security Centre (NCSC) reached the same conclusion: its advice is unchanged, including its target to complete the highest-priority migration activities by 2031 and complete the broader migration by 2035.

## The good news and the uncomfortable news

**The good news:** CIRG reports no improvement in classical (non-quantum) attacks on mainstream lattice systems.

**The uncomfortable news:** Researchers now have a new way to use the algebraic structure against some lattice problems. They don’t yet have a cheaper attack on the standards we deploy, but this is a reason to keep testing those standards and invest in alternatives.

## What to do now

- **Keep the migration moving.** Track key establishment and signatures separately, so you know which part of the migration each change addresses.
- **Choose a security level your application can support.** CIRG recommends the highest one each application can support. In TLS, that doesn't mean changing the ML-KEM parameter set inside an existing group: `X25519MLKEM768` already specifies ML-KEM-768. A different group requires support from both endpoints.
- **Know what hybrids buy you.** With a properly designed hybrid key exchange, the shared secret can remain secure if one component is broken but the other holds. That doesn't make an ECDSA certificate post-quantum. And when CIRG calls for diversity, the point is to avoid relying on the same mathematical foundation everywhere.

## The real takeaway: build for crypto agility

I wouldn't read Anthropic's papers as a reason to avoid ML-KEM or ML-DSA. I'd read them as a reminder that mathematical assumptions evolve over decades, and building systems hardcoded to a single algorithm is a trap.

Crypto agility means designing your infrastructure so you can swap cryptographic algorithms without tearing down and rebuilding your stack. There is a big difference between adopting today's NIST standards and making it painful to change them tomorrow.

In practice, crypto agility comes down to operational habits you can start building right now:

- **Map your cryptographic inventory.** Know where algorithms and key exchange groups are configured across load balancers, proxies, APIs, and internal services, and know who owns each change.
- **Keep TLS and PKI configurations modular.** Decouple key exchange from certificates, just like deploying `X25519MLKEM768` alongside existing ECDSA certificates in TLS 1.3 so each layer can move on its own timeline.
- **Automate certificate lifecycles.** Manual certificate renewals turn a routine algorithm rotation into a multi-month fire drill.
- **Rehearse the swap.** Test interoperability with alternative choices your stack and clients support, roll out configuration changes in stages, and verify what your endpoints actually negotiate in production.

Use ML-KEM and ML-DSA where they fit. Move faster where your team is ready, but make sure you can test and replace what you deploy.

The goal of this migration isn't to make our last cryptographic change. It's to make the next one easier.

## Sources

- Anthropic, Formal Math Repository (original papers, linked for reference): [https://github.com/anthropics/formal-math/tree/main/lattices/papers](https://github.com/anthropics/formal-math/tree/main/lattices/papers)
- Cryptography Incident Review Group (CIRG), "Initial Assessment of Anthropic's Findings on Lattice Cryptography" (November 30, 2026): [https://cirg.org/statements/1/](https://cirg.org/statements/1/)
- UK National Cyber Security Centre (NCSC), "NCSC statement on recent post-quantum cryptography research" (December 1, 2026): [https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research](https://www.ncsc.gov.uk/news/ncsc-statement-on-recent-post-quantum-cryptography-research)
- Malwarebytes, "Can AI break post-quantum encryption? Here's what Anthropic found" (December 1, 2026): [https://www.malwarebytes.com/blog/ai/2026/12/can-ai-break-post-quantum-encryption-heres-what-anthropic-found](https://www.malwarebytes.com/blog/ai/2026/12/can-ai-break-post-quantum-encryption-heres-what-anthropic-found)
- The Register, "Phew: AI hasn't broken encryption and thrown the world into chaos" (December 1, 2026): [https://www.theregister.com/security/2026/12/01/phew-ai-hasnt-broken-encryption-and-thrown-the-world-into-chaos/5313561](https://www.theregister.com/security/2026/12/01/phew-ai-hasnt-broken-encryption-and-thrown-the-world-into-chaos/5313561)
- UK NCSC, [Timelines for migration to post-quantum cryptography](https://www.ncsc.gov.uk/guidance/pqc-migration-timelines)
- IETF, [Post-quantum hybrid ECDHE-MLKEM key agreement for TLS 1.3](https://datatracker.ietf.org/doc/html/draft-ietf-tls-ecdhe-mlkem-03)
