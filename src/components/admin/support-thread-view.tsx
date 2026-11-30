"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ToastStack, useToasts } from "@/components/ui/toast";
import { adminGet, adminPost, fmtUtc } from "@/lib/admin-client";
import { capability } from "@/lib/admin-capabilities";
import { ResourceBoundary, inputClass, useResource } from "./ui";

type Ticket = { id: string; name: string; email: string; subject: string; status: "open" | "resolved"; createdAt: string; updatedAt: string };
type SupportAttachmentRow = { id: string; filename: string; mime: string; size: number; createdAt: string };
type TicketDetail = { ticket: Ticket & { userId: string | null; resolvedAt: string | null; resolvedBy: string | null }; messages: Array<{ id: string; authorKind: "user" | "admin"; authorId: string | null; body: string; createdAt: string }>; attachments: SupportAttachmentRow[] };
type AttachmentDownload = { id: string; filename: string; mime: string; size: number; base64: string };
type TicketList = { items: Ticket[]; nextCursor: string | null };

const LIST_URL = "/api/admin/support/tickets?limit=100";
const detailUrl = (id: string) => `/api/admin/support/tickets/${id}`;
const key = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16).padEnd(8, "0");
const field = `mt-2 ${inputClass}`;

export function SupportThreadView({ id }: { id: string }) {
  const qc = useQueryClient();
  const can = capability("support_manage");
  const toasts = useToasts("support-thread");
  const detail = useResource<TicketDetail>(detailUrl(id));
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  async function refreshThread() {
    const fresh = await adminGet<TicketDetail>(detailUrl(id));
    qc.setQueryData(["admin", detailUrl(id)], fresh);
  }

  async function refreshAll() {
    setBusy(true);
    try {
      const [l, d] = await Promise.all([adminGet<TicketList>(LIST_URL), adminGet<TicketDetail>(detailUrl(id))]);
      qc.setQueryData(["admin", LIST_URL], l);
      qc.setQueryData(["admin", detailUrl(id)], d);
      toasts.push({ tone: "success", message: "Refreshed." });
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t refresh." });
    } finally { setBusy(false); }
  }

  async function download(a: SupportAttachmentRow) {
    try {
      const data = await adminGet<AttachmentDownload>(`/api/admin/support/attachments/${a.id}`);
      const bytes = Uint8Array.from(atob(data.base64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: data.mime }));
      const link = document.createElement("a");
      link.href = url; link.download = data.filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t download." });
    }
  }

  async function sendReply() {
    if (!reply.trim()) return;
    setBusy(true);
    try {
      await adminPost(`/api/admin/support/tickets/${id}/replies`, { body: reply.trim(), reason: "Support reply" }, { "Idempotency-Key": key() });
      toasts.push({ tone: "success", message: "Reply sent to the user." });
      setReply("");
      await refreshThread();
      qc.setQueryData(["admin", LIST_URL], await adminGet<TicketList>(LIST_URL));
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t send." });
    } finally { setBusy(false); }
  }

  async function resolve(action: "resolve" | "reopen") {
    setBusy(true);
    try {
      await adminPost(`/api/admin/support/tickets/${id}/resolve`, { action, reason: action === "resolve" ? "Marked resolved" : "Reopened" }, { "Idempotency-Key": key() });
      toasts.push({ tone: "success", message: action === "resolve" ? "Ticket resolved." : "Ticket reopened." });
      await refreshThread();
      qc.setQueryData(["admin", LIST_URL], await adminGet<TicketList>(LIST_URL));
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t update." });
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-4">
      <Card>
        <ResourceBoundary resource={detail}>
          {(d: TicketDetail) => (
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">{d.ticket.subject}</h2>
                  <p className="text-sm text-muted">{d.ticket.name} · {d.ticket.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {d.ticket.status === "open" ? <Badge tone="info">Open</Badge> : <Badge tone="success">Resolved</Badge>}
                  <Button variant="secondary" size="sm" disabled={busy} onClick={() => void refreshAll()}>
                    <RefreshCw aria-hidden className={`size-4 ${busy ? "animate-spin" : ""}`} /> Refresh
                  </Button>
                </div>
              </div>
              <div className="space-y-3">
                {d.messages.map((m) => (
                  <div key={m.id} className={`max-w-xl rounded-2xl border border-border p-4 ${m.authorKind === "admin" ? "ml-auto bg-surface" : "bg-background"}`}>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">{m.authorKind === "admin" ? "You" : "User"} · {fmtUtc(m.createdAt)}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{m.body}</p>
                  </div>
                ))}
              </div>
              {d.attachments.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Attachments</h3>
                  {d.attachments.map((a) => (
                    <div key={a.id} className="flex items-center gap-3 text-sm">
                      <span className="min-w-0 flex-1 truncate"><span className="font-medium">{a.filename}</span><span className="block text-xs text-muted">{(a.size / 1024).toFixed(0)} KB · {fmtUtc(a.createdAt)}</span></span>
                      <Button variant="secondary" size="sm" onClick={() => void download(a)}>Download</Button>
                    </div>
                  ))}
                </div>
              )}
              {d.ticket.status === "open" ? (
                <div className="space-y-3">
                  <label className="block text-sm">
                    <span className="font-medium">Reply (sent to {d.ticket.email})</span>
                    <textarea value={reply} disabled={!can.allowed} onChange={(e) => setReply(e.target.value)} rows={4} className={`${field} h-auto py-2`} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" disabled={!can.allowed || busy || !reply.trim()} onClick={() => void sendReply()}>Send reply</Button>
                    <Button variant="secondary" disabled={!can.allowed || busy} onClick={() => void resolve("resolve")}>Resolve ticket</Button>
                  </div>
                </div>
              ) : (
                <Button variant="secondary" disabled={!can.allowed || busy} onClick={() => void resolve("reopen")}>Reopen ticket</Button>
              )}
            </div>
          )}
        </ResourceBoundary>
      </Card>
      <ToastStack items={toasts.items} onDismiss={toasts.dismiss} />
    </div>
  );
}
