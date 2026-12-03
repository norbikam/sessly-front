import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'export-brand-icons.py');
const result = spawnSync('python3', [script], { stdio: 'inherit' });
process.exit(result.status ?? 1);
