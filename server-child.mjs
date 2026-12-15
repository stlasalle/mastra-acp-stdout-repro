// The agent side: what `mastracode --acp` runs, with a stub session factory so no
// model provider or auth is needed.
import { runAcpServer } from '@mastra/code-sdk/acp/server';

// Stand-in for any library that logs while a turn is in flight. In the real
// failure this is @mastra/core's AI SDK warning logger, which calls console.info
// once per process the first time it has a warning to report.
setTimeout(() => {
  console.info(
    'AI SDK Warning System: To turn off warning logging, set the AI_SDK_LOG_WARNINGS global to false.',
  );
}, 300);

// Stub session factory: runAcpServer's only injected dependency.
await runAcpServer(async () => ({ dispose: async () => {} }));
