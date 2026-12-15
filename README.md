# mastra-acp-stdout-repro

Minimal reproduction for: **`@mastra/code-sdk`'s ACP server leaks `console.info` output onto stdout, corrupting the JSON-RPC stream.**

ACP over stdio requires every line written to stdout to be a JSON-RPC frame. `runAcpServer()` captures `process.stdout` for the transport but never redirects `process.stdout.write`, and it does not touch `console.info`. `runAcpServer()`'s only caller, `acpMain()`, redirects `console.log` only. Any dependency that logs during a turn — for example `@mastra/core`'s AI SDK warning logger, which emits an `console.info` line the first time it reports a warning — writes a non-JSON line into the middle of the protocol stream, and a strict client fails the turn.

## Run

```bash
npm install
npm run repro
```

`repro.mjs` spawns `server-child.mjs`, which calls the real `runAcpServer()` with a stub session factory (so no model provider or auth is needed) and simulates a dependency logging via `console.info` 300ms after startup. The client sends `initialize` and then asserts that every stdout line parses as JSON.

### Actual result

```
protocol frames: 1
FAIL: 1 non-JSON line(s) on the ACP stdout stream:
  "AI SDK Warning System: To turn off warning logging, set the AI_SDK_LOG_WARNINGS global to false."

A strict ACP client (Zed, T3, ...) fails the turn with a protocol parse error here.
```

### Expected result

```
protocol frames: 2
PASS: stdout carried only JSON-RPC frames
```

## Environment

- `@mastra/code-sdk` 1.23.1 (latest stable at time of writing)
- Node.js v24.15.0, macOS

## Observed in the wild

`mastracode --acp` driven by T3 0.1.16 as a custom ACP agent. First turn succeeds, second turn fails with `AcpProtocolParseError: operation 'decode-wire-message' failed — SyntaxError: Unexpected token 'A', "AI SDK War"... is not valid JSON`. The `AI SDK War…` prefix is the `@mastra/core` warning-logger line, not a protocol frame.

Note that only `console.info`, `console.log` and raw `process.stdout.write` leak — `console.warn` already goes to stderr.
