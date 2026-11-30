import { api } from "./upload-client";

export interface SupportTicket {
  id: string;
  name: string;
  subject: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportAttachment {
  filename: string;
  mime: string;
  base64: string;
}

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf", "text/plain", "text/csv", "application/zip"];

export async function fileToAttachment(file: File): Promise<SupportAttachment> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { filename: file.name, mime: file.type, base64: btoa(binary) };
}

export const createSupportTicket = (body: { name: string; email: string; subject: string; message: string; attachment?: SupportAttachment }) =>
  api<SupportTicket>("/api/support/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
