export interface GlassReflection {
    x: number;
    width: number;
    faint: boolean;
}

export class DisplayGlass {
    static readonly fewest = 2;
    static readonly roomPerReflection = 200;
    static readonly wide = 24;
    static readonly narrow = 12;
    static readonly offset = 0.3;

    static reflections(width: number): GlassReflection[] {
        const count = Math.max(
            DisplayGlass.fewest,
            Math.round(width / DisplayGlass.roomPerReflection),
        );
        const spacing = width / count;

        return Array.from({ length: count }, (_, index) => ({
            x: Math.round(spacing * (index + DisplayGlass.offset)),
            width: index % 2 === 0 ? DisplayGlass.wide : DisplayGlass.narrow,
            faint: index % 2 === 1,
        }));
    }
}
