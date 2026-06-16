import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function TransactionConfirmPage() {
  const { transactionId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-md mx-auto mt-20 mb-20 px-4">
        <div className="bg-white border border-gray-200 rounded-xl p-8 flex flex-col items-center text-center gap-4">
          <span className="text-5xl">📱</span>
          <h1 className="text-lg font-bold text-gray-900">Check your phone</h1>
          <p className="text-sm text-gray-500 leading-relaxed max-w-xs">
            An M-Pesa payment prompt has been sent to your phone. Enter your PIN to complete the transaction.
          </p>
          <div className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-left flex flex-col gap-1">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">What to do</p>
            <ol className="text-sm text-gray-600 flex flex-col gap-1 mt-1 list-decimal list-inside">
              <li>Open the M-Pesa prompt on your phone</li>
              <li>Confirm the amount and recipient</li>
              <li>Enter your M-Pesa PIN</li>
              <li>Wait for confirmation SMS</li>
            </ol>
          </div>
          {transactionId && (
            <p className="text-xs text-gray-400">
              Reference: <span className="font-mono">{transactionId.slice(0, 8)}…</span>
            </p>
          )}
          <div className="flex flex-col gap-2 w-full pt-2">
            <button
              onClick={() => navigate('/listings')}
              className="w-full bg-emerald-700 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-emerald-800 transition-colors"
            >
              Back to listings
            </button>
            <button
              onClick={() => navigate(-2)}
              className="w-full border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:border-gray-300 transition-colors"
            >
              Return to chat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
