---
title: "From Web AppSec to OWASP LLM02:2026: Same Leak, More Exits"
slug: from-web-appsec-to-owasp-llm02-2026
description: OWASP LLM02:2026 looks past the chatbot’s reply to logs, traces, and caches. Much of the fix is familiar web AppSec work.
category: security
pubDate: 2026-12-24T10:07:39.678Z
draft: false
fmContentType: blog
tags:
  - AI Security
  - OWASP
  - LLM
  - AppSec
keywords:
  - OWASP LLM02:2026
  - Sensitive Information Disclosure
  - RAG security
  - LLM data leakage
---

I spent the past week reading Jay’s HackerNoon piece, [_OWASP Rewrote Its LLM Data Leak Entry: Your Logs Are Now on the List_](https://hackernoon.com/owasp-rewrote-its-llm-data-leak-entry-your-logs-are-now-on-the-list), alongside the official OWASP entry. The main thing I took from both is that the model’s answer is only one way out for your data.

OWASP kept Sensitive Information Disclosure at #2 in the 2026 LLM Top 10. What changed is where it tells you to look. A review that scans prompts and replies can still miss a private document in a trace or customer data in a shared cache.

The reassuring part is that I already knew a lot of this from web application security (AppSec): checking who can access the data, where it goes, and what gets logged along the way.

## What OWASP actually changed

The [2025 entry](https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/) already recommended data sanitization, least privilege, and restrictions on external data sources. The [2026 entry](https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/) is more explicit about where unauthorized disclosure can happen. Jay quotes the paragraph that makes the difference clearest:

> The channel is not only the final answer: tool-call arguments, reasoning traces, retrieved chunks, multimodal output, logs, telemetry, embeddings, and observable inference properties (timing, token length, log-probabilities, confidence, cache-hit behavior) are all disclosure surfaces. Treat each as an output subject to the same classification and redaction rules.

OWASP groups disclosure into four phases:

- Training-time: A model can memorize material during training or fine-tuning and reproduce it later.
- Inference-time: While handling a request, the application can expose live context, such as a private document, a tool result, or data from another user’s session.
- Pipeline-time: Data can end up in a second place, such as a debug log, an evaluation dataset, or an artifact created during fine-tuning.
- Observation-time: Someone can infer a private fact without seeing the underlying text, through timing differences, traffic-length patterns, or cache-hit signals.

Two problems stood out to me. The first is oversharing at the source: connect an assistant to a shared drive with overly broad permissions, and it can surface a sensitive file while working exactly as configured. The second is persistence: deleting the source file doesn’t, by itself, remove separately stored embeddings or undo what a model learned during training. An embedding is a numerical representation used to find similar content, and it’s still your data in another form.

## Authorization, not ranking

In my previous life doing web application security testing, I knew where to look for the boundary between data and instructions. If you wanted to stop SQL injection, you used parameterized queries so user input stayed data and never became an instruction. If you wanted to check authorization, the application verified the session and object permissions before returning a database row.

An LLM can receive system instructions, retrieved company documents, tool descriptions, and untrusted user input in the same model context (the information available to it for that request). You can label those inputs differently, but you can’t build a hard wall inside a prompt and trust the model to respect it.

Take an internal assistant that searches company documents before it answers. That approach is called **retrieval-augmented generation**, or RAG. Say the search finds a confidential HR passage that matches the question perfectly. Relevance doesn’t grant permission to read it.

[OWASP’s LLM02:2026 entry](https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/) has a line I’d happily pin to the engineering wiki: “Cosine similarity does not respect ACLs. Authorize before retrieval, because post-generation filtering cannot undo a chunk already supplied to the model.” An access control list, or ACL, specifies who can access a resource. Apply those permissions inside the retrieval query, before restricted passages reach the model.

If your app retrieves the HR passage first and then asks an output filter (or worse, the prompt itself) to hide it, the passage is already in the model’s context. Depending on what you capture, it may also be in a log or trace. In classic web AppSec terms, that is running `SELECT *` with an admin account and hoping the frontend hides the rows the user should not see.

## Where the old AppSec lessons still apply

Once I stopped treating the prompt as a security boundary, the 2026 list felt a lot more familiar. Here’s where I see the rough parallels between the [2025 Web AppSec Top 10](https://owasp.org/Top10/2025/) and the [2026 Top 10 for LLM Applications](https://genai.owasp.org/top-10-for-llm-applications-2026/). Treat them as comparisons rather than one-to-one mappings.

| Web AppSec risk (2025)                     | Related LLM risk (2026)                                               | What changes in practice                                                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| A01 Broken Access Control                  | LLM02 Sensitive Information Disclosure; LLM03 Excessive Agency        | Check document permissions before retrieval. Authorize each tool call outside the model.                                                         |
| A05 Injection                              | LLM01 Prompt Injection; LLM10 Improper Output Handling                | Untrusted text can steer a model. If application code treats model output as trusted HTML, SQL, or shell input, familiar injection risks return. |
| A02 Security Misconfiguration              | LLM08 Hidden Context Exposure; LLM02 Sensitive Information Disclosure | An exposed prompt or tool description can reveal implementation details. A verbose trace can expose the data itself.                             |
| A03 Software Supply Chain Failures         | LLM04 Supply Chain; LLM05 Data and Model Poisoning                    | Review who supplied the model weights, fine-tuning adapters, datasets, and plugins, not just who published the code packages.                    |
| A09 Security Logging and Alerting Failures | LLM02 Sensitive Information Disclosure                                | Keep enough audit data to investigate an incident without copying raw prompts and retrieved documents into shared tools.                         |

One incident can fit several entries.

- **Prompt injection:** did untrusted content steer the model?
- **Excessive agency:** did it have more tools, permissions, or autonomy than the task needed?
- **Vector and embedding weaknesses:** why was a private document retrieved?
- **Sensitive information disclosure:** did it reach someone who wasn’t authorized to see it?
- **Improper output handling:** did downstream code trust the output without checking it?

EchoLeak ([CVE-2025-32711](https://nvd.nist.gov/vuln/detail/cve-2025-32711)), the Microsoft 365 Copilot flaw Jay references, is a good test case for splitting those questions apart. Microsoft patched it with [no known exploitation in the wild](https://arxiv.org/html/2509.10540), and researchers had shown it could expose data without the user doing anything unusual. Technically, it started as a prompt injection (`LLM01`) before leading to unauthorized disclosure (`LLM02`). A better prompt filter helps, but you also need to limit what an assistant that reads private mail can send outside the system.

## Hidden context is not a secret store

In 2025, OWASP had a standalone entry called [System Prompt Leakage](https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/), numbered LLM07. In 2026, it broadened that entry to [LLM08, Hidden Context Exposure](https://genai.owasp.org/llm2026/llm082026-hidden-context-exposure/). It goes beyond the system prompt to cover other material hidden from users, such as developer instructions, retrieved policy text, and descriptions of the tools the model can call.

Putting an API key in a system prompt reminds me of hardcoding a secret in client-side JavaScript. Being out of sight doesn’t turn it into a security boundary. Keep confidential pricing logic out of the prompt too. Enforce access checks and critical business rules in code or policy controls outside the model, where they don’t depend on the model following an instruction.

## The telemetry trap

A trace is a record of what happened during a request. Depending on your instrumentation, it can show which document the app retrieved, what it sent to the model, and what came back. That’s useful when you’re debugging a bad answer. It’s also how that same HR passage can end up in a dashboard even when the answer never mentions it.

```mermaid
graph TD
    A[Retrieved HR passage] --> B[Model context]
    B --> C[Final reply]
    B --> D[Application trace]
    D --> E[Monitoring dashboard]
```

_The reply and the trace are separate exits. What lands in the trace depends on what your application captures._

Two incidents Jay discusses show how ordinary these failures can be:

- March 2023, ChatGPT’s shared cache: An open-source Redis client library bug let some users see other users’ chat titles. [OpenAI said](https://openai.com/index/march-20-chatgpt-outage/) partial payment-related information may also have been visible for 1.2% of ChatGPT Plus subscribers who were active during a specific nine-hour window. Full card numbers were not exposed. Unlike cache-timing side channels, the wrong person simply received someone else’s data directly.
- January 2025, DeepSeek’s logs: [Wiz Research found](https://www.wiz.io/blog/wiz-research-uncovers-exposed-deepseek-database-leak) an internet-accessible ClickHouse database that required no authentication. One table contained more than a million log entries, including chat history and secret keys. Nothing about that failure required the model to misbehave.

Reasoning traces need a separate caveat. OWASP describes a scenario where an intermediate trace contains retrieved personal data even though the final answer is clean. Jay says he didn’t find a dated public incident involving that kind of exposure through a monitoring tool. So I wouldn’t count it as another breach, but I’d still check what your tooling captures.

A commenter on Jay’s post (`@bishal-paul`) summed up the trade-off cleanly: enough trace to debug a bad answer, without full customer messages sitting in a shared tool. The same goes for evaluation datasets. You can lock down production chat logs and still export raw customer prompts into an offline test bucket with different access and retention rules.

## Three things I’d add to Jay’s checklist

1. Treat vector backups as sensitive. OWASP describes a scenario where exposed embeddings reveal enough source content to change the scope of a breach. An “embeddings-only” backup isn’t automatically anonymous or low-risk. Restrict exports, encrypt backups, and set access permissions for the backup itself.
2. Check what the system can read and send. A black rectangle in a PDF can hide text on screen while leaving the underlying text readable to a parser. A code sandbox creates a separate exit: check which outbound connections it can make so a prompt can’t quietly ship data out behind a normal-looking answer.
3. Separate inference leaks from direct reads. In the [_Whisper Leak_ experiments](https://arxiv.org/abs/2511.03675), patterns in encrypted streaming traffic helped researchers tell whether a prompt was about a target topic, even without recovering the prompt text. Separately, [research on membership inference](https://proceedings.neurips.cc/paper_files/paper/2024/hash/f36ad694188bb4c4bbbd61e2038e069e-Abstract-Conference.html) tests whether a specific record appeared in a fine-tuned model’s training set. Depending on what that record represents, a strong hit can still expose someone’s involvement without printing a line of text. One extra caveat for self-hosted deployments: if someone can run your open-weights model offline, API rate limits won’t slow down those probes.

## Five checks worth running next week

If your team already runs an LLM feature, a RAG chatbot, or an internal copilot, I’d start here before buying new tooling:

1. Map where the data goes. Follow prompts, retrieved passages, tool arguments, and outputs into caches, monitoring dashboards, security logs, support tools, and offline evaluation datasets. Use a consistent data classification, then decide which fields each destination actually needs.
2. Verify retrieval permissions with two test accounts. Use synthetic records that one account can read and the other can’t. Confirm that the restricted passages are excluded inside the retrieval query, before they enter the model’s context. Check shared caches separately: the second account should never receive a result cached under the first account’s permissions.
3. Scrub telemetry before it leaves the service. Remove unnecessary personal data and raw reasoning traces before they reach the monitoring platform. Restrict access to production traces. Keep the metadata you need to investigate an incident without retaining full customer messages by default.
4. Get secrets out of hidden context. Check what your app loads into prompts and tool descriptions. A key belongs in a secret store, not in model context. If you’d wince at seeing a pricing rule pasted on LinkedIn, don’t put it in the prompt. Enforce the rule outside the model.
5. Check what survives deletion and redaction. Classify vector backups and fine-tuning artifacts by the data they could reveal, and document which ones your deletion workflow actually covers. While you’re checking artifacts, verify that redacted PDFs don’t still carry readable text underneath the black boxes.

A clean reply only tells you what the user saw, not what else the app sent, logged, or kept.

If your team runs LLM apps in production, how are you keeping traces useful for debugging without turning your monitoring tool into a second copy of customer data?

---

## Sources

- Framework and commentary: [OWASP LLM02:2025](https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/), [OWASP LLM02:2026](https://genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/), [OWASP Web AppSec Top 10:2025](https://owasp.org/Top10/2025/), [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/), and [Jay’s HackerNoon article](https://hackernoon.com/owasp-rewrote-its-llm-data-leak-entry-your-logs-are-now-on-the-list).
- Vulnerability and incident reports: [EchoLeak CVE record](https://nvd.nist.gov/vuln/detail/cve-2025-32711), [OpenAI’s March 2023 outage report](https://openai.com/index/march-20-chatgpt-outage/), and [Wiz Research’s DeepSeek report](https://www.wiz.io/blog/wiz-research-uncovers-exposed-deepseek-database-leak).
- Research papers: [_Whisper Leak_](https://arxiv.org/abs/2511.03675) and [the SPV-MIA paper](https://proceedings.neurips.cc/paper_files/paper/2024/hash/f36ad694188bb4c4bbbd61e2038e069e-Abstract-Conference.html).
