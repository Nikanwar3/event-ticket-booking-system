# AI Prompt History

Tool used: **Claude Code** (Anthropic's CLI agent, running the `claude-sonnet-5` model).

`claude-code-session-01.jsonl` is the raw session transcript exported directly from
Claude Code's local session storage (`~/.claude/projects/.../<session-id>.jsonl`),
covering the entire session used to build this project end-to-end (planning, TDD
cycles, frontend build, screenshots, and this README/prompts work).

The file is the tool's native, unedited export format — one JSON object per line
(user messages, assistant messages, tool calls and their results). As permitted by
the assessment instructions, the following personal information was redacted with
a find-and-replace pass (no conversational content was summarized, removed, or
rewritten): the author's email address, full name, OS account username, and a
personal Gmail address that appeared in local git config output. Local absolute
paths still contain a placeholder (`redacted-user`) in place of the real OS
username.
