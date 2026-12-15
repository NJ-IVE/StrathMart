export default function ChatBubble({ message, isOwn }) {
  const time = new Date(message.created_at).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-3xl text-sm leading-relaxed ${
        isOwn
          ? 'bg-ink text-cream rounded-br-md'
          : 'bg-card border border-line text-ink rounded-bl-md'
      }`}>
        <p className="whitespace-pre-wrap break-words">{message.message_body}</p>
        <p className={`text-[11px] mt-1 ${isOwn ? 'text-cream/65' : 'text-muted'} text-right`}>
          {time}
          {isOwn && message.is_read && <span className="ml-1 text-accent">✓✓</span>}
        </p>
      </div>
    </div>
  );
}
