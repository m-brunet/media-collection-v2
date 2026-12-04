import { expect, it } from 'vitest';
import { LoanShelfLayout } from './loan-shelf-layout.util';

it('keeps six places before the shelf is measured', () => {
    const places = LoanShelfLayout.places(null, 8);

    expect(places).toEqual({ columns: 6, covers: 5 });
});

it('fits as many covers at their largest size as the shelf allows', () => {
    const places = LoanShelfLayout.places(1540, 20);

    expect(places).toEqual({ columns: 10, covers: 9 });
});

it('keeps four places on a narrow shelf, letting the covers shrink', () => {
    const places = LoanShelfLayout.places(400, 8);

    expect(places).toEqual({ columns: 4, covers: 3 });
});

it('shows every cover without a tile when they all fit', () => {
    const places = LoanShelfLayout.places(1540, 10);

    expect(places).toEqual({ columns: 10, covers: 10 });
});
