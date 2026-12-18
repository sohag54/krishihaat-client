"use client";

import * as React from "react";
import Link from "next/link";
import { Bot, Loader2, Send, Sparkles, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/layout/public-shell";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { apiFetch } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";

interface ChatMessage {
  role: "user" | "model";
  text: string;
}

export default function HarvestAssistantPage() {
  const { t } = useLanguage();
  const { data: session, isPending } = useSession();

  const user = session?.user as { name?: string; role?: string } | undefined;
  const isBuyer = user?.role === "user";

  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const prompts = [t.ai.prompt1, t.ai.prompt2, t.ai.prompt3];

  async function sendMessage(textToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const nextHistory = [...messages, { role: "user" as const, text: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await apiFetch<{ reply: string }>("/ai/assistant", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-6),
        }),
      });
      if (res?.reply) {
        setMessages((prev) => [...prev, { role: "model", text: res.reply }]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.ai.errorFallback;
      toast.error(msg);
      setMessages((prev) => [...prev, { role: "model", text: msg }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <PublicShell>
      <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            {t.ai.badge}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{t.ai.title}</h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
            {t.ai.subtitle}
          </p>
        </div>

        {isPending ? (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : !user ? (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
            <Bot className="mx-auto h-10 w-10 text-primary" />
            <h2 className="mt-3 text-lg font-bold">{t.ai.loginRequiredTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.ai.loginRequiredDesc}</p>
            <Link href="/login?callbackUrl=%2Fai" className="mt-5 inline-block">
              <Button>{t.ai.loginBtn}</Button>
            </Link>
          </div>
        ) : !isBuyer ? (
          <div className="mt-8 rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
            <Bot className="mx-auto h-10 w-10 text-amber-500" />
            <h2 className="mt-3 text-lg font-bold">{t.ai.buyerOnlyTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.ai.buyerOnlyDesc}</p>
          </div>
        ) : (
          <div className="mt-8 flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            {/* Prompt chips */}
            <div className="flex flex-wrap gap-2 border-b border-border bg-background/60 p-4">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="max-h-[460px] min-h-[300px] space-y-4 overflow-y-auto p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-accent px-4 py-2.5 text-sm leading-relaxed">
                  {t.ai.welcome}
                </div>
              </div>

              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-3 ${
                    msg.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <UserIcon className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </span>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "rounded-tr-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm bg-accent text-foreground"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span>{t.ai.thinking}</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex gap-2 border-t border-border bg-background/60 p-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.ai.placeholder}
                maxLength={1000}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <Button type="submit" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" />
                <span>{t.ai.sendBtn}</span>
              </Button>
            </form>
          </div>
        )}
      </section>
    </PublicShell>
  );
}
