import type { FigurineShape } from './figurine-shapes';
import { figurineShapes } from './figurine-shapes';
import { Required } from '../../shared/required.util';

export interface PlacedFigurine {
    shape: FigurineShape;
    x: number;
    width: number;
    height: number;
    flipped: boolean;
}

export class FigurineLayout {
    static readonly margin = 8;
    static readonly spacing = 10;
    static readonly shortest = 0.52;
    static readonly tallest = 0.81;
    static readonly roomForFewest = 105;
    static readonly roomForMost = 70;
    static readonly mostCopies = 2;
    static readonly copiesApart = 4;

    static place(seed: string, width: number, height: number): PlacedFigurine[] {
        const random = FigurineLayout.random(FigurineLayout.hash(seed));
        const fewest = Math.max(2, Math.floor(width / FigurineLayout.roomForFewest));
        const most = Math.max(fewest, Math.floor(width / FigurineLayout.roomForMost));
        const count = fewest + Math.floor(random() * (most - fewest + 1));
        const chosen = FigurineLayout.picked(random, count).map((shape) => {
            const tall = Math.round(
                height *
                    (FigurineLayout.shortest +
                        random() * (FigurineLayout.tallest - FigurineLayout.shortest)),
            );

            return {
                shape,
                height: tall,
                width: (shape.width * tall) / shape.height,
                flipped: random() < 0.5,
            };
        });

        while (chosen.length > 2 && FigurineLayout.room(chosen) > width) {
            chosen.pop();
        }

        const free = Math.max(
            0,
            width - 2 * FigurineLayout.margin - chosen.reduce((sum, item) => sum + item.width, 0),
        );
        const gaps = chosen.map(() => random() + 0.3);
        const parts = gaps.reduce((sum, gap) => sum + gap, 0) + 0.6;
        let x = FigurineLayout.margin + free * (0.3 / parts);

        return chosen.map((item, index) => {
            const placed = { ...item, x };

            x += item.width + free * ((gaps[index] ?? 0) / parts);

            return placed;
        });
    }

    private static room(chosen: readonly { width: number }[]): number {
        return (
            chosen.reduce((sum, item) => sum + item.width, 0) +
            2 * FigurineLayout.margin +
            chosen.length * FigurineLayout.spacing
        );
    }

    private static picked(random: () => number, count: number): FigurineShape[] {
        const picked: FigurineShape[] = [];

        while (picked.length < count) {
            const recent = picked.slice(-(FigurineLayout.copiesApart - 1));
            const allowed = figurineShapes.filter(
                (shape) =>
                    !recent.includes(shape) &&
                    picked.filter((other) => other === shape).length < FigurineLayout.mostCopies,
            );

            picked.push(
                Required.at(
                    allowed,
                    Math.floor(random() * allowed.length),
                    'a shelf holds far fewer figurines than there are shapes',
                ),
            );
        }

        return picked;
    }

    private static hash(seed: string): number {
        let hash = 2166136261;

        for (const character of seed) {
            hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 16777619);
        }

        return hash >>> 0;
    }

    private static random(seed: number): () => number {
        let state = seed;

        return () => {
            state = (state + 0x6d2b79f5) | 0;
            let mixed = Math.imul(state ^ (state >>> 15), 1 | state);

            mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

            return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
        };
    }
}
