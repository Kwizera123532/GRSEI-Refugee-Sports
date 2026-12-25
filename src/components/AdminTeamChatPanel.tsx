import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  User,
} from 'lucide-react';
import { fetchAdminChatThreads, sendAdminChatReply } from '../lib/talentSupabase';
import type { AdminPeerThread, TalentChatThread } from '../types';

export function AdminTeamChatPanel({
  accessToken,
  showNotice,
}: {
  accessToken: string;
  showNotice: (type: 'ok' | 'err', text: string) => void;
}) {
  const [mode, setMode] = useState<'team' | 'peers'>('team');
  const [threads, setThreads] = useState<TalentChatThread[]>([]);
  const [peerThreads, setPeerThreads] = useState<AdminPeerThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPeerKey, setSelectedPeerKey] = useState<string | null>(null);
  const [peerSearch, setPeerSearch] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadThreads = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      const data = await fetchAdminChatThreads(accessToken);
      setThreads(data.teamThreads);
      setPeerThreads(data.peerThreads);
      setSelectedId((prev) => prev || data.teamThreads[0]?.creatorId || null);
      setSelectedPeerKey((prev) => prev || data.peerThreads[0]?.threadKey || null);
      if (!silent) setLoading(false);
    },
    [accessToken]
  );

  useEffect(() => {
    void loadThreads();
    const timer = window.setInterval(() => {
      void loadThreads(true);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [loadThreads]);

  const activeThread = threads.find((t) => t.creatorId === selectedId) || null;
  const totalFlagged = useMemo(
    () => peerThreads.reduce((acc, t) => acc + (t.flaggedCount || 0), 0),
    [peerThreads]
  );

  const visiblePeerThreads = useMemo(() => {
    const q = peerSearch.trim().toLowerCase();
    return peerThreads.filter((t) => {
      if (flaggedOnly && t.flaggedCount === 0) return false;
      if (!q) return true;
      return (
        t.userAName.toLowerCase().includes(q) ||
        t.userBName.toLowerCase().includes(q) ||
        t.messages.some((m) => m.message.toLowerCase().includes(q))
      );
    });
  }, [peerThreads, peerSearch, flaggedOnly]);

  const activePeerThread =
    visiblePeerThreads.find((t) => t.threadKey === selectedPeerKey) ||
    peerThreads.find((t) => t.threadKey === selectedPeerKey) ||
    null;

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeThread?.messages.length, activePeerThread?.messages.length, mode]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    setSending(true);
    const text = replyText.trim();
    setReplyText('');
    const result = await sendAdminChatReply(accessToken, {
      creatorId: activeThread.creatorId,
      creatorName: activeThread.creatorName,
      creatorEmail: activeThread.creatorEmail,
      message: text,
    });
    if (result.ok && result.message) {
      setThreads((prev) =>
        prev.map((t) =>
          t.creatorId === activeThread.creatorId
            ? {
                ...t,
                unreadCount: 0,
                lastMessage: result.message!.message,
                lastSenderRole: 'admin',
                lastAt: result.message!.createdAt,
                messages: [...t.messages, result.message!],
              }
            : t
        )
      );
    } else {
      setReplyText(text);
      showNotice('err', result.error || 'Could not send reply.');
    }
    setSending(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A4A8A]">
            Admin Private Communications
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#0A2A5E]">
            Chats &amp; Anti-Spam Monitor
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Reply to team support threads and review all member-to-member chats privately.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadThreads()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Mode Switch */}
      <div className="inline-flex bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setMode('team')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
            mode === 'team' ? 'bg-[#0A2A5E] text-white' : 'text-slate-600 hover:text-[#0A2A5E]'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Team Support ({threads.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('peers')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg cursor-pointer ${
            mode === 'peers' ? 'bg-[#0A2A5E] text-white' : 'text-slate-600 hover:text-[#0A2A5E]'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>All Member Chats ({peerThreads.length})</span>
          {totalFlagged > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
              {totalFlagged}
            </span>
          )}
        </button>
      </div>

      {mode === 'team' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[480px]">
          {/* Thread List */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Creator Support Threads
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <p className="p-6 text-sm text-slate-500 text-center">Loading chats...</p>
              ) : threads.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 space-y-2">
                  <MessageSquare className="w-7 h-7 mx-auto text-slate-300" aria-hidden="true" />
                  <p>No support messages yet.</p>
                </div>
              ) : (
                threads.map((thread) => {
                  const active = thread.creatorId === selectedId;
                  return (
                    <button
                      key={thread.creatorId}
                      type="button"
                      onClick={() => setSelectedId(thread.creatorId)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        active ? 'bg-[#0A2A5E]/5 border-l-4 border-[#0A2A5E]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[#0A2A5E] truncate">
                          {thread.creatorName}
                        </span>
                        {thread.unreadCount > 0 && (
                          <span className="px-2 py-0.5 text-[11px] font-bold bg-[#27AE60] text-white rounded-full">
                            {thread.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {thread.creatorEmail}
                      </p>
                      <p className="text-xs text-slate-600 truncate mt-1.5">
                        {thread.lastSenderRole === 'admin' ? 'You: ' : ''}
                        {thread.lastMessage}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Conversation */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs">
            {!activeThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-sm text-slate-500">
                <MessageSquare className="w-8 h-8 text-slate-300 mb-2" aria-hidden="true" />
                <p>Select a conversation to read and reply.</p>
              </div>
            ) : (
              <>
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#0A2A5E] text-[#FFD700] flex items-center justify-center">
                    <User className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0A2A5E] truncate">
                      {activeThread.creatorName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {activeThread.creatorEmail}
                    </p>
                  </div>
                </div>

                <div className="flex-1 max-h-[380px] overflow-y-auto p-5 bg-[#F8FAFC] space-y-3">
                  {activeThread.messages.map((msg) => {
                    const isAdmin = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                            isAdmin
                              ? 'bg-[#0A2A5E] text-white rounded-br-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          <p
                            className={`text-[11px] font-semibold mb-0.5 ${
                              isAdmin ? 'text-[#FFD700]' : 'text-[#27AE60]'
                            }`}
                          >
                            {isAdmin ? 'GRSEI Team (You)' : msg.senderName}
                          </p>
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {msg.message}
                          </p>
                          <p
                            className={`text-[10px] mt-1 ${
                              isAdmin ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {new Date(msg.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                <form
                  onSubmit={handleSendReply}
                  className="p-4 border-t border-slate-200 bg-white flex items-center gap-2.5"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    maxLength={1500}
                    placeholder={`Reply to ${activeThread.creatorName}...`}
                    className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-[#0A2A5E] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#27AE60] hover:bg-[#219150] disabled:opacity-50 rounded-xl cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Reply</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={peerSearch}
                onChange={(e) => setPeerSearch(e.target.value)}
                placeholder="Search members or message keywords..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:border-[#0A2A5E] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setFlaggedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                flaggedOnly
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Flagged Only ({totalFlagged})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[460px]">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Member-to-Member Audit (Read-Only)
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {visiblePeerThreads.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-500">
                    No matching conversations.
                  </p>
                ) : (
                  visiblePeerThreads.map((t) => {
                    const active = t.threadKey === selectedPeerKey;
                    return (
                      <button
                        key={t.threadKey}
                        type="button"
                        onClick={() => setSelectedPeerKey(t.threadKey)}
                        className={`w-full text-left p-4 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0A2A5E]/5 border-l-4 border-[#0A2A5E]'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[#0A2A5E] truncate">
                            {t.userAName} ↔ {t.userBName}
                          </span>
                          {t.flaggedCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded-full shrink-0">
                              <AlertTriangle className="w-3 h-3" />
                              {t.flaggedCount}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-1">{t.lastMessage}</p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {new Date(t.lastAt).toLocaleString()}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-xs">
              {!activePeerThread ? (
                <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-500">
                  Select a member conversation to inspect messages.
                </div>
              ) : (
                <>
                  <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-[#0A2A5E]">
                        {activePeerThread.userAName} ↔ {activePeerThread.userBName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {activePeerThread.messages.length} messages · Private admin security log
                      </p>
                    </div>
                  </div>
                  <div className="flex-1 max-h-[400px] overflow-y-auto p-5 bg-[#F8FAFC] space-y-3">
                    {activePeerThread.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-3.5 text-sm border ${
                          m.flagged
                            ? 'bg-amber-50 border-amber-300'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-[#0A2A5E]">
                            {m.senderName}{' '}
                            <span className="font-normal text-slate-400">
                              → {m.recipientName}
                            </span>
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(m.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-slate-800">
                          {m.message}
                        </p>
                        {m.flagged && (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Auto-flagged: contains link or suspicious keywords</span>
                          </p>
                        )}
                      </div>
                    ))}
                    <div ref={bottomRef} />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
