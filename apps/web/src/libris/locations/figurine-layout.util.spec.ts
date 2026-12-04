import { expect, it } from 'vitest';
import { FigurineLayout } from './figurine-layout.util';

it('places the same figurines for the same shelf every time', () => {
    const first = FigurineLayout.place('shelf-a', 420, 84);

    const second = FigurineLayout.place('shelf-a', 420, 84);

    expect(second).toEqual(first);
});

it('places other figurines for another shelf', () => {
    const first = FigurineLayout.place('shelf-a', 420, 84);

    const other = FigurineLayout.place('shelf-b', 420, 84);

    expect(other.map((figurine) => figurine.shape.name)).not.toEqual(
        first.map((figurine) => figurine.shape.name),
    );
});

it('places four to six figurines on a Large shelf', () => {
    const counts = Array.from(
        { length: 50 },
        (_, index) => FigurineLayout.place('shelf-' + index, 420, 84).length,
    );

    expect(Math.min(...counts)).toBeGreaterThanOrEqual(4);
    expect(Math.max(...counts)).toBeLessThanOrEqual(6);
});

it('places two or three figurines on a Small shelf', () => {
    const counts = Array.from(
        { length: 50 },
        (_, index) => FigurineLayout.place('shelf-' + index, 210, 84).length,
    );

    expect(Math.min(...counts)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...counts)).toBeLessThanOrEqual(3);
});

it('never places the same figurine twice on a shelf', () => {
    const names = FigurineLayout.place('shelf-a', 420, 84).map((figurine) => figurine.shape.name);

    expect(new Set(names).size).toBe(names.length);
});

it('keeps every figurine inside the shelf without overlapping', () => {
    const shelves = Array.from({ length: 50 }, (_, index) =>
        FigurineLayout.place('shelf-' + index, 210, 84),
    );

    const overlapping = shelves.filter((figurines) =>
        figurines.some(
            (figurine, index) =>
                figurine.x < 0 ||
                figurine.x + figurine.width > 210 ||
                (index > 0 &&
                    figurine.x <
                        (figurines[index - 1]?.x ?? 0) + (figurines[index - 1]?.width ?? 0)),
        ),
    );

    expect(overlapping).toEqual([]);
});

it('keeps every figurine between half and four fifths of the shelf height', () => {
    const heights = FigurineLayout.place('shelf-a', 420, 84).map((figurine) => figurine.height);

    expect(Math.min(...heights)).toBeGreaterThanOrEqual(43);
    expect(Math.max(...heights)).toBeLessThanOrEqual(68);
});

it('turns some figurines the other way', () => {
    const flipped = Array.from({ length: 20 }, (_, index) =>
        FigurineLayout.place('shelf-' + index, 420, 84),
    )
        .flat()
        .filter((figurine) => figurine.flipped);

    expect(flipped.length).toBeGreaterThan(0);
});
