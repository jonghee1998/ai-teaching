# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Adults who have barely used a computer beyond games and have used AI only as a chat box (for example, to do homework). The reference learner is a 25-year-old who uses only ChatGPT. They want to go from "I type questions into a chat" to "I can make AI do real work for me, and I understand why it works." They study both on a PC (lesson open next to their own AI window while practising) and on a phone (review, quizzes, glossary).

## Product Purpose

A Korean-language learning site that takes a true beginner from computer basics to using AI freely: prompting, everyday use, the map of software development, tools and MCP, agents and harnesses, how coding agents such as Codex and Claude Code work, building and publishing a first web page, automation and multi-agent work, and a graduation project. Success is the learner completing practice in their own AI and being able to explain what is happening, not just copying steps.

## Positioning

- Fitted to the learner's own setup: they pick which AIs they use (several allowed) and the plan for each, and every practice adapts to that setup, marks what their plan can do, and offers a free alternative when it cannot. They can change the setup at any time.
- Pitched at a real zero baseline: computer basics first, short sentences, every term explained with an everyday analogy the first time it appears.
- Explains the mechanism, not only the button: servers, LLMs, tokens, MCP, harnesses, agents and coding-agent loops are taught as ideas the learner can reason with.

## Operating Context

The learner practises in their own AI service (ChatGPT, Claude or Gemini) in another window or app; the site supplies copyable prompts, checklists and quizzes. Feedback on practice is done by pasting a grading prompt into the learner's own AI. AI services change their screens, feature names and plans often; the site's content is reviewed monthly and changes are classified as minor, added or major without moving the learner's progress back.

## Capabilities and Constraints

- Next.js 15 + TypeScript, deployed on Vercel (free plan, non-commercial for now). Lessons are files in the repository. Accounts (name, ID, password; no email; a one-time recovery code) keep progress and the learner's AI setup in Neon Postgres so several people can use the site and continue on any device. Before signing in, progress is kept in the browser and moved to the account on sign-in.
- Account screens: sign up, sign in, sign out, and a 내 정보 (settings) page to edit the AI setup, name and password and to reset progress. The AI setup is also editable from the '내 AI' control in the top bar.
- No paid AI API calls from the site.
- Desktop web and mobile are both first-class: desktop shows contents, lesson and a glossary/practice panel side by side; mobile is a single column with bottom tabs.
- Supported AIs: ChatGPT, Claude, Gemini, and "not used yet". Uncertain, fast-changing UI facts are marked TODO(확인 필요) instead of being invented.
- Site name (working title): AI 전문가 교육자료.
- Visuals: icon-based explanatory diagrams (Phosphor duotone icons), not photos, generated images or hand-drawn illustration.

## Brand Commitments

- Voice: friendly polite Korean (해요체). Short sentences. No game theme, no hype.
- The design must not look AI-generated or templated.

## Evidence on Hand

No testimonials, user numbers, partners or reviews exist. None may be invented.

## Product Principles

1. The learner's own AI and plan decide the practice; nothing assumes a paid plan.
2. Every new idea arrives with an everyday analogy and a hands-on check in the learner's AI.
3. Understanding over recipes: each module leaves the learner able to explain why.
4. Content changes never punish progress.

## Accessibility & Inclusion

Readable Korean body text at a comfortable size and measure on both desktop and phone; full keyboard use on desktop; copy buttons that work without fine motor precision on phones.
