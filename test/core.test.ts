import { describe, it, expect } from 'vitest';
import chalk from 'chalk';
import stripAnsi from 'strip-ansi';
import {
    renderLog,
    renderShape,
    renderAnimal,
    renderMood,
    renderScene,
    shapes,
    animals,
    moods,
} from '../src';
import { shapePatterns } from '../src/anyShape';
import { animalPatterns } from '../src/anyAnimal';
import { moodPatterns } from '../src/anyMood';

describe('render API (pure, no side effects)', () => {
    it('renderLog returns plain capturable output when no color is given', () => {
        const out = renderLog('Hi', { char: '#', spacing: 1 });
        expect(out).toContain('#');
        // no ANSI escape codes when uncolored
        expect(out).not.toMatch(/\[/);
    });

    it('renderLog renders punctuation glyphs', () => {
        const out = renderLog('A!', { char: '#' });
        expect(out.split('\n')).toHaveLength(7);
        expect(out).toContain('#');
    });

    it('renderShape returns the raw pattern joined by newlines', () => {
        expect(renderShape('heart')).toBe(shapePatterns['heart'].join('\n'));
    });

    it('renderShape is case-insensitive', () => {
        expect(renderShape('HEART' as never)).toBe(shapePatterns['heart'].join('\n'));
    });

    it('renderShape throws on unknown shape', () => {
        expect(() => renderShape('nope' as never)).toThrow(/not found/);
    });

    it('renderMood defaults to smiley', () => {
        expect(renderMood()).toBe(moodPatterns['smiley'].join('\n'));
    });

    it('rainbow output differs from a flat color (colors forced on)', () => {
        const prev = chalk.level;
        chalk.level = 3; // force ANSI even in a non-TTY test runner
        try {
            const flat = renderShape('diamond', 'red');
            const rainbow = renderShape('diamond', 'rainbow');
            expect(rainbow).not.toBe(flat);
            expect(rainbow).toMatch(/\[/);
        } finally {
            chalk.level = prev;
        }
    });
});

describe('renderScene', () => {
    it('puts the animal on the left and the banner on the right', () => {
        expect(renderScene('penguin', 'HI', { char: '#' }).split('\n')).toEqual([
            '   .--.       #   #   ###',
            '  |o_o |      #   #    #',
            '  |:_/ |      #   #    #',
            ' //   \\ \\     #####    #',
            '(|     | )    #   #    #',
            "/'\\_   _/`\\   #   #    #",
            '\\___)=(___/   #   #   ###',
        ]);
    });

    it('shows the message under the banner', () => {
        const lines = renderScene('penguin', 'HI', { say: 'Ready!' }).split('\n');
        expect(lines).toHaveLength(9); // 7 banner rows, a blank row, the message
        expect(lines[8]).toBe(' '.repeat(14) + 'Ready!');
    });

    it('keeps every animal and a long banner complete and lined up', () => {
        const banner = renderLog('LONG NAME 123').split('\n');
        for (const animal of animals) {
            const art = animalPatterns[animal];
            const column = Math.max(...art.map((line) => line.length)) + 3;
            const lines = renderScene(animal, 'LONG NAME 123').split('\n');
            const left = lines.map((line) => line.slice(0, column).trimEnd());
            const right = lines.map((line) => line.slice(column));

            expect(lines).toHaveLength(Math.max(art.length, 7));
            expect(left.filter(Boolean)).toEqual(art.map((line) => line.trimEnd()));
            expect(right.filter(Boolean)).toEqual(banner.map((line) => line.trimEnd()));
        }
    });

    it('is plain without a color and has the same text with one', () => {
        const prev = chalk.level;
        chalk.level = 3;
        try {
            const plain = renderScene('cat', 'Hi', { say: 'Hello' });
            const rainbow = renderScene('cat', 'Hi', { say: 'Hello' }, 'rainbow');
            expect(stripAnsi(plain)).toBe(plain);
            expect(rainbow).not.toBe(plain);
            expect(stripAnsi(rainbow)).toBe(plain);
        } finally {
            chalk.level = prev;
        }
    });

    it('throws on unknown animal', () => {
        expect(() => renderScene('dragon' as never, 'Hi')).toThrow('Animal "dragon" not found.');
        expect(() => renderScene('constructor' as never, 'Hi')).toThrow('Animal "constructor" not found.');
    });
});

describe('catalogue / type consistency', () => {
    it('circle is solid and hollow circle is not', () => {
        expect(renderShape('circle')).not.toBe(renderShape('hollow circle'));
        expect(renderShape('circle')).not.toMatch(/\* +\*/);
    });

    it('exposes every shape, animal, and mood key', () => {
        expect([...shapes].sort()).toEqual(Object.keys(shapePatterns).sort());
        expect([...animals].sort()).toEqual(Object.keys(animalPatterns).sort());
        expect([...moods].sort()).toEqual(Object.keys(moodPatterns).sort());
    });

    it('every catalogued entry renders without throwing', () => {
        for (const s of shapes) expect(() => renderShape(s)).not.toThrow();
        for (const a of animals) expect(() => renderAnimal(a)).not.toThrow();
        for (const m of moods) expect(() => renderMood(m)).not.toThrow();
    });
});
