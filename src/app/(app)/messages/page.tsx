"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { GRADIENT_THEMES } from "@/lib/constants";
import type { Claim, Message } from "@/lib/types";

interface ConversationView {
  claim: Claim;
  otherPerson: { full_name: string; avatar_initials: string };
  eventTitle: string;
  gradient: string;
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<ConversationView[]>([]);
  const [activeClaim, setActiveClaim] = useState<Claim | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      const { data } = await supabase
        .from("claims")
        .select(`
          id, status, host_id, claimer_id, created_at, updated_at, event_id, message,
          event:events(id, title, gradient_index),
          claimer:profiles!claimer_id(id, full_name, avatar_initials),
          host:profiles!host_id(id, full_name, avatar_initials),
          messages(content, sender_id, created_at, read)
        `)
        .or(`claimer_id.eq.${user.id},host_id.eq.${user.id}`)
        .order("updated_at", { ascending: false });

      if (data) {
        const convos: ConversationView[] = data.map((claim: Record<string, unknown>) => {
          const event = claim.event as { title: string; gradient_index: number } | null;
          const claimer = claim.claimer as { full_name: string; avatar_initials: string } | null;
          const host = claim.host as { full_name: string; avatar_initials: string } | null;
          const isHost = claim.host_id === user.id;
          return {
            claim: claim as unknown as Claim,
            otherPerson: isHost
              ? { full_name: claimer?.full_name || "User", avatar_initials: claimer?.avatar_initials || "?" }
              : { full_name: host?.full_name || "Host", avatar_initials: host?.avatar_initials || "?" },
            eventTitle: event?.title || "Event",
            gradient: GRADIENT_THEMES[event?.gradient_index || 0],
          };
        });
        setConversations(convos);
      }
      setLoading(false);
    }
    load();
  }, []);

  const openChat = async (convo: ConversationView) => {
    setActiveClaim(convo.claim);
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("claim_id", convo.claim.id)
      .order("created_at", { ascending: true });
    if (data) setMessages(data);

    // Mark as read
    if (userId) {
      await supabase
        .from("messages")
        .update({ read: true })
        .eq("claim_id", convo.claim.id)
        .neq("sender_id", userId);
    }

    // Realtime subscription
    const channel = supabase
      .channel(`chat-${convo.claim.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `claim_id=eq.${convo.claim.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !activeClaim || !userId) return;

    await supabase.from("messages").insert({
      claim_id: activeClaim.id,
      sender_id: userId,
      content: newMessage.trim(),
    });

    setNewMessage("");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (activeClaim) {
    const convo = conversations.find((c) => c.claim.id === activeClaim.id);
    return (
      <div className="flex flex-col min-h-screen px-5 pt-14">
        {/* Chat Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => setActiveClaim(null)}
            className="flex items-center justify-center cursor-pointer"
            style={{
              background: "rgba(255,255,255,0.06)", border: "none", color: "#fff",
              width: 40, height: 40, borderRadius: "50%", fontSize: 18,
            }}
          >
            ←
          </button>
          <div
            className="flex items-center justify-center text-sm font-bold"
            style={{ width: 40, height: 40, borderRadius: "50%", background: convo?.gradient }}
          >
            {convo?.otherPerson.avatar_initials}
          </div>
          <div>
            <div className="text-[15px] font-semibold">{convo?.otherPerson.full_name}</div>
            <div className="text-[11px]" style={{ color: "#A855F7", fontFamily: "var(--font-mono)" }}>
              Re: {convo?.eventTitle}
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-3 pb-4">
          {messages.map((msg) => {
            const isMine = msg.sender_id === userId;
            return (
              <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className="max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed"
                  style={{
                    background: isMine
                      ? "linear-gradient(135deg, #A855F7, #EC4899)"
                      : "rgba(255,255,255,0.06)",
                    borderBottomRightRadius: isMine ? 4 : 20,
                    borderBottomLeftRadius: isMine ? 20 : 4,
                  }}
                >
                  {msg.content}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div
          className="flex gap-3 py-4"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <input
            type="text"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            className="flex-1 px-4 py-3 rounded-2xl text-sm outline-none"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#fff",
              fontFamily: "var(--font-body)",
            }}
          />
          <button
            onClick={sendMessage}
            className="px-5 py-3 rounded-2xl font-semibold text-sm cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #A855F7, #EC4899)",
              border: "none",
              color: "#fff",
            }}
          >
            Send
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 pt-14 pb-5">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push("/")}
          className="flex items-center justify-center cursor-pointer"
          style={{
            background: "rgba(255,255,255,0.06)", border: "none", color: "#fff",
            width: 40, height: 40, borderRadius: "50%", fontSize: 18,
          }}
        >
          ←
        </button>
        <h2 className="text-2xl font-extrabold" style={{ fontFamily: "var(--font-display)" }}>
          Messages
        </h2>
      </div>

      {loading ? (
        <div className="text-center py-10">
          <div className="text-4xl mb-3 animate-pulse-slow">💬</div>
          <p style={{ color: "#888" }}>Loading conversations...</p>
        </div>
      ) : conversations.length === 0 ? (
        <div className="text-center py-10" style={{ color: "#666" }}>
          <span className="text-5xl block mb-3">💬</span>
          <p>No messages yet</p>
          <p className="text-[13px] mt-1">Claim a +1 to start chatting with hosts!</p>
        </div>
      ) : (
        <>
          {conversations.map((convo, i) => {
            const msgs = (convo.claim as unknown as { messages?: Message[] }).messages || [];
            const lastMsg = msgs[msgs.length - 1];
            const unread = msgs.some((m: Message) => !m.read && m.sender_id !== userId);
            return (
              <div
                key={convo.claim.id}
                onClick={() => openChat(convo)}
                className="flex gap-3.5 py-4 cursor-pointer"
                style={{
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                  animation: `slideUp 0.4s ease-out ${i * 0.1}s both`,
                }}
              >
                <div className="relative">
                  <div
                    className="flex items-center justify-center text-base font-bold"
                    style={{
                      width: 52, height: 52, borderRadius: "50%",
                      background: convo.gradient,
                    }}
                  >
                    {convo.otherPerson.avatar_initials}
                  </div>
                  {unread && (
                    <div
                      className="absolute"
                      style={{
                        top: -2, right: -2, width: 14, height: 14,
                        borderRadius: "50%", background: "#EC4899",
                        border: "2px solid #0A0A0F",
                        animation: "pulse 2s infinite",
                      }}
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="text-[15px]" style={{ fontWeight: unread ? 700 : 500 }}>
                      {convo.otherPerson.full_name}
                    </span>
                    <span className="text-[11px]" style={{ color: unread ? "#A855F7" : "#666" }}>
                      {lastMsg ? new Date(lastMsg.created_at).toLocaleDateString() : ""}
                    </span>
                  </div>
                  <div className="text-[11px] mt-0.5" style={{ color: "#A855F7", fontFamily: "var(--font-mono)" }}>
                    Re: {convo.eventTitle}
                  </div>
                  <p
                    className="text-[13px] mt-1 overflow-hidden text-ellipsis whitespace-nowrap"
                    style={{ color: unread ? "#CCC" : "#888" }}
                  >
                    {lastMsg?.content || convo.claim.message || "No messages yet"}
                  </p>
                </div>
              </div>
            );
          })}
          <div className="text-center py-10" style={{ color: "#444", borderTop: "1px solid rgba(255,255,255,0.04)", marginTop: 8 }}>
            <p className="text-[13px]" style={{ fontFamily: "var(--font-body)" }}>
              That&apos;s all your messages for now ✨
            </p>
          </div>
        </>
      )}
    </div>
  );
}
