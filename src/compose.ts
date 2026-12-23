/** Blank columns between the two blocks. */
const GAP = 3;

function padToHeight(lines: string[], height: number): string[] {
    const top = Math.floor((height - lines.length) / 2);
    return Array.from({ length: height }, (_, row) => lines[row - top] ?? "");
}

/**
 * Put two plain-text blocks next to each other. The shorter block is centred
 * vertically. Color the result, not the inputs: ANSI codes would count as
 * width and push the right block out of line.
 */
export function beside(left: string[], right: string[]): string[] {
    const height = Math.max(left.length, right.length);
    const width = Math.max(...left.map((line) => line.length)) + GAP;
    const rightRows = padToHeight(right, height);

    return padToHeight(left, height).map((line, row) =>
        (line.padEnd(width) + rightRows[row]).trimEnd()
    );
}
