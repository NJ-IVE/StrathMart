import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Bunting, PhoneIllustration } from '../components/ui';

const STEPS = [
  'Open the M-Pesa prompt on your phone',
  'Confirm the amount and recipient',
  'Enter your M-Pesa PIN',
  'Wait for confirmation SMS',
];

export default function TransactionConfirmPage() {
  const { transactionId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-md mx-auto mt-10 mb-20 px-4">
        <div className="card overflow-hidden shadow-float">
          {/* Illustration header, like Njia's "Report received" screen */}
          <div className="relative bg-mint px-6 pt-10">
            <Bunting className="absolute inset-x-0 top-0 h-10 w-full" />
            <p className="relative mt-2 -rotate-3 font-display text-3xl font-extrabold tracking-tight text-ink">
              ASANTE!
            </p>
            <PhoneIllustration className="relative -mb-1 mt-2 w-full" />
          </div>

          <div className="flex flex-col gap-5 p-7">
            <div>
              <h1 className="h-display text-4xl">
                Check your <span className="hand-underline">phone</span>
              </h1>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                An M-Pesa payment prompt has been sent to your phone. Enter your PIN to complete the transaction.
              </p>
            </div>

            <div className="card-soft p-5">
              <p className="eyebrow">What to do</p>
              <ol className="mt-3 flex flex-col gap-3">
                {STEPS.map((step, i) => (
                  <li key={step} className="flex items-center gap-3 text-sm text-ink">
                    <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-cream">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            {transactionId && (
              <span className="sticker self-start text-xs">
                Reference: <span className="font-mono">{transactionId.slice(0, 8)}…</span>
              </span>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={() => navigate('/listings')}
                className="btn btn-ink w-full"
              >
                Back to listings
              </button>
              <button
                onClick={() => navigate(-2)}
                className="btn btn-ghost w-full"
              >
                Return to chat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
