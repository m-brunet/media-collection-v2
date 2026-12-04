export interface LoanShelfPlaces {
    columns: number;
    covers: number;
}

export class LoanShelfLayout {
    static readonly coverMaxWidth = 136;
    static readonly gap = 20;
    static readonly fewestColumns = 4;
    static readonly unmeasuredColumns = 6;

    static places(width: number | null, loans: number): LoanShelfPlaces {
        const columns =
            width === null
                ? LoanShelfLayout.unmeasuredColumns
                : Math.max(
                      LoanShelfLayout.fewestColumns,
                      Math.floor(
                          (width + LoanShelfLayout.gap) /
                              (LoanShelfLayout.coverMaxWidth + LoanShelfLayout.gap),
                      ),
                  );

        return { columns, covers: loans <= columns ? loans : columns - 1 };
    }
}
