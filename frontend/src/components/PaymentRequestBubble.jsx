import { Icon } from './ui';

// Styled as a receipt, like Njia's fare report card: a marigold side strip,
// the amount in display type and a pale footer with the status.
export default function PaymentRequestBubble({ message, isOwn, onPay, paying }) {
  const meta = message.message_meta || {};
  const offerAmount = meta.offer_amount || 0;
  const offerStatus = meta.offer_status || 'pending';

  const time = new Date(message.created_at).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className="flex w-72 overflow-hidden rounded-card border border-line bg-card shadow-float">
        <div className="flex w-9 flex-shrink-0 items-center justify-center bg-accent">
          <span className="-rotate-90 whitespace-nowrap font-display text-[11px] font-extrabold tracking-[0.14em] text-ink">M-PESA</span>
        </div>
        <div className="flex flex-1 flex-col">
          <div className="flex flex-col gap-1 px-4 pt-3 pb-3">
            <span className="eyebrow">Payment request</span>
            <p className="font-display text-3xl font-extrabold leading-none text-ink">
              <span className="mr-1 text-base font-bold">KSh</span>{Number(offerAmount).toLocaleString()}
            </p>
            <p className="text-xs text-muted">Agreed price · {time}</p>
            {offerStatus === 'pending' && !isOwn && (
              <button
                onClick={onPay}
                disabled={paying}
                className="btn btn-accent mt-2 w-full"
              >
                {paying ? 'Initiating payment…' : 'Pay with M-Pesa'}
              </button>
            )}
          </div>
          {offerStatus === 'accepted' && (
            <p className="flex items-center gap-1.5 bg-mint px-4 py-2 text-xs font-bold text-success">
              <Icon name="check" size={14} strokeWidth={2.6} /> Payment confirmed
            </p>
          )}
          {offerStatus === 'pending' && (
            <p className="flex items-center gap-1.5 bg-paleyellow px-4 py-2 text-xs font-bold text-ink">
              <Icon name="clock" size={14} /> {isOwn ? 'Awaiting buyer payment' : 'Waiting for your payment'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
