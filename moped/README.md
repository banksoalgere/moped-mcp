# Moped

Run commands and jobs on your [Moped](https://moped.dev/) Linux VM from Claude Code or Codex.
See the [installation guide](https://github.com/banksoalgere/moped-mcp#readme) to generate a local marketplace.

From the generated marketplace root, install in Claude Code with

```bash
claude plugin marketplace add "$PWD"
claude plugin install moped@moped-dev
```

Or install in Codex with

```bash
codex plugin marketplace add "$PWD"
codex plugin add moped@moped-dev
```

Check that the server URL matches the **API address** in your [dashboard](https://app.moped.dev/) followed by `/mcp`.
Launch the client with the matching machine key in `MOPED_API_KEY`. Keep it out of prompts and files.

> Check my Moped site policy and machine status without starting the VM.

Review rates before running commands, jobs or file transfers. These can start metered compute.
Closing the client can leave the VM running. Stopping the VM ends processes and keeps files in `/workspace`.

[Support](https://moped.dev/support/) · [Privacy](https://moped.dev/privacy/) · [Terms](https://moped.dev/terms/)
