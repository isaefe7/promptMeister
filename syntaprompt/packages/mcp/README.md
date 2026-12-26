# @syntaprompt/mcp

MCP server for `.upm` files. Every valid `.upm` under the served directories becomes an MCP **prompt**: its
variables are the prompt's arguments, and the prompt comes back compiled for the target model. Files are re-read
when they change (the client is told the prompt list changed).

Tools: `upm_list`, `upm_parse` (natural language → `.upm`), `upm_compile` (a file, a path or a raw prompt → a target
model's layout; `step`, `variables`, `format: messages`), `upm_validate`, `upm_count` (tokens per target and
compression level). Tool paths are limited to the served directories, symlinks included.

Community registry: `registry_search` (words and/or tag) and `registry_pull` (`@author/slug`, or `@author/slug@2` for
version 2; as `.upm` text or compiled with `target`; `save: true` writes `<slug>.upm` into the first served directory,
so it becomes a prompt) read approved Prompt Meister Community prompts. No sign-in; turn them off with
`--no-registry`. Another project: `SYNTAPROMPT_REGISTRY_URL` and `SYNTAPROMPT_REGISTRY_KEY`.

```bash
pnpm --filter @syntaprompt/mcp build
node packages/mcp/dist/bin.js ~/prompts --target claude [--compress light] [--no-watch] [--no-registry]
```

The server speaks stdio; logs go to stderr. Until the package is published, point clients at the built file
(replace `/path/to/SyntaPrompt` and `/path/to/prompts`).

**Claude Code**

```bash
claude mcp add syntaprompt -- node /path/to/SyntaPrompt/packages/mcp/dist/bin.js /path/to/prompts --target claude
```

**Claude Desktop** (`claude_desktop_config.json`) and **Cursor** (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "syntaprompt": {
      "command": "node",
      "args": ["/path/to/SyntaPrompt/packages/mcp/dist/bin.js", "/path/to/prompts", "--target", "claude"]
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`)

```json
{
  "servers": {
    "syntaprompt": {
      "type": "stdio",
      "command": "node",
      "args": ["/path/to/SyntaPrompt/packages/mcp/dist/bin.js", "${workspaceFolder}", "--target", "gpt"]
    }
  }
}
```

Notes

- MCP prompt messages have no system role, so a prompt returns one user message: the compiled text
  (system part first). Use `upm_compile` with `format: "messages"` when you need the split.
- A workflow prompt returns the single-message form (all steps, run in order by the model). To run steps
  one by one against an API, use `upm run` from `@syntaprompt/cli`.
- Two files with the same `id` are served as `id` and `id-2`. Invalid files are listed by `upm_list` and logged.
