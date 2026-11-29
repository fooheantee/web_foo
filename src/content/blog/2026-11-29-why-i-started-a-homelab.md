---
title: "Life Isn't Fun Without Drama: Why I Started a Homelab"
slug: why-i-started-a-homelab
description: How an overambitious NAS wish list, rising drive prices, and a out-of-stock NVMe turned a refurbished Lenovo M80q Tiny into my Proxmox VE homelab.
category: homelab
pubDate: 2026-11-29T05:24:51.850Z
draft: false
fmContentType: blog
tags:
  - Homelab
  - Proxmox
  - Self-Hosting
  - Hardware
keywords:
  - homelab
  - Proxmox VE
  - Lenovo ThinkCentre M80q Tiny
  - home server
  - self-hosting
---

I just finished adding category labels and a sort button to this blog. It was a small weekend UI tweak, yet it triggered a bigger realization: I have been writing about my website setup for months without ever telling the story of how my homelab actually started.

Most homelab posts read like clean architecture diagrams planned from day one. Mine started with an overambitious wish list, a wallet-induced reality check, and a seller run out of new hard drive. Here is how a canceled storage project turned into my favorite playground.

## The Dream: Saying Goodbye to the Cloud

Like most self-hosting journeys, mine began with a grand wish list. On paper, I was going to build one quiet machine at home and replace half my digital subscriptions overnight:

- **Media streaming:** Run Plex or Jellyfin to stream my own library.
- **Photo storage:** Replace Google Photos with Immich.
- **Cloud drive:** Replace Google Drive with Nextcloud.
- **Ad blocking:** Filter ads across my entire home network using Pi-hole or AdGuard Home.
- **Smart home:** Automate lights and sensors with Home Assistant.

Somewhere along the way, scope creep kicked in. Since I was running a server at home anyway, why not host my personal website on it too?

Spoiler: you are reading this on my website right now, and it is still not hosted on my homelab. That alone tells you how the original plan went.

## Reality Hits: The True Cost of Storage

My initial blueprint centered on a home media server and a NAS. Then I checked current hard drive and RAM prices, closed the browser tabs, and put my wallet away.

The bigger lesson was not the sticker price of one machine, it was the math behind data safety. Even if I built a NAS with RAID, redundancy is not a backup. If a power surge or ransomware hits the box, RAID just copies the disaster across every disk simultaneously.

Doing it properly meant buying two to four high-capacity drives (8TB to 16TB each) for the primary box, plus an off-site copy somewhere else. Overnight, my "simple" home server doubled in cost and complexity.

## Plan B: Refurbished Hardware and a Spare-Parts Drawer

Instead of shelving the whole idea, I scaled down. I ordered a refurbished Lenovo ThinkCentre M80q Tiny mini PC, it's an Intel Core i7 (10th Gen) machine with 32GB of RAM and paid in full.

Then the drama started. The seller messaged to say they had run out of new NVMe drives. Rather than cancel the order, we agreed on a partial refund for the missing storage. I ended up paying SGD 568 for a capable, palm-sized workstation with zero storage inside.

To get it booting, I raided my own spare-parts drawer:

- **Primary drive:** A 1TB NVMe SSD pulled from my desktop PC.
- **Secondary drive:** A 240GB SATA SSD salvaged from an old MacBook.

I ran the old MacBook SSD through CrystalDiskInfo to check its wear level, and the health status came back clean. It was not glamorous, and nothing matched, but two idle drives got a second life without costing me another cent.

![salvaged SATA SSDs](../../assets//homelab_sata.png) Salvaged SATA SSDs
![salvaged NVMe SSDs](../../assets//homelab_nvme.png) Salvaged NVMe SSDs

## Choosing the OS: Proxmox vs. TrueNAS vs. ZimaOS

With the hardware cobbled together, I needed an operating system. I narrowed the field down to three popular options:

| Feature            | Proxmox VE                                       | TrueNAS                                    | ZimaOS                                    |
| :----------------- | :----------------------------------------------- | :----------------------------------------- | :---------------------------------------- |
| **Main purpose**   | Virtualization (virtual machines and containers) | Storage and network file sharing           | Plug-and-play personal cloud              |
| **Best for**       | Testing labs and running many isolated systems   | Large drive pools, ZFS, and data integrity | Beginners wanting a fast, app-store setup |
| **Learning curve** | Medium                                           | Medium to high                             | Low                                       |
| **Flexibility**    | Very high                                        | Moderate                                   | Limited                                   |

## Why I Chose Proxmox VE

My personal motto is simple: life isn't fun without drama. A storage-first operating system like TrueNAS or ZimaOS would have been safe, tidy, and sensible. That was the exact problem.

I did not want a quiet appliance; I wanted a true lab where I could spin up an Active Directory domain controller, test security configurations, and break things on purpose. On Proxmox VE, I can misconfigure an entire network at midnight, roll back a snapshot in seconds, and try again. A catastrophic mistake costs me a coffee break instead of a ruined weekend.

One surprise came right after setup: running lightweight Linux containers on that 10th-Gen i7 felt so snappy that it made my main desktop feel sluggish by comparison. It actually motivated me to debloat my Windows installation the following week.

My media server and NAS plans are not dead, they are just parked until drive prices and my budget agree.

## What's Next

For now, I am documenting this lab as I build and break it. If you want a step-by-step walkthrough of a specific setup or if you are building a budget homelab of your own and want to compare notes, just reach out and message me.
