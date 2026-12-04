import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ allowed: true, url: "", message: "" }));
vi.mock("@/lib/admin-capabilities", () => ({ capability: () => ({ allowed: state.allowed, reason: state.allowed ? null : "staff_permission_required" }) }));
vi.mock("./ui", async original => ({ ...(await original<typeof import("./ui")>()), usePaged: (url: string | null) => {
  state.url = url ?? "";
  return { rows: [
    { id: "1", kind: "verify", recipient: "j•••@example.test", status: "smtp_accepted", errorClass: null, smtpCode: null, smtpCommand: null, smtpResponseCode: null, createdAt: "2026-12-04T10:00:00Z" },
    { id: "2", kind: "reset", recipient: "a•••@example.test", status: "smtp_failed", errorClass: "timeout", smtpCode: "ETIMEDOUT", smtpCommand: null, smtpResponseCode: null, createdAt: "2026-12-04T10:01:00Z" },
  ], first: { items: [], nextCursor: null, retentionDays: 90, masked: true }, status: "ready", message: state.message, more: false, hasMore: false, loadMore: vi.fn(), reload: vi.fn() };
} }));

import { EmailDeliveriesView } from "./email-deliveries-view";

afterEach(() => { state.allowed = true; state.url = ""; state.message = ""; });

it("shows masked accepted and failed SMTP attempts with honest delivery wording", () => {
  const html = renderToStaticMarkup(createElement(EmailDeliveriesView));
  expect(html).toContain("j•••@example.test");
  expect(html).toContain("SMTP accepted");
  expect(html).toContain("Failed");
  expect(html).toContain("timeout");
  expect(html).toContain("does not confirm inbox delivery");
  expect(html).not.toContain("john@example.test");
  expect(state.url).toContain("days=7");
});

it("does not request records for a role without the capability", () => {
  state.allowed = false;
  const html = renderToStaticMarkup(createElement(EmailDeliveriesView));
  expect(html).toContain("available to staff owners only");
  expect(state.url).toBe("");
});

it("shows a failed next-page request instead of silently leaving the table unchanged", () => {
  state.message = "Could not load the next page.";
  const html = renderToStaticMarkup(createElement(EmailDeliveriesView));
  expect(html).toContain('role="alert"');
  expect(html).toContain("Could not load the next page.");
});
