# <img src="moped/assets/icon.png" alt="" width="42" align="top"> Moped MCP for Claude Code and Codex

Give your coding agent a persistent Linux machine on [moped.dev](https://moped.dev/). Start a build, close your laptop, then check the job from a new session. Files in `/workspace` survive a VM restart.

The plugin connects directly to your machine's Model Context Protocol (MCP) server over HTTPS. One local build configures both clients. There are no npm dependencies or proxies to run.

[Documentation](https://moped.dev/docs/) · [Dashboard](https://app.moped.dev/) · [Pricing](https://moped.dev/pricing/) · [Support](https://moped.dev/support/)

## 1. Build for your machine

You'll need Node.js 22 or later, Bash, and either Claude Code or Codex with plugin support. If you don't have a machine yet, [join the waitlist](https://moped.dev/signup/?waitlist=1).

Copy the **API address** from your [dashboard](https://app.moped.dev/#setup). Enter the HTTPS address without `/mcp` when prompted. The builder adds that path for you. The public endpoint at `app.moped.dev/mcp` handles signup only.

```bash
git clone https://github.com/banksoalgere/moped-mcp.git
cd moped-mcp
market="$HOME/.local/share/moped-market"
read -rp 'Moped API address (HTTPS): ' MOPED_URL &&
  node build.mjs "$MOPED_URL" "$market"
```

The builder writes the address into a new local marketplace directory. It needs no key and won't overwrite an existing directory. Keep that directory private and in place after installation. Use a separate client profile for each API address to avoid reusing cached connections.

## 2. Set your machine key

Use your saved **machine key**, or select **Create machine key** in the dashboard and save it privately before activation. Anyone with this key can control the VM and read its files. Never use an owner key or paste credentials into chat, source files, or logs.

Check that the server URL printed by the builder matches your dashboard address followed by `/mcp`. You can inspect both configurations under `$market/plugins/moped/`. Claude Code uses `.claude-plugin/plugin.json` and Codex uses `codex-mcp.json`.

Enter the key at the hidden prompt in the same private Bash terminal.

```bash
read -rsp 'Moped machine key: ' MOPED_API_KEY && export MOPED_API_KEY && printf '\n'
```

Repeat this step when starting from a new terminal or after changing keys. Run `unset MOPED_API_KEY` when you're done.

## 3. Install

Choose one client and run its commands in the same terminal.

### Claude Code

```bash
claude plugin marketplace add "$market"
claude plugin install moped@moped-dev
```

### Codex

```bash
codex plugin marketplace add "$market"
codex plugin add moped@moped-dev
```

Launch `claude` or `codex` from that terminal in your project directory. Restart the client if it was already running.

## 4. Check the connection

Start with a read-only check.

> Check my Moped site policy and machine status without starting the VM.

Expect `get_pricing` followed by `get_machine`. Pricing is public. A successful machine status check confirms your key works. If it fails, check that the address and key belong to the same machine and restart your client.

**Commands, jobs and file transfers can start metered compute.** Closing your client can leave the VM running. Stopping the VM ends processes and preserves files in `/workspace`.

Once you've reviewed the rates and limits, try a small job.

> On Moped, run `uname -s` and `pwd`. Save both lines in a new file under `/workspace`, show me its path and contents, then stop the VM if no other work is running.

Expect `Linux` and `/workspace`. In a later session you can ask for the file by name.

## Inspect the plugin

The [builder](build.mjs) generates the two client manifests and copies the [Moped skill](moped/skills/moped/SKILL.md) into the local marketplace. Run `node --test` to check the build without a Moped account or a running VM.

For account or key issues, use [Moped support](https://moped.dev/support/). Keep machine addresses, keys and private logs out of public issues.

[Privacy](https://moped.dev/privacy/) · [Terms](https://moped.dev/terms/)
