import { useRef } from 'react';
import { DisplayGlass } from './display-glass.util';
import { FigurineLayout } from './figurine-layout.util';
import { useElementSize } from './use-element-width';

function Figurines({ seed, width, height }: { seed: string; width: number; height: number }) {
    return (
        <>
            {FigurineLayout.place(seed, width, height).map((figurine, index) => (
                <svg
                    key={index}
                    className="display-case__figurine"
                    viewBox={'0 0 ' + figurine.shape.width + ' ' + figurine.shape.height}
                    width={figurine.width}
                    height={figurine.height}
                    style={{
                        left: figurine.x,
                        transform: figurine.flipped ? 'scaleX(-1)' : undefined,
                    }}
                >
                    {figurine.shape.solid && <path d={figurine.shape.solid} />}
                    {figurine.shape.cut && <path fillRule="evenodd" d={figurine.shape.cut} />}
                </svg>
            ))}
            {DisplayGlass.reflections(width).map((reflection, index) => (
                <span
                    key={'glass-' + index}
                    className={
                        reflection.faint
                            ? 'display-case__glass display-case__glass--faint'
                            : 'display-case__glass'
                    }
                    style={{ left: reflection.x, width: reflection.width }}
                />
            ))}
        </>
    );
}

export function DisplayCase({
    seed,
    width,
    height,
    className,
}: {
    seed: string;
    width?: number;
    height?: number;
    className?: string;
}) {
    const element = useRef<HTMLDivElement>(null);
    const measured = useElementSize(element);
    const room =
        width !== undefined && height !== undefined
            ? { width, height }
            : measured && measured.width > 0
              ? measured
              : null;

    return (
        <div
            ref={element}
            className={'display-case' + (className ? ' ' + className : '')}
            aria-hidden="true"
        >
            {room && <Figurines seed={seed} width={room.width} height={room.height} />}
        </div>
    );
}
