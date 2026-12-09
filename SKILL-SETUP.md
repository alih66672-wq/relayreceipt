# Install RelayReceipt as a skill

Download [RelayReceipt-Skill.zip](RelayReceipt-Skill.zip). It contains one standard Agent Skills folder, `relayreceipt/`, with `SKILL.md`, instructions, and an optional dependency-free Node.js helper.

| Where | Install |
| --- | --- |
| **ChatGPT (eligible workspaces)** | **Plugins → Skills → Add → Upload from your computer**. Select the ZIP if your workspace exposes uploads. Availability and scanning are managed by ChatGPT. [OpenAI guide](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) |
| **Claude** | **Plugins → Add → Upload plugin**, or **Customize → Skills → Create skill → Upload a skill** if your interface still uses Customize. Select the skill ZIP. [Anthropic guide](https://support.claude.com/en/articles/12512180-use-skills-in-claude) |
| **Claude Code** | Unzip and copy the entire `relayreceipt/` folder to `.claude/skills/` in your project, or `~/.claude/skills/` for your account. [Claude Code guide](https://support.claude.com/en/articles/14554922-claude-code-user-faq) |
| **Codex** | Unzip and copy the entire folder to `.agents/skills/` in the project, or `~/.agents/skills/` for your account. [OpenAI installation guide](https://developers.openai.com/api/reference/cli) |

Ask: **“Use RelayReceipt to prepare a handoff for this project. Keep conclusions separate from what was verified.”**

**Try in Iraqi Arabic:** «استخدم RelayReceipt وسوّيلي حزمة تسليم: وين وصلت بالمحاكاة، شنو النتيجة، شنو بعده ما متحقّق منه، وشنو الخطوة الجاية؟»

You can make a text-only handoff even when the assistant cannot access files. A host with a shell and Node.js 22+ can run the optional fingerprint helper against files you explicitly select. It does not pull messages from other accounts. Nothing is automatically uploaded to another assistant.

**Validation:** the Agent Skills package structure and bundled script were tested locally; installation in a particular provider account depends on that provider's current settings and was not tested as part of packaging. The skill is distributed here as a ZIP, not an official directory listing.
