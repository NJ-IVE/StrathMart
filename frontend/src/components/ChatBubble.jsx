export default function ChatBubble({ message, isOwn }) {
  const time = new Date(message.created_at).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
        isOwn
          ? 'bg-emerald-700 text-white rounded-br-sm'
          : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
      }`}>
        <p className="whitespace-pre-wrap break-words">{message.message_body}</p>
        <p className={`text-xs mt-1 ${isOwn ? 'text-emerald-200' : 'text-gray-400'} text-right`}>
          {time}
          {isOwn && message.is_read && <span className="ml-1">✓✓</span>}
        </p>
      </div>
    </div>
  );
}
