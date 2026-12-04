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
const pageSize = 25;

export function EmailDeliveriesView() {
  const [kind, setKind] = useState(""); const [status, setStatus] = useState(""); const [days, setDays] = useState("7"); const [recipient, setRecipient] = useState(""); const [reveal, setReveal] = useState(false);
  const [pageState, setPageState] = useState<{ url: string | null; page: number }>({ url: null, page: 1 });
  const resetPagination = () => setPageState({ url: null, page: 1 });
  const canRead = capability("email_delivery_read").allowed;
  const url = useMemo(() => {
    if (!canRead) return null;
    const q = new URLSearchParams({ days, limit: "25" });
    if (kind) q.set("kind", kind); if (status) q.set("status", status); if (recipient.trim()) q.set("recipient", recipient.trim()); if (reveal) q.set("reveal", "1");
    return `/api/admin/emails/deliveries?${q}`;
  }, [canRead, kind, status, days, recipient, reveal]);
  const page = usePaged<Delivery, PageResult>(url, (result) => result.items);
  const currentPage = pageState.url === url ? pageState.page : 1;
  const setCurrentPage = (update: number | ((current: number) => number)) => setPageState(previous => {
    const current = previous.url === url ? previous.page : 1;
    return { url, page: typeof update === "function" ? update(current) : update };
  });
  const pageOffset = (currentPage - 1) * pageSize;
  const visibleRows = page.rows.slice(pageOffset, pageOffset + pageSize);
  const hasCachedNextPage = page.rows.length > currentPage * pageSize;
  const nextPage = async () => {
    if (hasCachedNextPage) { setCurrentPage(value => value + 1); return; }
    if (page.hasMore && await page.loadMore()) setCurrentPage(value => value + 1);
  };
  if (!canRead) return <Card><p className="p-5 text-sm text-muted">Email delivery records are available to staff owners only.</p></Card>;
  return <div className="space-y-4">
    <Card><div className="flex flex-wrap items-end gap-3 p-4">
      <label className="grid gap-1 text-xs text-muted">Time range<select className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={days} onChange={e => { setDays(e.target.value); resetPagination(); }}><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label>
      <label className="grid gap-1 text-xs text-muted">Email type<select className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={kind} onChange={e => { setKind(e.target.value); resetPagination(); }}><option value="">All types</option>{kinds.map(k => <option key={k} value={k}>{k.replaceAll("_", " ")}</option>)}</select></label>
      <label className="grid gap-1 text-xs text-muted">Outcome<select className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={status} onChange={e => { setStatus(e.target.value); resetPagination(); }}><option value="">All outcomes</option><option value="smtp_accepted">SMTP accepted</option><option value="smtp_failed">Failed</option></select></label>
      <label className="grid gap-1 text-xs text-muted">Recipient<input className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground" value={recipient} onChange={e => { setRecipient(e.target.value); resetPagination(); }} maxLength={100} placeholder="Search recipient" /></label>
      <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" checked={reveal} onChange={e => { setReveal(e.target.checked); resetPagination(); }} />Reveal addresses</label>
    </div></Card>
    <ResourceBoundary resource={{ data: page.first, loading: page.status === "loading", fetching: page.more, error: page.status === "error" ? new Error(page.message) : null, reload: page.reload }}>
      {data => <><DataTable label="Email delivery log"><thead><tr><Th>Time</Th><Th>Type</Th><Th>Recipient</Th><Th>Outcome</Th><Th>SMTP details</Th></tr></thead><tbody>{visibleRows.length ? visibleRows.map(row => <tr key={row.id}><Td className="whitespace-nowrap">{fmtUtc(row.createdAt)}</Td><Td>{row.kind.replaceAll("_", " ")}</Td><Td className="font-mono text-xs">{row.recipient}</Td><Td><Badge tone={row.status === "smtp_failed" ? "danger" : "success"}>{row.status === "smtp_failed" ? "Failed" : "SMTP accepted"}</Badge></Td><Td className="text-xs text-muted">{row.errorClass ?? "–"}{row.smtpCode ? ` · ${row.smtpCode}` : ""}{row.smtpCommand ? ` · ${row.smtpCommand}` : ""}{row.smtpResponseCode ? ` · ${row.smtpResponseCode}` : ""}</Td></tr>) : <tr><td colSpan={5} className="border-b border-border px-4 py-8 text-center text-muted">No email deliveries match these filters.</td></tr>}</tbody></DataTable>{page.message && <p role="alert" className="text-sm text-danger">{page.message}</p>}{page.rows.length > 0 && <nav aria-label="Email delivery pages" className="mt-4 flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-xs text-muted">Page {currentPage} · Showing {pageOffset + 1}–{pageOffset + visibleRows.length}</p><div className="flex gap-2"><Button variant="secondary" disabled={currentPage === 1 || page.more} onClick={() => setCurrentPage(value => value - 1)}>Previous</Button><Button variant="secondary" disabled={page.more || (!hasCachedNextPage && !page.hasMore)} onClick={() => void nextPage()}>{page.more ? "Loading…" : "Next"}</Button></div></nav>}<p className="mt-4 text-xs text-muted">Delivery metadata is retained for {data.retentionDays} days. “SMTP accepted” means the mail server accepted the message; it does not confirm inbox delivery.</p></>}
    </ResourceBoundary>
  </div>;
}
