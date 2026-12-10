---
title: "Benchmarking My Blog for 2027: What I'm Keeping and Skipping"
slug: benchmarking-my-blog-for-2027
description: "A year-end audit of heantee.foo: why my near-zero-JS Astro stack stays, which hyped web tools I am skipping, and how I am prepping for AI crawlers."
category: dev
pubDate: 2026-12-10T10:09:34.602Z
draft: false
fmContentType: blog
tags:
  - Astro
  - Cloudflare
  - Web Development
  - SEO
  - Blogging
keywords:
  - Astro
  - Cloudflare Workers
  - Personal Blog Stack
  - llms.txt
  - AI Readability
---

Tom Johnson recently published [A 2027 roadmap for technical writers: designing docs and products for agents](https://idratherbewriting.com/blog/2027-roadmap-docs-for-agents). With only a few weeks left in 2026, it sent me straight back to `heantee.foo` to see how my own site holds up and which small upgrades are worth shipping before the new year.

(And yes, I still remember the local AI article sitting unfinished in my drafts. That space moves so fast that my notes go stale the moment I finish a test.)

I wanted to benchmark what a solo technical blog actually needs, what I can safely ignore, and how to make it readable for AI tools without adding bloat.

## Why My Current Stack Still Wins

My current setup is **Astro + Cloudflare Workers Static Assets + Umami**. I'm not bragging, just happy with how it runs.

Astro builds the site into plain static pages, and Cloudflare Workers Static Assets serves those pages from its edge. Pages ship with zero JavaScript by default, leaving plain HTML and CSS to render everything.

## Benchmarking 2026 Web Tools: What I'm Skipping

Browse modern blogging setups online and it's easy to feel like your site is missing half a dozen integrations. I went through the usual recommendations to see what actually makes sense for a solo engineering blog:

- **Revisit later: Pagefind (static site search).** Great tool, but overkill with fewer than 20 posts. I'll look again once the archive crosses 50 articles.
- **Skip: Headless CMS (Keystatic, TinaCMS, Sanity).** A headless CMS is a browser-based editor for your content. This is a personal site with no guest authors, and editing local Markdown files in VS Code is faster and simpler.
- **Skip: Newsletter platforms (Buttondown, Kit, Beehiiv).** I already publish `/rss.xml`, and I have no plans to manage an email list right now.
- **Skip: Notion.** It's heavily hyped as a publishing backend, but I already have a workflow I like, with portable Markdown files stored in Git.
- **Skip: Giscus (GitHub-powered comments).** Neat idea for high-traffic developer blogs, but unnecessary when I don't have a crowd to moderate.
- **Skip: Workflow automation (n8n, Make).** These are very loud in homelab and AI communities for auto-syndicating posts and automating social media. I'm sticking to manual posting so I keep full control over what I share.
- **Skip for now: Astro Starlight.** Starlight is Astro's official documentation theme, not a personal blog theme. If I ever become a technical writer, though, I'm picking Starlight over Adobe FrameMaker (the veteran technical-writing tool) without a second thought.

## Small Upgrades Before the New Year

Before touching anything AI-related, I wrote down three small quality-of-life and security hygiene upgrades:

- **A "Copy" button on code blocks (`<pre>`).** Nobody enjoys manually highlighting multi-line terminal commands on mobile.
- **A click-to-enlarge image lightbox.** Readers can click a diagram or terminal screenshot to inspect it full-screen, then click again to return to the article.
- **`public/.well-known/security.txt`.** This is a standard file that tells security researchers how to report a vulnerability. It needs a `Contact` and an `Expires` date (per RFC 9116), so future-me gets a calendar reminder to renew it. After deploying, I'll `curl` the URL to confirm it's actually served.

Yes, the first two add a little JavaScript to a site I keep calling "zero-JS." I'm calling it near-zero-JS: a few lines of vanilla JS, loaded only on article pages. I'll allow myself the asterisk.

## The 2027 Focus: Making the Site Readable for AI

Tom Johnson's roadmap focuses on product documentation for coding agents, which has different goals than a personal engineering blog. Even so, the underlying idea applies here: if AI tools are going to summarize or cite technical posts, the metadata needs to be unambiguous.

First, it helps to know who's actually visiting. I think of three kinds of AI visitors:

- **Training crawlers** collect content to train models.
- **Search and answer crawlers** fetch pages so they can cite or summarize them.
- **Agents** act on behalf of a person who asked a question or gave a task.

Cloudflare's bot settings use the same three-way split, which makes the next step easier. For `heantee.foo`, I narrowed it down to three practical changes:

1. **Unified JSON-LD structured data.** JSON-LD is a block of machine-readable facts inside the page. I'm defining `Person`, `WebSite`, and `BlogPosting` entities in a single graph, so machines can connect my articles to a real author instead of scraping anonymous text.
2. **A build-time `/llms.txt` file.** `llms.txt` is a proposed Markdown index of a site for AI tools. I'll generate a categorized one from my `/about/` page and published posts during `npm run build`, then serve it statically from Cloudflare's edge with zero runtime compute. Fair warning: this is a cheap experiment, not a ranking trick. [Ahrefs looked at 137,210 domains and found 97% of the `llms.txt` files it saw got zero requests in May 2026](https://ahrefs.com/blog/llmstxt-study/), and [Google says AI features in Search don't need the file](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide). Coding agents are the more plausible readers. It costs me one file, so I'm running the experiment and will check my logs.
3. **Cloudflare AI Crawl Control and Bot Preference Sync.** I'm letting search, citation, and assistant crawlers (Google, Bing, Apple, Perplexity) in, and blocking dedicated training crawlers at the edge. Mixed-use crawlers like Googlebot stay out of the edge block, and `robots.txt` covers the polite ones.

In the next post, I'll walk through the exact Astro implementation and the before-and-after checks. I'll also share the part that surprised me most: after I locked things down properly, two third-party "AI readiness" scanners gave my site lower scores.

Which tools or features have you intentionally left off your personal site this year?
