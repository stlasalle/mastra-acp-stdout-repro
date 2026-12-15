// The client side. ACP over stdio requires every stdout line to be a JSON frame,
// so this drives one request and reports any stdout line that is not JSON.
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const child = spawn(process.execPath, [fileURLToPath(new URL('server-child.mjs', import.meta.url))], {
  stdio: ['pipe', 'pipe', 'inherit'],
});

const stray = [];
let protocolFrames = 0;
readline.createInterface({ input: child.stdout }).on('line', line => {
  if (!line.trim()) return;
  try {
    JSON.parse(line);
    protocolFrames += 1;
  } catch {
    stray.push(line);
  }
});

child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: 1 } }) + '\n');
setTimeout(() => child.kill('SIGTERM'), 1200);

child.on('exit', () => {
  console.log(`protocol frames: ${protocolFrames}`);
  if (stray.length === 0) {
    console.log('PASS: stdout carried only JSON-RPC frames');
    process.exit(0);
  }
  console.log(`FAIL: ${stray.length} non-JSON line(s) on the ACP stdout stream:`);
  for (const line of stray) console.log(`  ${JSON.stringify(line)}`);
  console.log('\nA strict ACP client (Zed, T3, ...) fails the turn with a protocol parse error here.');
  process.exit(1);
});
