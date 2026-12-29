import { Undo2 } from 'lucide-react';
import { formatINR } from '@shared/core';
import type { Order } from '@/types';

/** Where the customer's money is after an online-paid order was cancelled or returned. */
export function RefundCard({ order }: { order: Pick<Order, 'refund'> }) {
  if (!order.refund) return null;
  const done = order.refund.status === 'DONE';
  return (
    <div className="flex items-start gap-4 rounded-[1.75rem] bg-mint-50 p-5" role="status" data-testid="refund-card">
      <Undo2 className="mt-0.5 size-6 shrink-0 text-forest-600" />
      <div>
        <p className="font-extrabold text-forest-900">{formatINR(order.refund.amount)} {done ? 'refunded' : 'refund in progress'}</p>
        <p className="text-sm text-charcoal-700">
          {done ? 'We sent it to the UPI, card or bank you paid with. Banks usually show it in 5 to 7 working days.' : 'It goes back to the UPI, card or bank you paid with. You don’t need to do anything.'}
        </p>
      </div>
    </div>
  );
}
