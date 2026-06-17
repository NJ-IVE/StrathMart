const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function SellerApplicationCard({ seller, onApprove, onApproveBypass, onReject, processing }) {
  const imagePath = seller.student_id_image_path;
  const imageUrl = imagePath
    ? (imagePath.startsWith('http') ? imagePath : `${API_URL}/uploads/${imagePath.replace(/^.*[\\/]/, '')}`)
    : null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-gray-900 text-sm">{seller.full_name || 'Unknown'}</p>
          <p className="text-xs text-gray-500 mt-0.5">{seller.email}</p>
          {seller.admission_number && (
            <p className="text-xs text-gray-400 mt-0.5">Admission: {seller.admission_number}</p>
          )}
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-700 border border-yellow-200 flex-shrink-0">
          Pending
        </span>
      </div>

      {imageUrl ? (
        <a href={imageUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={imageUrl}
            alt="Student ID"
            className="w-full max-h-48 object-contain rounded-lg border border-gray-200 bg-gray-50 hover:opacity-90 transition-opacity cursor-zoom-in"
          />
        </a>
      ) : (
        <div className="w-full h-24 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center">
          <span className="text-xs text-gray-400">No ID image available</span>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => onReject(seller.seller_id)}
          disabled={processing === seller.seller_id}
          className="flex-1 border border-red-200 text-red-600 py-2 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing === seller.seller_id ? '…' : 'Reject'}
        </button>
        <button
          onClick={() => onApprove(seller.seller_id)}
          disabled={processing === seller.seller_id}
          className="flex-1 bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processing === seller.seller_id ? '…' : 'Approve'}
        </button>
      </div>
      <button
        onClick={() => onApproveBypass(seller.seller_id)}
        disabled={processing === seller.seller_id}
        className="w-full border border-emerald-300 text-emerald-700 py-1.5 rounded-lg text-xs font-medium hover:bg-emerald-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {processing === seller.seller_id ? '…' : 'Approve + waive deposit (can publish immediately)'}
      </button>
    </div>
  );
}
