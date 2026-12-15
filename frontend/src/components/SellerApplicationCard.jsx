const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function SellerApplicationCard({ seller, onApprove, onApproveBypass, onReject, processing }) {
  const imagePath = seller.student_id_image_path;
  const imageUrl = imagePath
    ? (imagePath.startsWith('http') ? imagePath : `${API_URL}/uploads/${imagePath.replace(/^.*[\\/]/, '')}`)
    : null;

  return (
    <div className="card p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-ink text-sm">{seller.full_name || 'Unknown'}</p>
          <p className="text-xs text-muted mt-0.5">{seller.email}</p>
          {seller.admission_number && (
            <p className="text-xs text-muted mt-0.5">Admission: {seller.admission_number}</p>
          )}
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-paleyellow text-caution-text border border-caution/40 flex-shrink-0">
          Pending
        </span>
      </div>

      {imageUrl ? (
        <a href={imageUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={imageUrl}
            alt="Student ID"
            className="w-full max-h-48 object-contain rounded-xl border border-line bg-cream hover:opacity-90 transition-opacity cursor-zoom-in"
          />
        </a>
      ) : (
        <div className="w-full h-24 bg-cream border border-line rounded-xl flex items-center justify-center">
          <span className="text-xs text-muted">No ID image available</span>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => onReject(seller.seller_id)}
          disabled={processing === seller.seller_id}
          className="btn btn-danger flex-1 py-2 text-sm"
        >
          {processing === seller.seller_id ? '…' : 'Reject'}
        </button>
        <button
          onClick={() => onApprove(seller.seller_id)}
          disabled={processing === seller.seller_id}
          className="btn btn-accent flex-1 py-2 text-sm"
        >
          {processing === seller.seller_id ? '…' : 'Approve'}
        </button>
      </div>
      <button
        onClick={() => onApproveBypass(seller.seller_id)}
        disabled={processing === seller.seller_id}
        className="btn btn-ghost btn-sm w-full py-1.5 text-xs disabled:cursor-not-allowed"
      >
        {processing === seller.seller_id ? '…' : 'Approve + waive deposit (can publish immediately)'}
      </button>
    </div>
  );
}
