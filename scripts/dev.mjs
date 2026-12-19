import { spawn } from 'node:child_process';

console.log(`
========================================
  CREWX DEVELOPMENT SERVER
  EVERY EVENT. EVERY CREW.
========================================
  Main Website:      http://localhost:3000
  Client Portal:     http://localhost:3000/client
  Manpower Portal:   http://localhost:3000/manpower
  Operations Portal: http://localhost:3000/operations
  Admin Portal:      http://localhost:3000/admin
========================================
`);

const isWin = process.platform === 'win32';
const child = spawn(isWin ? 'npx.cmd' : 'npx', ['next', 'dev', '-p', '3000'], {
  stdio: 'inherit',
  shell: isWin,
});

child.on('exit', (code) => process.exit(code ?? 0));
