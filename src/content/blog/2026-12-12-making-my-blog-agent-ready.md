---
title: "Making My Blog Agent-Ready: JSON-LD, /llms.txt & Scanners"
slug: making-my-blog-agent-ready
description: How I added a JSON-LD graph, a static /llms.txt, and Cloudflare AI crawler blocks to my Astro site, and why two AI-readiness scanners disagreed.
category: dev
pubDate: 2026-12-12T06:14:35.788Z
draft: false
fmContentType: blog
tags:
  - Astro
  - Cloudflare
  - JSON-LD
  - SEO
  - AI Crawlers
keywords:
  - Astro
  - Cloudflare
  - JSON-LD
  - llms.txt
  - AI Crawlers
---

In my [last post](/blog/benchmarking-my-blog-for-2027/), I benchmarked `heantee.foo` for 2027, skipped most of the shiny stuff, and kept one upgrade: making my near-zero-JavaScript Astro blog easier for search engines and AI tools to read.

> **TL;DR:** The JSON-LD validates with zero errors, `/llms.txt` returns a 200, and training crawlers get a 403 at Cloudflare's edge. Then two "AI readiness" scanners gave me opposite advice. One told me to block ClaudeBot. The other said Claude can't crawl my site because ClaudeBot is blocked.

First, I wanted a baseline of what machines actually see when they hit my domain. The build was straightforward. The scanners were the interesting part.

## Step 1: Measuring the Baseline

I ran `heantee.foo` through two deterministic validators (Schema.org Validator and Google's Rich Results Test), checked `curl` headers, and tested two popular third-party scanners. These tools score your "GEO", short for generative engine optimization, which is how easy your content is for AI answer engines to find and cite. I'm calling them Scanner A and Scanner B, because the point isn't who's wrong.

The results were all over the map:

- **Scanner A** scored my homepage **5 out of 100 ("Weak")**, flagging a missing `Organization` schema as a "Blocker" and noting that `/llms.txt` did not exist.
- **Scanner B** scored the exact same page **67 ("Good")**, mostly asking me to block AI scrapers like GPTBot and ClaudeBot in `robots.txt`.
- **Schema.org Validator** reported **No items detected** on my homepage. On individual blog posts, it found a standalone `BlogPosting` block with an inline `Person` author, disconnected from any site-wide entity IDs.
- **`curl -i https://heantee.foo/llms.txt`** returned `HTTP/1.1 404 Not Found`.

![Scanner A baseline: 5 out of 100, "Weak"](../../assets/agent_s1a.png)
_Scanner A, baseline: 5/100._

![Scanner B baseline: 67 out of 100, "Good"](../../assets/agent_s1b.png)
_Scanner B, baseline: 67/100._

My Cloudflare AI Crawl Control dashboard told a clearer story than the scanners. Over seven days, it counted 221 requests from AI crawlers (it counts `Googlebot` as one). `Googlebot` made 144 allowed requests and transferred 3.26 MB. OpenAI's `GPTBot` made just 54 and pulled 9.12 MB, nearly triple Google's bandwidth. Most of that came from one burst around Dec 9, so it's a spike, not a steady crawl.

![Cloudflare AI Crawl Control metrics, last 7 days](../../assets/agent_s1c.png)
_AI Crawl Control metrics, last 7 days. The tall spike is `GPTBot`._

![Cloudflare AI Crawl Control overview showing requests per crawler](../../assets/agent_s1d.png)
_AI Crawl Control overview: requests per crawler operator._

## Step 2: Unified JSON-LD (`@graph`) in Astro

JSON-LD is a block of machine-readable facts inside the page. Scanner A wanted an `Organization` schema, which makes no sense for a personal blog. Instead, I set up three linked entities: one `Person` (/#person), one `WebSite` (/#website), and a `BlogPosting` (#article) on post pages.

Previously, `BlogPost.astro` injected its own inline `BlogPosting` script. Centralizing everything in `src/components/BaseHead.astro` eliminates duplicate blocks and lets every article point back to the same `@id` references:

```astro
---
// Imports and props (title, description, pubDate, canonicalURL, ogImageURL and so on) are omitted here.
const siteURL = Astro.site?.toString().replace(/\/+$/, '') || 'https://heantee.foo';
const personId = `${siteURL}/#person`;
const websiteId = `${siteURL}/#website`;

const personEntity = {
	'@type': 'Person',
	'@id': personId,
	name: SITE_TITLE,
	url: `${siteURL}/about/`,
	jobTitle: 'Identity and Access Security Engineer',
	sameAs: [LINKEDIN_URL],
};

const websiteEntity = {
	'@type': 'WebSite',
	'@id': websiteId,
	url: `${siteURL}/`,
	name: SITE_TITLE,
	description: SITE_DESCRIPTION,
	publisher: { '@id': personId },
};

const articleEntity =
	ogType === 'article' && pubDate
		? {
				'@type': 'BlogPosting',
				'@id': `${canonicalURL.toString()}#article`,
				headline: title,
				description,
				image: ogImageURL.toString(),
				datePublished: pubDate.toISOString(),
				...(updatedDate ? { dateModified: updatedDate.toISOString() } : {}),
				...(category ? { articleSection: category } : {}),
				author: { '@id': personId },
				publisher: { '@id': personId },
				isPartOf: { '@id': websiteId },
				mainEntityOfPage: {
					'@type': 'WebPage',
					'@id': canonicalURL.toString(),
				},
			}
		: null;

const jsonLd = {
	'@context': 'https://schema.org',
	'@graph': [personEntity, websiteEntity, ...(articleEntity ? [articleEntity] : [])],
};
---

<script is:inline type="application/ld+json" set:html={JSON.stringify(jsonLd)} />
```

One optional hardening step: `JSON.stringify` doesn't escape `<`, so a stray `</script>` in a title or description could break out of the block. Using `JSON.stringify(jsonLd).replace(/</g, '\\u003c')` closes that gap.

After deploying, Schema.org Validator resolves `WebSite` on the homepage with `Person` as its publisher, with 0 errors and 0 warnings. Article pages add a `BlogPosting` that points back to the same two IDs.

![Schema.org Validator showing WebSite with Person as publisher, 0 errors and 0 warnings](../../assets/agent_s2a.png)
_Schema.org Validator on the homepage: `WebSite` with its `Person` publisher._

One minor gotcha: Google's Rich Results Test still says "No items detected" on the homepage. That's expected, because it only reports types that map to Google rich results. You need Schema.org Validator to check the `WebSite` and `Person` graph.

## Step 3: A Build-Time `/llms.txt` Endpoint

`llms.txt` is a proposed Markdown index of a site, written for AI tools. Cloudflare offers a separate feature called _Markdown for Agents_ on Pro plans, which converts a page to Markdown on the fly when an agent sends `Accept: text/markdown`. That works per page, while `llms.txt` is a site-wide index, so they do different jobs. I'm on Cloudflare's Free tier and already write in Markdown, so I generate `/llms.txt` at build time.

I added `src/pages/llms.txt.ts` to query my published `blog` collection during `npm run build` and output a clean, categorized Markdown index: `# Foo HeanTee`, a short blockquote summary, core navigation links, and posts grouped under `Identity`, `Homelab`, `Security`, `Dev`, and `Architecture`.

Astro pre-renders it into `dist/llms.txt`, and Cloudflare Workers Static Assets serves those 5,513 bytes as a plain static file:

```text
c:\>curl -i https://heantee.foo/llms.txt
HTTP/1.1 200 OK
Content-Type: text/plain
Content-Length: 5513
```

As I said in the last post, this is a cheap experiment, not a ranking trick. I'll check AI Crawl Control for requests to `/llms.txt` and report back.

## Step 4: Selective Cloudflare Crawler Blocking

The main catch with blocking AI crawlers is separating **search and citation bots** from training crawlers. A blanket block across AI categories risks catching multi-purpose crawlers like `Googlebot` or `BingBot`, which feed both traditional search and AI summaries.

In **Cloudflare AI Crawl Control > Security**, I filtered by `Category equals AI Crawler` and turned on **Block Crawler** only for dedicated training scrapers:

- `GPTBot` (OpenAI)
- `ClaudeBot` (Anthropic)
- `Bytespider` (ByteDance)
- `CCBot` (Common Crawl)
- `Meta-ExternalAgent` (Meta)
- `Amazonbot` (Amazon)

Meanwhile, `Search Engine Crawler` (`Googlebot`, `BingBot`), `AI Search` (`PerplexityBot`, `Applebot`, `Claude-SearchBot`), and `AI Assistant` (`ChatGPT-User`, `Claude-User`, `DuckAssistBot`) stay unblocked.

![Cloudflare AI Crawl Control Security tab with Block Crawler turned on for six training crawlers](../../assets/agent_s4a.png)
_AI Crawl Control > Security: Block Crawler is on for the six training crawlers._

### Does the block actually work?

I tested it with `curl`, pretending to be each crawler by setting the user agent:

| Request                                              | Result        |
| ---------------------------------------------------- | ------------- |
| `curl -I https://heantee.foo/`                       | 200 OK        |
| `curl -I -A "GPTBot" https://heantee.foo/`           | 403 Forbidden |
| `curl -I -A "ClaudeBot" https://heantee.foo/`        | 403 Forbidden |
| `curl -I -A "Claude-SearchBot" https://heantee.foo/` | 200 OK        |
| `curl -I -A "PerplexityBot" https://heantee.foo/`    | 200 OK        |

The 403s come from Cloudflare (`Server: cloudflare`), not from my site. Two caveats. These are fake user agents from my own machine, so they prove the rules match by name, not that real crawlers behave the same way. And name matching only stops crawlers that identify themselves honestly. I'll watch AI Crawl Control over the next few days to confirm the real search crawlers still get 200s.

### `robots.txt`: let Cloudflare write it

The edge block stops crawlers that show up. `robots.txt` is how you ask the polite ones not to. It's a request, not a lock, which is why the edge block exists too.

First, I switched on **Enable Bot Preference Sync** on the Overview screen, which is supposed to prepend Cloudflare's settings to `robots.txt`. Nothing happened. `curl` still returned my original 69-byte file, even after purging the cache.

![Cloudflare AI Crawl Control Overview with Enable Bot Preference Sync turned on](../../assets/agent_s4b.png)
_Bot Preference Sync is on, but on its own it did nothing._

The toggle alone isn't enough. According to Cloudflare's docs, it only prepends managed rules when at least one AI policy (Search, Agent, or Training) is set to block. Once I set **Training** to **Disallow** under AI Crawler and Agent access policies, the managed block showed up.

That created a new problem: my hand-written file now duplicated Cloudflare's rules. Cloudflare's list also covers `Google-Extended` and `Applebot-Extended`, the `robots.txt` tokens for Google's and Apple's AI training, which I had missed. As far as I know, neither has its own crawler, so `robots.txt` is the only way to control them.

So I cut my bot rules and made Cloudflare the single source of truth. `public/robots.txt` now holds just my sitemap line.

A heads-up from Cloudflare's docs: Google Search Console may report "Syntax not understood" for Content Signals, and Cloudflare says it hasn't seen any effect on crawling or SEO.

## Step 5: Why My "After" Scores Dropped

Out of curiosity, I re-ran both scanners after deploying everything. Adding JSON-LD and `/llms.txt` raised both scores. Then I turned on the Cloudflare blocks and updated `robots.txt`, and both scores fell:

| Scanner | Baseline | After JSON-LD and `/llms.txt` | After blocks |
| ------- | -------- | ----------------------------- | ------------ |
| A       | 5        | 29                            | 14           |
| B       | 67       | 70                            | 30           |

I changed the edge blocks and `robots.txt` before re-scanning, so treat the explanations below as theories, not controlled results.

- **Scanner B dropped from 70 to 30 ("Poor")**, claiming my structured data was `0` and that my meta description, Open Graph tags, and canonical tags were missing. My working theory is that it announced itself with a blocked crawler's user agent, hit Cloudflare's 403 page, and graded the error page instead of my site. The `GPTBot` test above returns exactly that kind of 403. I can't see the scanner's requests, though, so it's a theory.
- **Scanner A dropped from 29 to 14**, warning that _"Claude can't crawl this site."_ Its report says `ClaudeBot` is disallowed in `robots.txt`, and it seems to treat `ClaudeBot` (Anthropic's training crawler) as the signal for Claude search. `Claude-SearchBot` and `Claude-User` aren't blocked, and my test above shows the search bot gets a 200. Scanner A still ended above its original 5.

![Scanner B after blocks: 30 out of 100, "Poor"](../../assets/agent_s5a.png)
_Scanner B, after blocks: 30/100._

![Scanner A after blocks: 14 out of 100, "Claude can't crawl this site"](../../assets/agent_s5b.png)
_Scanner A, after blocks: 14/100._

And here's the funny part: at baseline, Scanner B told me to block ClaudeBot. Scanner A then marked me down for blocking it. Both were very confident.

## The Takeaway

Chasing a better scanner score would have meant faking an `Organization` schema for a personal blog and unblocking ClaudeBot.

Instead, I stuck to what I could verify. The JSON-LD validates, `/llms.txt` returns a 200, and in my tests blocked crawlers get a 403 while the ones I allow get through. The next check is a few days of AI Crawl Control data to confirm real search crawlers still get 200s.

A low score didn't mean anything was broken. It meant two tools disagree about what "ready" means.

Have you tried `/llms.txt` or Cloudflare's AI Crawl Control on your own site? I'm curious whether anyone is seeing real referral traffic from AI search engines, or mostly just scraper bandwidth. I skipped comments, so tell me via my email address in the footer.
