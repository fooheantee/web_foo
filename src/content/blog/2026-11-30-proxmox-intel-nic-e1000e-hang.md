---
title: "Solid Link Light, Dead Network: Intel NIC Hang on Proxmox"
slug: proxmox-intel-nic-e1000e-hang
description: My Proxmox host went offline with its Ethernet LED still lit. I traced the hang to the Intel I219-LM and e1000e driver and applied a workaround.
category: homelab
pubDate: 2026-11-30T11:39:22.649Z
draft: false
fmContentType: blog
tags:
  - Proxmox
  - Homelab
  - Linux
  - Networking
keywords:
  - Proxmox VE
  - Intel I219-LM
  - e1000e
  - Detected Hardware Unit Hang
  - ethtool
---

# Solid Link Light, Dead Network: A Likely Fix for an Intel NIC Hang on Proxmox

**A Proxmox host, an Intel NIC, and a month of "have you tried unplugging it?"**

Nothing ruins a quiet evening faster than a Healthchecks.io alert telling you your homelab is offline. If your headless server ever drops off the network while its Ethernet port LED stays stubbornly lit, do not assume the operating system crashed.

My Proxmox VE host had developed a frustrating habit. At random times, on random days, it dropped off the network. The Ethernet port LED stayed glowing a solid, reassuring red, and the box was clearly powered. Yet I couldn't reach the Proxmox web console, or any of my containers, even from the same home Wi-Fi.

![Healthchecks.io alert showing ProxmoxVE marked as down](../../assets/networkfreeze-healthcheck.png)
_Healthchecks.io alert for ProxmoxVE going down on 14 Nov at 20:00. This is a different outage from the one in the logs below._

> **TL;DR:** My Proxmox host dropped off the network while its link LED stayed lit. Cause: a transmit hang on the Intel I219-LM with the `e1000e` driver. Workaround: disable TSO, GSO, GRO and EEE on `nic0` and persist it with `post-up` lines.

## Phase 1: Blame the OS

The first few times this happened, I did what most of us do: I rebooted it. The machine came right back, so I assumed it was a random software glitch and moved on.

Then it happened again. And again. At some point, "just reboot it" stops being a fix and becomes a chore.

Because my Lenovo ThinkCentre M80q is tiny, I keep it tucked inside the DB box, the electrical distribution board near the front door of my HDB flat. Walking from my room to the front door every few days just to power-cycle a server gets old fast.

## Phase 2: The cable trick

Out of annoyance, I tried something less drastic before hitting the power button. I unplugged the network cable and plugged it back in.

It felt a bit like blowing into an old Super Famicom cartridge (the SNES, to most of you). It seemed odd, yet it worked immediately. No reboot, no lost uptime. The host came straight back onto the network.

A cable replug fixing a "software" problem is a huge clue, even when it feels like superstition. That single test suggested the operating system wasn't frozen. The problem seemed to sit in the network path instead.

## Phase 3: Stop guessing, start measuring

Healthchecks.io had already been doing its job by alerting me _when_ the outages happened, but it couldn't tell me _why_. With a 1-hour period plus grace time, the alert also arrives late, so it can't give an exact start time.

I opened an AI chat to bounce the symptoms around and narrow down what to check first. I started by confirming the exact Ethernet controller and kernel driver on the host with `lspci -nnk`:

```text
00:1f.6 Ethernet controller [0200]: Intel Corporation Ethernet Connection (11) I219-LM [8086:0d4c]
        Kernel driver in use: e1000e
```

With an onboard Intel I219-LM running on the `e1000e` driver identified, the next step was checking the logs. I had rebooted since that outage, so the hang was in the _previous_ boot's log. I pulled it with `journalctl -k -b -1`.

## Phase 4: The log that gave it away

The previous boot's kernel log was long. One error repeated every two seconds without pause:

```text
Nov 17 21:57:55 pve kernel: e1000e 0000:00:1f.6 nic0: Detected Hardware Unit Hang:
Nov 17 21:57:57 pve kernel: e1000e 0000:00:1f.6 nic0: Detected Hardware Unit Hang:
...
Nov 17 22:33:21 pve kernel: e1000e 0000:00:1f.6 nic0: Detected Hardware Unit Hang:
Nov 17 22:33:21 pve kernel: e1000e 0000:00:1f.6 nic0: NIC Link is Down
Nov 17 22:33:21 pve kernel: vmbr0: port 1(nic0) entered disabled state
Nov 17 22:33:24 pve kernel: e1000e 0000:00:1f.6 nic0: NIC Link is Up 1000 Mbps Full Duplex, Flow Control: Rx/Tx
Nov 17 22:33:24 pve kernel: vmbr0: port 1(nic0) entered blocking state
Nov 17 22:33:24 pve kernel: vmbr0: port 1(nic0) entered forwarding state
```

The excerpt I captured started at `21:57:55` on November 17 and ran until `22:33:21`. The outage lasted at least 35 minutes, and possibly much longer.

Then the final lines told the rest of the story. At `22:33:21`, the kernel logged `NIC Link is Down`. Three seconds later, it logged `NIC Link is Up 1000 Mbps Full Duplex`. That three-second gap was me standing at the DB box, unplugging and replugging the Ethernet cable.

A solid link light only tells you that the cable and the port agree on a physical connection. It says nothing about whether data is moving. On the Intel I219-LM, the chip's transmit queue had stalled completely. The driver kept noticing the hang and never recovered, while the physical port kept its LED lit. The only thing I tried that cleared the jam was a physical link reset.

## Phase 5: The workaround

Feeding that log snippet back to the AI pointed me to a known problem. This is a widely reported problem on Intel I217, I218, and I219 network controllers under Linux.

Normally, **offloading** saves CPU work by batching and splitting network packets. TSO splits outbound packets on the network chip itself, GSO handles segmentation in the Linux kernel, and GRO merges inbound packets on the receive path. The usual explanation is that certain traffic patterns trigger a bug in how the `e1000e` driver handles outbound segmentation, stalling the transmit queue.

The usual workaround is to turn these offloads off and let the CPU do the work. On a modern homelab mini PC, the extra CPU load is negligible at gigabit speeds. I disabled three offload features:

- **TSO** (TCP Segmentation Offload)
- **GSO** (Generic Segmentation Offload)
- **GRO** (Generic Receive Offload)

GRO works on the receive side and is probably not involved. I disabled it as a precaution.

I also disabled **EEE** (Energy Efficient Ethernet) so the port wouldn't drop into low-power states during quiet periods. First, I applied both commands live on the physical interface (`nic0`, not the virtual bridge `vmbr0`) with no reboot:

```bash
ethtool -K nic0 tso off gso off gro off
ethtool --set-eee nic0 eee off
```

Because `ethtool` changes disappear on reboot, I added two `post-up` lines beneath `nic0` in `/etc/network/interfaces` using the full `/sbin/ethtool` binary path:

```text
iface nic0 inet manual
        post-up /sbin/ethtool -K nic0 tso off gso off gro off
        post-up /sbin/ethtool --set-eee nic0 eee off
```

I changed all four settings at once, so if the fix holds, I won't know which exact one solved it.

## Phase 6: A close call before rebooting

Whenever you edit `/etc/network/interfaces`, the biggest risk is introducing a typo that leaves a headless server unreachable on the next boot. Sure enough, I accidentally left a stray colon on the bridge line:

```diff
- auto vmbr0:
+ auto vmbr0
  iface vmbr0 inet static
```

`ifreload -a` printed no errors, even with the colon in the file. I only caught the typo when I read the file line by line before rebooting. Leaving that colon in place would likely have prevented `vmbr0` from coming up after the reboot, sending me back to the DB box with a monitor and keyboard.

## Phase 7: Proof, or at least a start

After a controlled reboot, I verified that all four settings survived startup. I trimmed the output to the relevant lines:

```bash
ethtool -k nic0 | grep -E 'segmentation-offload|generic-receive-offload'
ethtool --show-eee nic0 | grep 'EEE status'
```

```text
tcp-segmentation-offload: off
generic-segmentation-offload: off
generic-receive-offload: off
        EEE status: disabled
```

That proves the settings survive a reboot, though it doesn't yet prove the hang is gone for good. Because this kind of hardware hang can take days or weeks to surface, only uptime, and a quiet Healthchecks.io dashboard, will confirm the fix holds.

A note for myself: Next time a headless box goes quiet with its link light still on, check the previous boot's kernel logs before reaching for the power button.

I'll update this post after 30 days of uptime.
