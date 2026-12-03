export class LoanLinks {
    static readonly list = '/loans';

    static lend(bookId: string): string {
        return '/loans/lend?book=' + encodeURIComponent(bookId);
    }

    static receiverReturns(receiverId: string): string {
        return '/loans/return?receiver=' + encodeURIComponent(receiverId);
    }

    static returns(receiverId: string, loanId: string): string {
        return LoanLinks.receiverReturns(receiverId) + '&loan=' + encodeURIComponent(loanId);
    }
}
