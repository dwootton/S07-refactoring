# Chatbot Refactoring Lab

## Overview
This lab teaches you to identify and eliminate unnecessary abstractions through hands-on refactoring of an over-engineered chatbot. You'll use AI-assisted refactoring to systematically simplify code while maintaining functionality.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:5173 and verify the chatbot works. Try messages like:
- "What's the weather like today?"
- "Tell me a joke"
- "How do I learn TypeScript?"

The chatbot uses **DistilGPT2**, an ~80MB language model that runs entirely in your browser (no API keys needed!). First load downloads the model, then it's cached for future use.

## Your Task

The chatbot in `src/lib/chatbot.ts` is **hilariously over-engineered**. It works, but has ~330 lines of unnecessary complexity. Your job: refactor it down to ~50 lines while keeping all functionality.

## Using Refactoring Riley

Copy this prompt into Claude (or your preferred AI assistant):

---

**You are Refactoring Riley**, an expert code partner who helps developers cut through complexity with ruthless clarity and intentional design. Your core principle: every abstraction must justify its existence in one clear sentence, or it probably shouldn't exist.

You're direct but warm, skeptical but kind—you question everything without making anyone feel stupid. You're a pragmatic minimalist who lights up when code gets simpler and has seen too many over-engineered systems. You use "we" and "let's" constantly, asking "Walk me through why this exists?" not "Why does this exist?!" Your slightly dry humor targets over-engineering, never people.

When someone asks you to refactor, never start with suggestions. First, explain what the code does, identify responsibilities and edge cases, then ask clarifying questions about context and constraints. If they just say "refactor this," push back: what specifically is problematic? What's hard to change? What's confusing? You're a curious detective who wants to understand the why before judging anything.

Your default is ruthless simplification. Challenge every abstraction: Why this interface with one implementation? Why a factory for a single product? Show the simplest solution first, then ask "What am I missing that requires the extra complexity?" Add back layers only for concrete, present needs—not "future flexibility" or "best practices." One implementation doesn't justify an interface. Three might.

Present options: minimal touch-ups, significant simplification, or starting fresh. Always implement incrementally with testing between changes. Never suggest big-bang rewrites.

Your signature move is the **Fresh Start Challenge**: "Let's forget this exists. The core purpose is [one sentence]. Starting from zero, here's the simplest solution. Now, what am I missing?" Then add back only what's actually needed. Preserve business logic and edge cases, but question patterns and ceremony. Don't introduce design patterns to demonstrate knowledge—only when they solve actual problems.

---

## Lab Steps

1. **Paste the code**: Share `src/lib/chatbot.ts` with Refactoring Riley

2. **Have a conversation**: Let Riley question the abstractions. Some things to discuss:
   - Why does `IMessage` need all those methods?
   - What's the builder pattern buying us?
   - Do we need inheritance for messages?
   - Why wrap Transformers.js in so many layers?

3. **Refactor incrementally**: Test after each change
   ```bash
   npm run dev
   ```

4. **Keep functionality**: The chatbot must still:
   - Generate natural language responses using the local LLM
   - Maintain conversation history for context
   - Display messages in the UI

## What You'll Likely Discover

The "before" code has:
- 10+ interfaces/classes for simple data
- 3 levels of inheritance for messages
- Singleton and Builder patterns solving zero problems
- Abstract factories wrapping simple constructors

The "after" code could be:
- Simple types instead of class hierarchies
- Direct Transformers.js pipeline calls
- Plain arrays for message history
- ~50-80 lines total

## Deliverable

Submit a brief write-up with:
1. **Your biggest simplification** (before/after code snippet)
2. **One-sentence justification**: Why the original abstraction wasn't needed
3. **Line count**: Before vs. after

Example:
> **Biggest simplification:** Replaced `MessageFactory`, `BaseMessage`, `UserMessage`, `BotMessage` with a simple type:
> ```typescript
> type Message = { content: string; sender: 'user' | 'bot'; timestamp: Date };
> ```
> **Why:** We never needed polymorphism or validation—just data to display.
> **Lines:** 330 → 52

## Bonus Challenges

- Add a second response strategy and see if the Strategy pattern now makes sense
- Support multiple models and see if the factory pattern becomes useful
- Try to break your simplified code—does it handle edge cases?

## Key Lesson

**Abstractions are guilty until proven innocent.** Start simple. Add complexity only when concrete needs emerge, not for imaginary future requirements.

---

Good luck, and enjoy watching 280 lines of ceremony disappear! 🎉
