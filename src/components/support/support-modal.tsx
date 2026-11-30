"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ATTACHMENT_TYPES, MAX_ATTACHMENT_BYTES, createSupportTicket, fileToAttachment, type SupportAttachment } from "@/lib/support-client";
import { ApiError } from "@/lib/upload-client";

const field = "mt-2 block h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted hover:border-muted/60 focus:border-accent focus:ring-4 focus:ring-accent-solid/20 disabled:opacity-60";

export function SupportModal({ name, email, onClose }: { name: string; email: string; onClose: () => void }) {
  const [n, setN] = useState(name);
  const [e, setE] = useState(email);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  function pickFile(f: File | null) {
    setError(null);
    if (!f) { setFile(null); return; }
    if (!ATTACHMENT_TYPES.includes(f.type)) { setFile(null); setError("Please attach a PNG, JPG, GIF, WebP, PDF, TXT, CSV or ZIP file."); return; }
    if (f.size > MAX_ATTACHMENT_BYTES) { setFile(null); setError("That file is larger than 5 MB."); return; }
    setFile(f);
  }

  const valid = n.trim().length >= 1 && /^\S+@\S+\.\S+$/.test(e.trim()) && subject.trim().length >= 3 && message.trim().length >= 1;

  async function submit() {
    if (!valid || saving) return;
    setSaving(true); setError(null);
    try {
      let attachment: SupportAttachment | undefined;
      if (file) attachment = await fileToAttachment(file);
      await createSupportTicket({ name: n.trim(), email: e.trim(), subject: subject.trim(), message: message.trim(), attachment });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError && err.code === "support_rate_limited" ? "You’ve sent several requests recently. Please wait a bit and try again." : err instanceof Error ? err.message : "We couldn’t send your request. Please try again.");
    } finally { setSaving(false); }
  }

  return (
    <Dialog title="Contact support" onClose={onClose}>
      {done ? (
        <div className="space-y-4">
          <p className="text-sm">Thanks — we’ve received your request and will reply to <strong className="font-medium">{e.trim()}</strong>.</p>
          <div className="flex justify-end"><Button variant="primary" onClick={onClose}>Done</Button></div>
        </div>
      ) : (
        <div className="space-y-4">
          <label className="block text-sm"><span className="font-medium">Your name</span>
            <input value={n} onChange={(ev) => setN(ev.target.value)} maxLength={160} className={field} /></label>
          <label className="block text-sm"><span className="font-medium">Your email</span>
            <input type="email" value={e} onChange={(ev) => setE(ev.target.value)} className={field} /></label>
          <label className="block text-sm"><span className="font-medium">Subject</span>
            <input value={subject} onChange={(ev) => setSubject(ev.target.value)} maxLength={120} placeholder="What’s the issue?" className={field} /></label>
          <label className="block text-sm"><span className="font-medium">How can we help?</span>
            <textarea value={message} onChange={(ev) => setMessage(ev.target.value)} rows={4} maxLength={4000} className={`${field} h-auto py-2`} /></label>
          <div className="block text-sm"><span className="font-medium">Attachment <span className="font-normal text-muted">(optional, up to 5 MB)</span></span>
            <input type="file" accept={ATTACHMENT_TYPES.join(",")} disabled={saving} onChange={(ev) => pickFile(ev.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-border file:bg-surface file:px-3 file:py-2 file:text-sm" />
            {file && <p className="mt-2 text-xs text-muted">{file.name} · {(file.size / 1024).toFixed(0)} KB <button type="button" className="underline" disabled={saving} onClick={() => setFile(null)}>Remove</button></p>}
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={!valid || saving} onClick={() => void submit()}>{saving ? "Sending…" : "Send request"}</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
