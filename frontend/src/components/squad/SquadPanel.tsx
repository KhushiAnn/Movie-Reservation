import { useState, type FormEvent } from "react";
import type { SquadChatEntry, SquadMember } from "../../lib/squad";

interface SquadPanelProps {
  members: SquadMember[];
  messages: SquadChatEntry[];
  connected: boolean;
  onSendMessage: (text: string) => void;
  inviteUrl: string;
}

export function SquadPanel({ members, messages, connected, onSendMessage, inviteUrl }: SquadPanelProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);

  function handleCopyInvite() {
    navigator.clipboard.writeText(inviteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage(draft);
    setDraft("");
  }

  return (
    <div className="glass-panel rounded-xl p-4 mb-6 animate-fade-in-up opacity-0">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${connected ? "bg-tertiary animate-pulse" : "bg-secondary"}`}
            title={connected ? "Squad connected" : "Connecting…"}
          />
          <span className="text-sm font-semibold text-on-surface">Watch Squad</span>
          <div className="flex -space-x-2 ml-1">
            {members.map((m) => (
              <span
                key={m.userId}
                title={m.userName}
                className="w-7 h-7 rounded-full border-2 border-surface-container flex items-center justify-center text-[10px] font-bold text-surface"
                style={{ backgroundColor: m.colorHex }}
              >
                {m.userName.slice(0, 1).toUpperCase()}
              </span>
            ))}
          </div>
          {members.length === 0 && (
            <span className="text-xs text-on-surface-variant">Waiting for friends to join…</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyInvite}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-medium text-on-surface hover:bg-surface-variant transition-colors"
          >
            <span className="material-symbols-outlined text-sm">{copied ? "check" : "link"}</span>
            {copied ? "Copied!" : "Copy invite link"}
          </button>
          <button
            onClick={() => setChatOpen((o) => !o)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-xs font-medium text-on-surface hover:bg-surface-variant transition-colors"
          >
            <span className="material-symbols-outlined text-sm">chat</span>
            Chat {messages.length > 0 && !chatOpen && `(${messages.length})`}
          </button>
        </div>
      </div>

      {chatOpen && (
        <div className="mt-4 border-t border-hairline pt-3 animate-fade-in">
          <div className="max-h-40 overflow-y-auto space-y-1.5 mb-3 pr-1">
            {messages.length === 0 ? (
              <p className="text-xs text-on-surface-variant">No messages yet — say hi!</p>
            ) : (
              messages.map((m, i) => (
                <p key={i} className="text-xs text-on-surface-variant">
                  <span className="font-semibold" style={{ color: colorForUser(members, m.userId) }}>
                    {m.userName}:
                  </span>{" "}
                  {m.text}
                </p>
              ))
            )}
          </div>
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message your squad…"
              maxLength={200}
              className="flex-1 px-3 py-2 rounded-lg bg-surface-container-high border border-hairline text-xs text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold hover:brightness-110 transition-all"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function colorForUser(members: SquadMember[], userId: string): string | undefined {
  return members.find((m) => m.userId === userId)?.colorHex;
}
