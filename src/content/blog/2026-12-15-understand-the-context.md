---
title: Before You Recommend a Solution, Understand the Context
slug: before-you-recommend-a-solution-understand-the-context
description: Why textbook file-sharing advice fails in practice, and why devices, budgets, and compliance constraints matter more than picking a shiny tool.
category: security
pubDate: 2026-12-16T16:03:17.592Z
draft: false
fmContentType: blog
tags:
  - Data Loss Prevention
  - File Sharing
  - Security Architecture
  - Enterprise Security
keywords:
  - Data Loss Prevention
  - Secure File Sharing
  - Netskope DLP
  - IBM Aspera
  - OneDrive External Sharing
---

I was laughed at recently during a discussion about sharing sensitive files with an external party. My crime? Mentioning the classic two-step: send a password-protected attachment in one email, then send the password in a second email or text message.

To be fair, I get why people chuckle. In cybersecurity circles, that workflow feels like bringing a flip phone to new iPhone launch. We have modern cloud platforms, expiring links, and automated encryption now. Suggesting a zipped file with a separate password sounds like a relic from 2010.

The critics are not wrong about the weaknesses. They just skip a much more important question: **what is the context?** Before dismissing how someone moves data or pitching a shiny replacement, you need to understand the constraints they are working under.

## The Two-Step Password Method: Why Security Teams Cringe

Let's be honest here, sending a password-protected file is still better than sending a plain, unencrypted attachment. If an email is intercepted in transit or left open on a shared screen, at least the file is not immediately readable.

Even that depends heavily on how the file is protected. Modern AES-256 encryption (available in current Office files, PDFs, and tools like 7-Zip) holds up well if you use a strong passphrase. Legacy ZIP encryption (ZipCrypto) has known weaknesses, and a guessable password undoes even good encryption, leaving you with little more than a polite sign saying "please don't open."

Beyond encryption strength, the two-step approach still has real operational and security flaws:

- **The password often travels the same path.** Sending the file and the password by email means anyone with access to either mailbox (yours or the recipient's) holds both keys. Moving the password to SMS or a messaging app reduces that overlap slightly, though mobile channels carry their own exposure risks.
- **One typo ruins the whole setup.** If you mistype an address and send the attachment to the wrong recipient, there is a good chance you will send the follow-up password to the exact same person.
- **Security tools fly blind.** Antivirus scanners and Data Loss Prevention (DLP) tools, which inspect outgoing data for sensitive information, cannot read inside an encrypted archive without the password.
- **It looks like an attack.** Threat actors routinely hide malware inside password-protected ZIP files to bypass email filters. Because of that, many recipient email gateways (the filtering layer in front of inboxes) automatically quarantine or block encrypted attachments, leaving your legitimate file stuck in limbo.
- **Zero control after hitting Send.** Once the email leaves your server, you cannot revoke access, set an expiry date, or see whether the recipient downloaded the file. Copies pile up across mailboxes, local downloads, backups, and forwarded threads.

## Better Ways to Send a File

When you have the freedom to design a workflow from scratch, the guiding principle is simple: **share a link, not a file.**

Instead of pushing static copies into someone else's inbox, modern file sharing keeps the data in one controlled location. Regardless of the platform you pick, look for four core capabilities: an expiry date, recipient verification (proving the person opening the link is who you intended), access logs, and the ability to revoke access immediately.

Depending on what you are moving, several categories fit that bill:

- **Enterprise sync-and-share platforms** (OneDrive, SharePoint, Google Drive) for everyday document collaboration.
- **Managed File Transfer (MFT) tools**, designed for large datasets, automation, and strict audit trails.
- **Dedicated secure share links or upload portals** for when external partners need to submit or retrieve files without full workspace accounts.
- **Policy-based encrypted email**, where your gateway scans the message first and then encrypts it automatically before it leaves your organisation.

None of these wins in every scenario. The moment you step out of a textbook and into a real organisation, context changes the answer.

## Context Changes the Answer

### 1. IBM Aspera: When the Customer Sets the Rules

At a previous organisation, we used IBM Aspera, a high-speed file transfer product, to exchange files with an external partner. Bring up Aspera in a casual tech chat today, and someone will almost certainly call it outdated, heavy, or overkill compared to modern cloud portals.

That reaction misses the point: the customer explicitly approved and mandated Aspera. In enterprise business-to-business (B2B) environments, you do not walk into a regulated partner's workflow and demand they switch to your favourite cloud tool just because it has a nicer interface. When a customer dictates the transfer mechanism, your job is to run that approved tool securely, not preach alternatives.

### 2. Netskope DLP in API Mode: Working With Humans, Not Against Them

During my consulting days, I worked with an early childhood care and education provider backed by a large social enterprise. Their teachers frequently used personal mobile phones (BYOD, or "bring your own device") to coordinate day-to-day operations.

To monitor data movement, the organisation deployed Netskope DLP, a cloud security product, in API mode. Understanding why requires looking at the two main ways DLP works:

- **Inline mode (via proxy or endpoint agent):** Traffic passes through a checkpoint before it leaves, either a middleman server (a proxy) or software installed on the device (an agent). It can inspect and block risky uploads in real time.
- **Out-of-band mode (via API):** The security tool connects directly to the cloud app, in this case Gmail, and inspects messages after they hit the Sent folder. It logs events and triggers alerts, rather than stopping the email before delivery.

```mermaid
flowchart LR
    subgraph Inline["Inline mode (proxy or agent)"]
        direction LR
        I1["User sends file"] --> I2{"DLP checkpoint"}
        I2 -- "Allowed" --> I3["Delivered"]
        I2 -- "Risky" --> I4["Blocked before delivery"]
    end

    subgraph OOB["Out-of-band mode (API)"]
        direction LR
        O1["User sends file"] --> O2["Delivered"]
        O2 --> O3["DLP reads Sent folder via API"]
        O3 --> O4["Alert to SOC"]
        O4 --> O5["Coach the user"]
    end
```

Security purists love to point out that API mode is not real-time prevention. Technically, they are right, but forcing heavy endpoint agents or mobile proxies onto teachers' personal phones was a non-starter.

When a teacher emailed a file externally, an alert went to the SOC. Instead of locking accounts or punishing staff, the team reached out and coached the teacher on the right way to share files. In an environment built on trust, **educating users usually works far better than punishing them.**

### 3. The "Just Enable It" Trap

Whenever someone waves away file-sharing friction with "just use X," it helps to ask the follow-up questions they skipped:

- **OneDrive:** Do you turn on external sharing for everyone across the tenant (your organisation's Microsoft 365 account)? Or do you lock it down and make users raise a ticket each time? Then who removes that access later, and how do you clear the backlog before frustrated users go back to emailing attachments?
- **SharePoint:** Are you ready to manage external sharing permissions and lifecycle reviews for every single project site?
- **Microsoft Purview DLP:** Does your budget actually cover the DLP features you need, not just the basic ones?
- **Dropbox or third-party transfer tools:** If staff start using external platforms freely, are you prepared to stand up a whole new DLP and governance programme around them?

### 4. When Password-Protected Attachments Are Outright Banned

While some teams rely on password-protected files for basic protection, other companies strictly forbid them at the email gateway. If the gateway cannot open the attachment, it cannot scan for malware, enforce DLP rules, or index the contents for legal archiving and eDiscovery (the legal process of finding and producing electronic records).

A practice that serves as a rough workaround in one environment is an explicit policy violation in another, and vice versa.

## Matching the Method to the Environment

| Environment constraint                     | Practical approach                       | Why it fits                                                                      |
| :----------------------------------------- | :--------------------------------------- | :------------------------------------------------------------------------------- |
| Strict B2B partner mandate                 | Approved MFT (e.g., IBM Aspera)          | Satisfies external compliance and audit requirements without friction.           |
| BYOD workforce / high-trust culture        | Out-of-band API DLP + user coaching      | Provides visibility without intrusive device agents; turns alerts into training. |
| Managed corporate devices & M365/Workspace | Expiring, recipient-verified share links | Keeps files centralised with revocation and audit logs intact.                   |
| Regulated email-only workflows             | Gateway-enforced email encryption        | Lets security tools scan and archive content before encrypting at the edge.      |

So the next time someone says "just use X," try asking three things first:

- Who are the users, and what devices do they use?
- Does a customer, regulator, or policy already dictate the tool?
- What can we afford to run, and who will own it afterwards?

```mermaid
flowchart LR
    A["Someone says<br/>'just use X'"] --> Q["Ask about context first<br/>1. Who are the users and what devices?<br/>2. Who dictates the tool?<br/>3. What can we afford to run and own?"]
    Q --> B["Strict partner mandate<br/>Approved MFT, e.g. IBM Aspera"]
    Q --> C["BYOD, high-trust culture<br/>API DLP + user coaching"]
    Q --> D["Managed devices, M365/Workspace<br/>Expiring, recipient-verified links"]
    Q --> E["Regulated, email-only<br/>Gateway-enforced encryption"]

    classDef start fill:#fde8e8,stroke:#c0392b,color:#222
    classDef ask fill:#fff4d6,stroke:#d4a017,color:#222
    classDef answer fill:#e3f2e9,stroke:#2e8b57,color:#222
    class A start
    class Q ask
    class B,C,D,E answer
```

Good security rarely starts with picking the newest tool. It starts with those answers, and with thinking through what happens when the workflow breaks on a Monday morning. Once you understand the context, that "outdated" choice usually makes a lot more sense.
