"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ToastStack, useToasts } from "@/components/ui/toast";
import { adminGet, adminPut, fmtUtc } from "@/lib/admin-client";
import { capability } from "@/lib/admin-capabilities";
import { Dialog } from "@/components/ui/dialog";
import { DataTable, ResourceBoundary, Td, Th, inputClass, useResource } from "./ui";

type Ticket = { id: string; name: string; email: string; subject: string; status: "open" | "resolved"; createdAt: string; updatedAt: string; userName: string | null; userEmail: string | null; avatarUrl: string | null };
type TicketList = { items: Ticket[]; nextCursor: string | null };
type Settings = { email: string; updatedAt: string | null };

const LIST_URL = "/api/admin/support/tickets?limit=100";
const SETTINGS_URL = "/api/admin/support/settings";
const key = () => crypto.randomUUID().replace(/-/g, "").slice(0, 16).padEnd(8, "0");
const field = `mt-2 ${inputClass}`;

export function SupportView() {
  const qc = useQueryClient();
  const can = capability("support_manage");
  const [subject, setSubject] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [debounced, setDebounced] = useState({ subject: "", userEmail: "" });
  const filteredUrl = `${LIST_URL}&subject=${encodeURIComponent(debounced.subject)}&userEmail=${encodeURIComponent(debounced.userEmail)}`;
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced({ subject: subject.trim(), userEmail: userEmail.trim() }), 350);
    return () => window.clearTimeout(t);
  }, [subject, userEmail]);
  const settings = useResource<Settings>(SETTINGS_URL);
  const list = useResource<TicketList>(filteredUrl);
  const toasts = useToasts("support");
  const [emailDraft, setEmailDraft] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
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

  async function refreshAll() {
    setBusy(true);
    try {
      const [l, s] = await Promise.all([adminGet<TicketList>(filteredUrl), adminGet<Settings>(SETTINGS_URL)]);
      qc.setQueryData(["admin", filteredUrl], l);
      qc.setQueryData(["admin", SETTINGS_URL], s);
      toasts.push({ tone: "success", message: "Refreshed." });
    } catch (err) {
      toasts.push({ tone: "danger", message: err instanceof Error ? err.message : "Couldn’t refresh." });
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

      <div className="flex items-center gap-3">
        <h2 id="sup" className="shrink-0 text-sm font-semibold">Tickets <span className="font-normal text-muted">{list.data ? `(${list.data.items.length})` : ""}</span></h2>
        <input type="search" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Search subject…" aria-label="Search by subject" className={`h-9 w-44 ${inputClass}`} />
        <input type="search" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} placeholder="Filter by account email…" aria-label="Filter by account email" className={`h-9 w-56 ${inputClass}`} />
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => void refreshAll()}>
          <RefreshCw aria-hidden className={`size-4 ${busy ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <ResourceBoundary resource={list}>
        {(data: TicketList) => (
          <section aria-labelledby="sup" className="space-y-3">
            {list.loading ? (
              <div role="status" className="text-sm text-muted">Loading tickets…</div>
            ) : data.items.length === 0 ? (
              <Card><EmptyState title="No tickets yet" body="Support requests from users will appear here." /></Card>
            ) : (
              <DataTable label="Support tickets">
                <thead><tr><Th>User</Th><Th>Subject</Th><Th>Contact</Th><Th>Status</Th><Th wide>Updated</Th><Th><span className="sr-only">Open</span></Th></tr></thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t.id}>
                      <Td>
                        <span className="flex items-center gap-2">
                          <Avatar name={t.userName ?? t.name} src={t.avatarUrl} size={32} />
                          <span className="min-w-0"><span className="block truncate font-medium">{t.userName ?? "No account"}</span><span className="block truncate text-xs text-muted">{t.userEmail ?? "—"}</span></span>
                        </span>
                      </Td>
                      <Td><span className="font-medium">{t.subject}</span><span className="block text-xs text-muted">{t.name}</span></Td>
                      <Td className="text-muted">{t.email}</Td>
                      <Td>{t.status === "open" ? <Badge tone="info">Open</Badge> : <Badge tone="success">Resolved</Badge>}</Td>
                      <Td wide className="whitespace-nowrap text-muted">{fmtUtc(t.updatedAt)}</Td>
                      <Td className="whitespace-nowrap"><Link href={`/admin/support/${t.id}`} className={buttonClass("secondary", "", "sm")}>Open</Link></Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
          </section>
        )}
      </ResourceBoundary>
      <ToastStack items={toasts.items} onDismiss={toasts.dismiss} />
    </div>
  );
}
