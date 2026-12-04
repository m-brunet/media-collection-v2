import { expect, it } from 'vitest';
import { DisplayGlass } from './display-glass.util';

it('puts two reflections on a Small shelf', () => {
    const reflections = DisplayGlass.reflections(210);

    expect(reflections).toHaveLength(2);
});

it('never puts fewer than two reflections on a narrow case', () => {
    const reflections = DisplayGlass.reflections(80);

    expect(reflections).toHaveLength(2);
});

it('puts more reflections on a wider case', () => {
    const reflections = DisplayGlass.reflections(1900);

    expect(reflections).toHaveLength(10);
});

it('keeps the reflections the same width whatever the case width', () => {
    const narrow = DisplayGlass.reflections(210).map((reflection) => reflection.width);

    const wide = DisplayGlass.reflections(1900)
        .slice(0, 2)
        .map((reflection) => reflection.width);

    expect(wide).toEqual(narrow);
});

it('alternates a wide reflection and a faint narrow one', () => {
    const reflections = DisplayGlass.reflections(420);

    expect(reflections.map((reflection) => [reflection.width, reflection.faint])).toEqual([
        [24, false],
        [12, true],
    ]);
});
