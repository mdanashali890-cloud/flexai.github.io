"use client";

import {
  Plus,
  Search,
  Settings,
  LogOut,
  MessageSquare,
  X,
  Sparkles,
  Home,
  Compass,
  History,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Conversation } from "@/lib/types";
import { getMode } from "@/lib/ai/modes";

type SidebarProps = {
  conversations: Conversation[];
  currentConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation?: (id: string, currentTitle: string) => void;
  onDeleteConversation?: (id: string) => void;
  onOpenSettings?: () => void;
  onLogout: () => Promise<void>;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  user: { name: string; email: string; showEmail?: boolean };
  onSearch?: (query: string) => void;
  searchQuery?: string;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
};

export function Sidebar({
  conversations,
  currentConversationId,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onOpenSettings,
  onLogout,
  sidebarOpen,
  setSidebarOpen,
  user,
  onSearch,
  searchQuery = "",
  collapsed,
  setCollapsed,
}: SidebarProps) {
  const [searchText, setSearchText] = useState(searchQuery);
  const pathname = usePathname();

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchText.toLowerCase()) ||
    getMode(conv.modeId).name.toLowerCase().includes(searchText.toLowerCase()),
  );

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close conversation sidebar"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          dashboard-sidebar fixed z-50 h-full shrink-0
          transform border-r border-[var(--border)]
          bg-[var(--background-secondary)]
          transition-transform duration-300 ease-in-out
          ${collapsed ? "w-[80px]" : "w-[var(--sidebar-width)]"}
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:relative md:translate-x-0
        `}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-4">
            <Logo compact={collapsed} />
            {collapsed ? (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                className="button-icon hidden md:flex"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <ChevronRight size={20} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  className="button-icon hidden md:flex"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="button-icon md:hidden"
                  aria-label="Close sidebar"
                >
                  <X size={20} />
                </button>
              </>
            )}
          </div>

          {!collapsed && (
            <>
              {/* New Chat Button */}
              <div className="p-4">
                <button
                  onClick={onNewChat}
                  className="button-primary h-11 w-full justify-center rounded-xl"
                >
                  <Plus size={18} />
                  New Chat
                </button>
              </div>

              <nav className="space-y-1 px-3 pb-4" aria-label="Primary navigation">
                <Link
                  href="/firebase-dashboard"
                  aria-current={pathname === "/firebase-dashboard" ? "page" : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                    pathname === "/firebase-dashboard"
                      ? "border border-violet-300/10 bg-violet-400/10 font-medium text-violet-200"
                      : "text-[var(--foreground-secondary)] hover:bg-white/[0.04] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Home size={17} />
                  <span>Chat</span>
                </Link>
                <Link
                  href="/tools"
                  aria-current={pathname.startsWith("/tools") ? "page" : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${
                    pathname.startsWith("/tools")
                      ? "border border-violet-300/10 bg-violet-400/10 font-medium text-violet-200"
                      : "text-[var(--foreground-secondary)] hover:bg-white/[0.04] hover:text-[var(--foreground)]"
                  }`}
                >
                  <Compass size={17} />
                  <span>Explore Tools</span>
                </Link>
                <button
                  type="button"
                  onClick={() => document.getElementById("recent-chats")?.scrollIntoView({ behavior: "smooth" })}
                  className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-[var(--foreground-secondary)] transition-colors hover:bg-white/[0.04] hover:text-[var(--foreground)]"
                >
                  <History size={17} />
                  <span>History</span>
                </button>
              </nav>

              {/* Search */}
              <div className="px-4 pb-4">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-secondary)]"
                    size={16}
                  />
                  <input
                    type="text"
                    name="conversation-search"
                    value={searchText}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      onSearch?.(e.target.value);
                    }}
                    placeholder="Search conversations…"
                    aria-label="Search conversations"
                    className="input-primary pl-10"
                  />
                </div>
              </div>

              {/* Conversations List */}
              <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                <div id="recent-chats" className="mb-2 scroll-mt-4 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--foreground-secondary)]">
                  Recent Chats
                </div>
                <div className="space-y-1">
                  {filteredConversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`
                        flex w-full items-center gap-3 rounded-lg px-3 py-3
                        text-left text-sm transition-all
                        ${
                          currentConversationId === conv.id
                            ? "bg-[var(--primary)] text-white"
                            : "text-[var(--foreground-secondary)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                        }
                      `}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectConversation(conv.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <MessageSquare size={16} className="shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block line-clamp-1">{conv.title}</span>
                          <span className="mt-0.5 block truncate text-[10px] opacity-70">
                            {getMode(conv.modeId).name} mode
                          </span>
                        </span>
                      </button>
                      {onRenameConversation && (
                        <button
                          type="button"
                          title="Rename conversation"
                          aria-label={`Rename ${conv.title}`}
                          onClick={() => onRenameConversation(conv.id, conv.title)}
                          className="rounded p-1 opacity-60 hover:bg-white/10 hover:opacity-100"
                        >
                          <Pencil size={13} />
                        </button>
                      )}
                      {onDeleteConversation && (
                        <button
                          type="button"
                          title="Delete conversation"
                          aria-label={`Delete ${conv.title}`}
                          onClick={() => onDeleteConversation(conv.id)}
                          className="rounded p-1 text-red-300 opacity-60 hover:bg-red-500/10 hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                  {filteredConversations.length === 0 && (
                    <div className="py-8 text-center text-[var(--foreground-secondary)]">
                      <Sparkles className="mx-auto mb-2 opacity-50" size={24} />
                      <p className="text-sm">No conversations yet</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Section */}
              <div className="border-t border-[var(--border)] p-4">
                {/* User Profile */}
                <div className="mb-3 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-800 text-sm font-semibold text-white">
                    {user.name ? user.name[0].toUpperCase() : "U"}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-sm font-medium text-[var(--foreground)]">
                      {user.name || "User"}
                    </p>
                    {user.showEmail !== false && (
                      <p className="truncate text-xs text-[var(--foreground-secondary)]">
                        {user.email || "Guest session"}
                      </p>
                    )}
                  </div>
                </div>

                {user.name === "Guest" && (
                  <Link
                    href="/signup"
                    onClick={() => setSidebarOpen(false)}
                    className="mb-2 flex h-9 w-full items-center justify-center rounded-lg border border-violet-300/20 bg-violet-400/[.06] px-3 text-xs font-medium text-violet-100 transition hover:bg-violet-400/[.1]"
                  >
                    Create an account to save chats
                  </Link>
                )}

                {onOpenSettings && (
                  <Link
                    href="/settings"
                    onClick={() => setSidebarOpen(false)}
                    className="flex h-10 w-full items-center gap-3 rounded-xl border border-transparent px-3 text-sm text-[var(--foreground-secondary)] transition-colors hover:border-[var(--border)] hover:bg-[var(--card)] hover:text-[var(--foreground)]"
                  >
                    <Settings size={18} />
                    <span>Settings</span>
                  </Link>
                )}

                {/* Logout Button */}
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex h-10 w-full items-center gap-3 rounded-lg border border-transparent px-3 text-sm text-red-300 transition-colors hover:border-red-400/15 hover:bg-red-500/10 hover:text-red-200"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            </>
          )}

          {collapsed && (
            <div className="flex-1 flex flex-col items-center py-4">
              {/* Minimal icons when collapsed */}
              <nav className="flex flex-col items-center gap-2" aria-label="Compact navigation">
                <button
                  type="button"
                  onClick={onNewChat}
                  className="button-icon"
                  title="New Chat"
                  aria-label="New chat"
                >
                  <Plus size={20} />
                </button>
                <Link
                  href="/firebase-dashboard"
                  onClick={() => setSidebarOpen(false)}
                  className={`button-icon ${pathname === "/firebase-dashboard" ? "border-violet-300/30 bg-violet-400/10 text-violet-200" : ""}`}
                  title="Chat"
                  aria-label="Chat"
                >
                  <Home size={18} />
                </Link>
                <Link
                  href="/tools"
                  onClick={() => setSidebarOpen(false)}
                  className={`button-icon ${pathname.startsWith("/tools") ? "border-violet-300/30 bg-violet-400/10 text-violet-200" : ""}`}
                  title="Explore tools"
                  aria-label="Explore tools"
                >
                  <Compass size={18} />
                </Link>
                <button
                  type="button"
                  onClick={() => document.getElementById("recent-chats")?.scrollIntoView({ behavior: "smooth" })}
                  className="button-icon"
                  title="History"
                  aria-label="History"
                >
                  <History size={18} />
                </button>
                <Link
                  href="/settings"
                  className="button-icon"
                  title="Settings"
                  aria-label="Settings"
                >
                  <Settings size={18} />
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="button-icon text-red-300 hover:text-red-200"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut size={18} />
                </button>
              </nav>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
