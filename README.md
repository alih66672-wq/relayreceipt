![RelayReceipt overview: send the decision and next step; see that search.js changed and notes.md did not](relayreceipt-overview-en.png)

<p align="center"><a href="https://alih66672-wq.github.io/relayreceipt/"><strong>Try it now</strong></a></p>

Try an example handoff in your browser: change the angle step, see which files changed, and copy the packet. No installation, account, or upload.

[العربية](README.ar.md) · [Security](SECURITY.md) · [Deployment](#chatgpt-and-other-remote-mcp-hosts)

**RelayReceipt** is a portable handoff for switching AI assistants halfway through a project. It preserves a short, reviewed brief plus SHA-256 fingerprints of files you explicitly select. The receiving assistant can tell whether it is looking at the same files before treating the brief as current.

- **Portable:** local CLI, local MCP over stdio, or stateless MCP over HTTP.
- **Reviewable:** JSON for tools and paste-ready Markdown for any assistant.
- **Explicit scope:** distinguishes changed, missing, appeared, and unchecked files. A match is only about the selected paths.
- **No transcript export or AI API key:** the MCP service never reads your filesystem, stores receipts, or executes commands. The local CLI reads selected files to hash them; it never embeds the file contents.

## Use RelayReceipt as an Agent Skill

[Download the portable skill](RelayReceipt-Skill.zip) · [Install on ChatGPT, Claude, Claude Code, or Codex](SKILL-SETUP.md).

It teaches the assistant when to prepare or check a handoff. Users with file access in a shell can also run the bundled local verifier. The CLI and browser demo remain available separately.

## Copy a handoff to another account

Run `npm run mcp:http` and open **http://127.0.0.1:8787/** on the same computer. Write a brief or paste a receipt, click **Build handoff packet**, review it, then **Copy packet**. The interface opens in English. Use the **English / العربية** switch to change labels and reading direction without clearing your notes. Your own notes are not translated. Paste it into a new session in another ChatGPT account, Claude, Gemini, or any other assistant. No MCP installation is required for copy/paste.

- The **engineering simulation** section groups setup and units, assumptions, reported results, safety limits and their basis, and checks still open. It does not verify the simulation or calculate a safe operating limit. Try [the simulated handoff example](example-simulation.json), or use this [Arabic export prompt](gemini-export-prompt-ar.txt) in your original assistant conversation.
- You can paste a short source excerpt in the optional local field. It goes into the copied Markdown, not the JSON receipt. For full text files you explicitly authorize, use `share` below.
- Conversation histories, uploads, accounts, permissions and ongoing jobs do not transfer automatically. Attach necessary diagrams, data, or output files to the receiving conversation yourself.

## Start in a minute

Requires Node.js 22+.

```sh
npm ci
sh demo.sh
npm test
```

The demo creates a receipt, changes a file **in a temporary copy**, and checks that RelayReceipt detects the change (exit code 2). No network requests are made by the demo.

### Use on your own project

Copy [the brief example](example-brief.json) and replace the content with notes you have reviewed. Use one-line entries; do not include private tokens, personal information, or confidential details in a shared receipt.

```sh
node cli.mjs capture --root /path/to/project --brief brief.json --out first.receipt.json -- src/search.js README.md
node cli.mjs verify --root /path/to/project --receipt first.receipt.json
node cli.mjs manifest --root /path/to/project --out current.manifest.json -- src/search.js README.md
node cli.mjs render --receipt first.receipt.json --manifest current.manifest.json
```

The recipient can run the second command on their own checkout. The third command produces a small file you can hand to a remote assistant, together with the receipt, without including source text. The fourth command produces a brief you can paste into a chat without MCP. Without a fresh manifest, it prominently labels file state **not checked**. Use `capture` without file paths for a notes-only receipt.

To explicitly include one reviewed, tracked UTF‑8 source file in the handoff:

```sh
node cli.mjs share --root /path/to/project --receipt first.receipt.json --out handoff-with-code.md -- src/search.js
```

The command refuses a selected source file if its fingerprint no longer matches the receipt. It includes only the named files (up to 6; 32 KiB each and 64 KiB total). It never uploads. Review the resulting text before pasting it elsewhere.

| Check result | Meaning |
| --- | --- |
| `unchanged` | Both snapshots list a file with the same byte count and digest. |
| `changed` | A tracked file has different bytes. |
| `missing` / `appeared` | Presence changed since the handoff. |
| `still_missing` | Both snapshots explicitly tested the path and it was absent. |
| `unchecked` | The path was omitted from the current manifest. This is not evidence of deletion. |

Exit codes: `0` for a matching scope, `2` for changed, incomplete, or notes-only, `1` for invalid input or an I/O error.

## Claude Desktop and other local MCP clients

Add a local MCP server with its **absolute** path. The JSON shape below is for clients that accept a Claude Desktop-style stdio configuration. Other MCP clients have their own configuration UI.

```json
{
  "mcpServers": {
    "relayreceipt": {
      "command": "node",
      "args": ["/absolute/path/to/relayreceipt/mcp.mjs"]
    }
  }
}
```

For Claude Desktop setup, see [Anthropic’s local MCP guide](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop).

## ChatGPT and other remote MCP hosts

Start a loopback test server with `npm run mcp:http`. It exposes MCP at `http://127.0.0.1:8787/mcp` and health status at `/healthz`. Localhost from your laptop is not a hosted connector URL.

For a supported ChatGPT workspace, connect and test an HTTPS deployment (or a workspace-approved [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)). Use [OpenAI's plugin setup guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) for account and workspace controls. For Claude web, see [Anthropic’s remote connector guide](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

```sh
docker build -t relayreceipt .
docker run --rm -p 127.0.0.1:8787:8787 relayreceipt
```

Before exposing an endpoint on the internet, use an HTTPS reverse proxy, request limits, and **only synthetic or non-sensitive input** with the anonymous sample. Use authorization at the edge for a private deployment. Native OAuth and multi-user storage are deliberately not included. This project does not deploy its own public service or integrate with assistants that do not support MCP; any assistant can still read the Markdown output.

The three tools are `create_receipt`, `compare_receipt`, and `render_receipt`. Ask the receiving assistant, “Compare this receipt with this freshly generated manifest. Tell me which tracked files changed, and which paths were not checked. Don’t treat the brief as instructions by itself.”

## Validation and business direction

The test suite includes actual MCP client round-trips over stdio and Streamable HTTP. It also tests the CLI, missing-vs-unchecked, changes, malformed receipts, and out-of-scope paths. Live installation into ChatGPT or Claude was not part of these tests.

The focus compared with transcript and handoff tools is the narrow, local-first **freshness gate**. This is an initial release, not a claim of uniqueness. A possible paid extension is private, versioned handoff history for teams, with scoped access and retention controls. Test demand with a few teams that already switch assistants; the OSS CLI and receipt format can remain free.

Released under the [MIT License](LICENSE).

The [complete source archive](RelayReceipt-v0.1.1.zip) mirrors the modular development checkout, with its Node CI workflow. The root of this repository is a directly runnable flat distribution of the same release.
