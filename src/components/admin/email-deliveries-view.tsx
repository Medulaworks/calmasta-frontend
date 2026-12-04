"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { capability } from "@/lib/admin-capabilities";
import { fmtUtc } from "@/lib/admin-client";
import { DataTable, ResourceBoundary, Td, Th, usePaged } from "./ui";

type Delivery = { id: string; kind: string; recipient: string; status: "smtp_accepted" | "smtp_failed"; errorClass: string | null; smtpCode: string | null; smtpCommand: string | null; smtpResponseCode: string | null; createdAt: string };
type PageResult = { items: Delivery[]; nextCursor: string | null; retentionDays: number; masked: boolean };
const kinds = ["verify", "reset", "recap", "plan", "minutes", "password_changed", "invite", "support_ticket", "support_received", "support_reply", "shared_note", "email_template_test", "integration_test"];

export function EmailDeliveriesView() {
  const [kind, setKind] = useState(""); const [status, setStatus] = useState(""); const [days, setDays] = useState("7"); const [recipient, setRecipient] = useState(""); const [reveal, setReveal] = useState(false);
  const canRead = capability("email_delivery_read").allowed;
  const url = useMemo(() => {
    if (!canRead) return null;
    const q = new URLSearchParams({ days, limit: "25" });
    if (kind) q.set("kind", kind); if (status) q.set("status", status); if (recipient.trim()) q.set("recipient", recipient.trim()); if (reveal) q.set("reveal", "1");
    return `/api/admin/emails/deliveries?${q}`;
  }, [canRead, kind, status, days, recipient, reveal]);
  const page = usePaged<Delivery, PageResult>(url, (result) => result.items);
  if (!canRead) return <Card><p className="p-5 text-sm text-muted">Email delivery records are available to staff owners only.</p></Card>;
  return <div className="space-y-4">
    <Card><div className="flex flex-wrap items-end gap-3 p-4">
      <label className="grid gap-1 text-xs text-muted">Time range<select className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={days} onChange={e => setDays(e.target.value)}><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label>
      <label className="grid gap-1 text-xs text-muted">Email type<select className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={kind} onChange={e => setKind(e.target.value)}><option value="">All types</option>{kinds.map(k => <option key={k} value={k}>{k.replaceAll("_", " ")}</option>)}</select></label>
      <label className="grid gap-1 text-xs text-muted">Outcome<select className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={status} onChange={e => setStatus(e.target.value)}><option value="">All outcomes</option><option value="smtp_accepted">SMTP accepted</option><option value="smtp_failed">Failed</option></select></label>
      <label className="grid gap-1 text-xs text-muted">Recipient<input className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={recipient} onChange={e => setRecipient(e.target.value)} maxLength={100} placeholder="Search recipient" /></label>
      <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" checked={reveal} onChange={e => setReveal(e.target.checked)} />Reveal addresses</label>
    </div></Card>
    <ResourceBoundary resource={{ data: page.first, loading: page.status === "loading", fetching: page.more, error: page.status === "error" ? new Error(page.message) : null, reload: page.reload }}>
      {data => <><DataTable label="Email delivery log"><thead><tr><Th>Time</Th><Th>Type</Th><Th>Recipient</Th><Th>Outcome</Th><Th>SMTP details</Th></tr></thead><tbody>{page.rows.length ? page.rows.map(row => <tr key={row.id}><Td className="whitespace-nowrap">{fmtUtc(row.createdAt)}</Td><Td>{row.kind.replaceAll("_", " ")}</Td><Td className="font-mono text-xs">{row.recipient}</Td><Td><Badge tone={row.status === "smtp_failed" ? "danger" : "success"}>{row.status === "smtp_failed" ? "Failed" : "SMTP accepted"}</Badge></Td><Td className="text-xs text-muted">{row.errorClass ?? "–"}{row.smtpCode ? ` · ${row.smtpCode}` : ""}{row.smtpCommand ? ` · ${row.smtpCommand}` : ""}{row.smtpResponseCode ? ` · ${row.smtpResponseCode}` : ""}</Td></tr>) : <tr><td colSpan={5} className="border-b border-border px-4 py-8 text-center text-muted">No email deliveries match these filters.</td></tr>}</tbody></DataTable>{page.message && <p role="alert" className="text-sm text-danger">{page.message}</p>}<p className="text-xs text-muted">Delivery metadata is retained for {data.retentionDays} days. “SMTP accepted” means the mail server accepted the message; it does not confirm inbox delivery.</p>{page.hasMore && <Button variant="secondary" disabled={page.more} onClick={page.loadMore}>{page.more ? "Loading…" : "Load more"}</Button>}</>}
    </ResourceBoundary>
  </div>;
}
