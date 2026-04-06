"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import toast from "react-hot-toast";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";

type Msg = {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; name: string };
};

export default function ChatRoom({
  isPro,
  userId,
  userName,
}: {
  isPro: boolean;
  userId: string;
  userName: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [onlineCount, setOnlineCount] = useState(1);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Load initial messages
  useEffect(() => {
    fetch("/api/messages")
      .then((r) => r.json())
      .then((data) => {
        setMessages(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Supabase Realtime — Postgres Changes + Presence + Broadcast
  useEffect(() => {
    const channel = supabase.channel("chat-room", {
      config: { presence: { key: userId } },
    });
    channelRef.current = channel;

    // New messages via broadcast
    channel.on("broadcast", { event: "new-message" }, ({ payload }) => {
      const newMsg = payload as Msg;
      setMessages((prev) =>
        prev.some((m) => m.id === newMsg.id || m.id.startsWith("temp-")) &&
        prev.some((m) => m.id.startsWith("temp-") && m.user.id === newMsg.user.id && m.content === newMsg.content)
          ? prev.map((m) =>
              m.id.startsWith("temp-") && m.user.id === newMsg.user.id && m.content === newMsg.content
                ? newMsg
                : m
            )
          : prev.some((m) => m.id === newMsg.id)
          ? prev
          : [...prev, newMsg]
      );
      if (document.hidden) {
        toast(`New message in chat`, { icon: "💬" });
      }
    });

    // Online presence
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      setOnlineCount(Object.keys(state).length);
    });

    // Typing broadcast
    channel.on("broadcast", { event: "typing" }, ({ payload }) => {
      if (payload.userId === userId) return;
      setTypingUsers((prev) => Array.from(new Set([...prev, payload.name])));
      setTimeout(() => {
        setTypingUsers((prev) => prev.filter((n) => n !== payload.name));
      }, 2500);
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ userId, name: userName });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, userName]);

  const broadcastTyping = useCallback(() => {
    channelRef.current?.send({
      type: "broadcast",
      event: "typing",
      payload: { userId, name: userName },
    });
  }, [userId, userName]);

  const sendMessage = async (content: string) => {
    // Optimistic update — show instantly
    const tempMsg: Msg = {
      id: `temp-${Date.now()}`,
      content,
      createdAt: new Date().toISOString(),
      user: { id: userId, name: userName },
    };
    setMessages((prev) => [...prev, tempMsg]);

    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });

    if (!res.ok) {
      // Roll back on error
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
      const d = await res.json();
      toast.error(d.error ?? "Failed to send");
    } else {
      // Replace temp with real message from server
      const real: Msg = await res.json();
      setMessages((prev) =>
        prev.map((m) => (m.id === tempMsg.id ? real : m))
      );
      // Broadcast to all other connected users
      channelRef.current?.send({
        type: "broadcast",
        event: "new-message",
        payload: real,
      });
    }
  };


  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#0e0e16]">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-indigo-400" />
          <h2 className="font-semibold text-white"># global</h2>
        </div>
        <span className="flex items-center gap-2 text-sm text-gray-400">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          {onlineCount} online
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-gray-500 text-sm">Loading messages...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-600 text-sm">No messages yet. Be the first!</p>
          </div>
        ) : (
          messages.map((m) => (
            <MessageBubble key={m.id} message={m} isOwn={m.user.id === userId} />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div className="px-6 py-1 text-xs text-gray-400 italic animate-pulse">
          {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing...
        </div>
      )}

      {/* Input or upgrade prompt */}
      {isPro ? (
        <MessageInput onSend={sendMessage} onTyping={broadcastTyping} />
      ) : (
        <div className="px-6 py-4 border-t border-white/10 bg-yellow-500/5 flex items-center justify-between">
          <span className="text-sm text-yellow-300">
            🔒 Free plan — read only
          </span>
          <a
            href="/upgrade"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition"
          >
            Upgrade to Pro →
          </a>
        </div>
      )}
    </div>
  );
}
