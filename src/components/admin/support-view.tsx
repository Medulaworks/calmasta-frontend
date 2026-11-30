"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ToastStack, useToasts } from "@/components/ui/toast";
import { Pencil, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { adminGet, adminPost, adminPut, fmtUtc } from "@/lib/admin-client";
import { capability } from "@/lib/admin-capabilities";
import { Dialog } from "@/components/ui/dialog";
import { DataTable, ResourceBoundary, Td, Th, inputClass, useResource } from "./ui";

type Ticket = { id: string; name: string; email: string; subject: string; status: "open" | "resolved"; createdAt: string; updatedAt: string };
type TicketList = { items: Ticket[]; nextCursor: string | null };
type SupportAttachmentRow = { id: string; filename: string; mime: string; size: number; createdAt: string };
type TicketDetail = { ticket: Ticket & { userId: string | null; resolvedAt: string | null; resolvedBy: string | null }; messages: Array<{ id: string; authorKind: "user" | "admin"; authorId: string | null; body: string; createdAt: string }>; attachments: SupportAttachmentRow[] };
type Settings = { email: string; updatedAt: string | null };
type AttachmentDownload = { id: string; filename: string; mime: string; size: number; base64: string };

const key = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16).padEnd(8, "0");
const field = `mt-2 ${inputClass}`;

const LIST_URL = "/api/admin/support/tickets?limit=100";
const SETTINGS_URL = "/api/admin/support/settings";
const detailUrl = (id: string) => `/api/admin/support/tickets/${id}`;

export function SupportView() {
  const qc = useQueryClient();
  const can = capability("support_manage");
  const settings = useResource<Settings>(SETTINGS_URL);
  const list = useResource<TicketList>(LIST_URL);
  const toasts = useToasts("support");
  const [selected, setSelected] = useState<string | null>(null);
  const detail = useResource<TicketDetail>(selected ? detailUrl(selected) : null);
  const [emailDraft, setEmailDraft] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveSettings() {
    if (!/^\S+@\S+\.\S+$/.test(emailDraft.trim())) { toasts.push({ tone: "danger", message: "Enter a valid email address." }); return; }
    setBusy(true);
    try {
      await adminPut("/api/admin/support/settings", { email: emailDraft.trim(), reason: "Support inbox update" }, { "Idempotency-Key": key() });
      toasts.push({ tone: "success", message: "Support address saved." });
      setSettingsOpen(false);
      settings.reload();
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t save." });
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

  async function refreshThread() {
    if (!selected) return;
    const fresh = await adminGet<TicketDetail>(detailUrl(selected));
    qc.setQueryData(["admin", detailUrl(selected)], fresh);
  }

  async function refreshAll() {
    setBusy(true);
    try {
      const [l, s, d] = await Promise.all([adminGet<TicketList>(LIST_URL), adminGet<Settings>(SETTINGS_URL), selected ? adminGet<TicketDetail>(detailUrl(selected)) : Promise.resolve(null)]);
      qc.setQueryData(["admin", LIST_URL], l);
      qc.setQueryData(["admin", SETTINGS_URL], s);
      if (d) qc.setQueryData(["admin", detailUrl(selected!)], d);
      toasts.push({ tone: "success", message: "Refreshed." });
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t refresh." });
    } finally { setBusy(false); }
  }

  async function sendReply() {
    if (!selected || !reply.trim()) return;
    setBusy(true);
    try {
      await adminPost(`/api/admin/support/tickets/${selected}/replies`, { body: reply.trim(), reason: "Support reply" }, { "Idempotency-Key": key() });
      toasts.push({ tone: "success", message: "Reply sent to the user." });
      setReply("");
      await refreshThread();
      const l = await adminGet<TicketList>(LIST_URL);
      qc.setQueryData(["admin", LIST_URL], l);
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t send." });
    } finally { setBusy(false); }
  }

  async function resolve(action: "resolve" | "reopen") {
    if (!selected) return;
    setBusy(true);
    try {
      await adminPost(`/api/admin/support/tickets/${selected}/resolve`, { action, reason: action === "resolve" ? "Marked resolved" : "Reopened" }, { "Idempotency-Key": key() });
      toasts.push({ tone: "success", message: action === "resolve" ? "Ticket resolved." : "Ticket reopened." });
      await refreshThread();
      const l = await adminGet<TicketList>(LIST_URL);
      qc.setQueryData(["admin", LIST_URL], l);
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t update." });
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-3 p-4">
          <span className="text-sm text-muted">Support inbox:</span>
          <span className="text-sm font-medium">{settings.data?.email ?? "—"}</span>
          <button type="button" aria-label="Edit support address" disabled={!can.allowed} title={!can.allowed ? can.reason ?? undefined : "Edit support address"} onClick={() => { setEmailDraft(settings.data?.email ?? ""); setSettingsOpen(true); }} className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground disabled:opacity-50">
            <Pencil aria-hidden className="size-4" />
          </button>
        </div>
      </Card>
      {settingsOpen && (
        <Dialog title="Edit support address" onClose={() => setSettingsOpen(false)}>
          <div className="space-y-4">
            <label className="block text-sm"><span className="font-medium">Support inbox</span>
              <input type="email" value={emailDraft} disabled={!can.allowed || busy} onChange={(e) => setEmailDraft(e.target.value)} className={field} /></label>
            <p className="text-sm text-muted">New tickets are emailed here. Replies go to the user’s email address.</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" disabled={busy} onClick={() => setSettingsOpen(false)}>Cancel</Button>
              <Button variant="primary" disabled={!can.allowed || busy} onClick={() => void saveSettings()}>{busy ? "Saving…" : "Save"}</Button>
            </div>
          </div>
        </Dialog>
      )}

      <ResourceBoundary resource={list}>
        {(data: TicketList) => (
          <section aria-labelledby="sup" className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 id="sup" className="text-sm font-semibold">Tickets <span className="font-normal text-muted">({data.items.length})</span></h2>
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => void refreshAll()}>
                <RefreshCw aria-hidden className={`size-4 ${busy ? "animate-spin" : ""}`} /> Refresh
              </Button>
            </div>
            {list.loading ? (
              <div role="status" className="text-sm text-muted">Loading tickets…</div>
            ) : data.items.length === 0 ? (
              <Card><EmptyState title="No tickets yet" body="Support requests from users will appear here." /></Card>
            ) : (
              <DataTable label="Support tickets">
                <thead><tr><Th>Subject</Th><Th>Contact</Th><Th>Status</Th><Th wide>Updated</Th><Th><span className="sr-only">Open</span></Th></tr></thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t.id}>
                      <Td><span className="font-medium">{t.subject}</span><span className="block text-xs text-muted">{t.name}</span></Td>
                      <Td className="text-muted">{t.email}</Td>
                      <Td>{t.status === "open" ? <Badge tone="info">Open</Badge> : <Badge tone="success">Resolved</Badge>}</Td>
                      <Td wide className="whitespace-nowrap text-muted">{fmtUtc(t.updatedAt)}</Td>
                      <Td className="whitespace-nowrap"><Button variant="secondary" size="sm" onClick={() => setSelected(t.id)}>Open</Button></Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
          </section>
        )}
      </ResourceBoundary>

      {selected && (
        <Card>
          <ResourceBoundary resource={detail}>
            {(d: TicketDetail) => (
              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold">{d.ticket.subject}</h2>
                    <p className="text-sm text-muted">{d.ticket.name} · {d.ticket.email}</p>
                  </div>
                  {d.ticket.status === "open" ? <Badge tone="info">Open</Badge> : <Badge tone="success">Resolved</Badge>}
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
                <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Close</Button>
              </div>
            )}
          </ResourceBoundary>
        </Card>
      )}
      <ToastStack items={toasts.items} onDismiss={toasts.dismiss} />
    </div>
  );
}
