import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { shapePatterns } from '../src/anyShape';

// Vitest supplies `require` and `module` itself, so tests on src/ cannot see
// code that breaks in real ES modules. These tests build the package and load
// it with plain Node instead.
describe('built package', () => {
    const root = resolve(__dirname, '..');
    let outDir: string;

    beforeAll(() => {
        // Inside node_modules so the build can still find chalk, and git ignores it.
        const cache = join(root, 'node_modules', '.cache');
        mkdirSync(cache, { recursive: true });
        outDir = mkdtempSync(join(cache, 'any-pattern-'));
        const tsup = join(root, 'node_modules', 'tsup', 'dist', 'cli-default.js');
        execFileSync(process.execPath, [tsup, '--no-dts', '--out-dir', outDir], {
            cwd: root,
            stdio: 'pipe',
        });
    }, 60_000);

    afterAll(() => {
        if (outDir) rmSync(outDir, { recursive: true, force: true });
    });

    // Runs a real file: `node -e` adds a global `module`, which hides the bug.
    function runFile(name: string, code: string): string {
        const file = join(outDir, name);
        writeFileSync(file, code);
        return execFileSync(process.execPath, [file], { encoding: 'utf8', stdio: 'pipe' });
    }

    it('loads as an ES module (import)', () => {
        const out = runFile(
            'load.mjs',
            `import { renderShape } from './index.mjs'; process.stdout.write(renderShape('heart'));`
        );
        expect(out).toBe(shapePatterns['heart'].join('\n'));
    });

    it('loads as CommonJS (require)', () => {
        const out = runFile(
            'load.cjs',
            `const { renderShape } = require('./index.js'); process.stdout.write(renderShape('heart'));`
        );
        expect(out).toBe(shapePatterns['heart'].join('\n'));
    });
});
