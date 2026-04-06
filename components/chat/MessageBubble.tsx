type Props = {
  message: { content: string; createdAt: string; user: { name: string } };
  isOwn: boolean;
};

export default function MessageBubble({ message, isOwn }: Props) {
  return (
    <div className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
      <span className="text-xs text-gray-500 mb-1 px-1">{message.user.name}</span>
      <div
        className={`max-w-xs md:max-w-sm px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
          isOwn
            ? "bg-indigo-600 text-white rounded-tr-sm"
            : "bg-white/8 text-gray-100 rounded-tl-sm border border-white/5"
        }`}
      >
        {message.content}
      </div>
      <span className="text-xs text-gray-600 mt-1 px-1">
        {new Date(message.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </span>
    </div>
  );
}
