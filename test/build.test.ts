import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync, spawnSync } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { renderScene } from '../src';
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

    function runCli(...args: string[]) {
        return spawnSync(process.execPath, [join(outDir, 'cli.js'), ...args], {
            encoding: 'utf8',
            env: { ...process.env, FORCE_COLOR: '0' },
        });
    }

    it('CLI scene prints the animal, banner and message', () => {
        const result = runCli('scene', 'Penguin', 'My', 'App', '--say', 'Ready!', '--char', '#');
        expect(result.status).toBe(0);
        expect(result.stdout).toBe(
            renderScene('penguin', 'My App', { say: 'Ready!', char: '#' }) + '\n\n'
        );
    });

    it('CLI scene shows a message that looks like a flag', () => {
        for (const say of ['-50% off', '-v', '--help', '-l']) {
            const result = runCli('scene', 'cat', 'Hi', '--say', say);
            expect(result.status).toBe(0);
            expect(result.stdout).toBe(renderScene('cat', 'Hi', { say }) + '\n\n');
        }
        expect(runCli('scene', 'cat', 'Hi', '--say').status).toBe(1);
    });

    it('CLI fails on an unknown or missing name', () => {
        for (const kind of ['shape', 'animal', 'mood']) {
            for (const args of [['dragonfly'], ['constructor'], []]) {
                const result = runCli(kind, ...args);
                expect(result.status).toBe(1);
                expect(result.stdout).toBe('');
                expect(result.stderr).not.toBe('');
            }
        }
    });

    it('CLI finds names with spaces, with or without quotes', () => {
        const expected = shapePatterns['hollow circle'].join('\n') + '\n\n';
        for (const args of [['hollow circle'], ['Hollow', 'Circle'], ['hollow', 'circle', '--color', 'red']]) {
            const result = runCli('shape', ...args);
            expect(result.status).toBe(0);
            expect(result.stdout).toBe(expected);
        }
        expect(runCli('shape', 'random').status).toBe(0);
    });

    it('CLI ignores extra words after a name', () => {
        const heart = shapePatterns['heart'].join('\n') + '\n\n';
        expect(runCli('shape', 'heart', 'red').stdout).toBe(heart);
        expect(runCli('animal', 'random', 'cat').status).toBe(0);
    });

    it('CLI scene fails on an unknown animal or missing text', () => {
        for (const args of [['dragon', 'Hi'], ['constructor', 'Hi'], ['cat'], []]) {
            const result = runCli('scene', ...args);
            expect(result.status).toBe(1);
            expect(result.stderr).not.toBe('');
        }
    });
});
