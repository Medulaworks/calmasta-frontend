"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { adminDelete, adminGet, adminPatch, adminPost, adminPut } from "@/lib/admin-client";
import { capability } from "@/lib/admin-capabilities";
import { ToastStack, useToasts } from "@/components/ui/toast";
import { inputClass } from "./ui";

type Plan = { id: string; name: string; description: string; status: string; rank: number; version: number; priceCents: number; currency: string; billingCycle: "monthly" | "annual" | "one_time"; durationDays: number; minutesAllowance: number; rollover: boolean; features: string[]; limits: Record<string, unknown>; trialDays: number; maxUsageMinutes: number | null };
type MappingList = { scope: { environment: string; storeHost: string | null; configured: boolean }; mappings: Array<{ planId: string; productId: number; variationId: number }> };
type Props = { planId: string | null };
const field = `mt-1 ${inputClass}`;
const integerText = (raw: string, min: number, max = Number.MAX_SAFE_INTEGER) => /^\d+$/.test(raw.trim()) && Number(raw) >= min && Number(raw) <= max;
const key = () => crypto.randomUUID();
const createdToastKey = "joobah:admin-plan-created";

export function BillingPlanForm({ planId }: Props) {
  const router = useRouter();
  const toasts = useToasts("billing-plan-form");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [scope, setScope] = useState<MappingList["scope"] | null>(null);
  const [loading, setLoading] = useState(!!planId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ id: "", name: "", description: "", price: "", currency: "USD", billingCycle: "monthly" as Plan["billingCycle"], durationDays: "30", minutesAllowance: "", rollover: false, trialDays: "0", maxUsageMinutes: "", rank: "99", features: "", limits: "{}", reason: "", confirmRisk: false });
  const [mappingId, setMappingId] = useState("");
  const [variationId, setVariationId] = useState("0");
  const [mappingReason, setMappingReason] = useState("");
  const [mappingSaving, setMappingSaving] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(createdToastKey) === "1") {
        sessionStorage.removeItem(createdToastKey);
        toasts.push({ tone: "success", message: "Plan created." });
      }
    } catch { /* Session storage may be unavailable in private browsing. */ }
  }, [toasts.push]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [mappingData, plansData] = await Promise.all([
          adminGet<MappingList>("/api/admin/billing/woo-plan-mappings"),
          planId ? adminGet<{ plans: Plan[] }>("/api/admin/billing/plans") : Promise.resolve(null),
        ]);
        if (!active) return;
        setScope(mappingData.scope);
        const current = plansData?.plans.find((p) => p.id === planId);
        if (planId && !current) throw new Error("Plan not found or not available to this account.");
        if (current) {
          setPlan(current);
          setForm({ id: current.id, name: current.name, description: current.description ?? "", price: (current.priceCents / 100).toFixed(2), currency: current.currency, billingCycle: current.billingCycle, durationDays: String(current.durationDays), minutesAllowance: String(current.minutesAllowance), rollover: current.rollover, trialDays: String(current.trialDays), maxUsageMinutes: current.maxUsageMinutes == null ? "" : String(current.maxUsageMinutes), rank: String(current.rank), features: (current.features ?? []).join("\n"), limits: JSON.stringify(current.limits ?? {}, null, 2), reason: "", confirmRisk: false });
          const mapping = mappingData.mappings.find((m) => m.planId === current.id);
          if (mapping) { setMappingId(String(mapping.productId)); setVariationId(String(mapping.variationId)); }
        }
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Couldn’t load the plan."); }
      finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [planId]);

  const priceCents = useMemo(() => {
    const price = form.price.trim();
    if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(price)) return null;
    const [whole, fraction = ""] = price.split(".");
    return Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  }, [form.price]);
  const minutesValid = integerText(form.minutesAllowance, 0, 1_000_000);
  const risky = !!plan && priceCents !== null && (priceCents > plan.priceCents || (minutesValid && Number(form.minutesAllowance) < plan.minutesAllowance));
  const parsedLimits = useMemo(() => { try { const value = JSON.parse(form.limits); return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null; } catch { return null; } }, [form.limits]);
  const valid = !!form.name.trim() && (!planId ? /^[a-z][a-z0-9_-]{1,63}$/.test(form.id.trim().toLowerCase()) : true)
    && priceCents !== null && priceCents <= 10_000_000 && minutesValid && integerText(form.durationDays, 1, 3660)
    && integerText(form.trialDays, 0, 365) && integerText(form.rank, 0, 100_000)
    && (!form.maxUsageMinutes || integerText(form.maxUsageMinutes, 0, 1_000_000))
    && /^[A-Za-z]{3,8}$/.test(form.currency) && !!parsedLimits && (!risky || form.confirmRisk) && !!form.reason.trim();

  const submit = async () => {
    if (!valid || priceCents === null || !parsedLimits) return;
    setSaving(true);
    const body = { name: form.name.trim(), description: form.description.trim(), priceCents, currency: form.currency.toUpperCase(), billingCycle: form.billingCycle, durationDays: Number(form.durationDays), minutesAllowance: Number(form.minutesAllowance), rollover: form.rollover, trialDays: Number(form.trialDays), maxUsageMinutes: form.maxUsageMinutes ? Number(form.maxUsageMinutes) : null, rank: Number(form.rank), features: form.features.split("\n").map((s) => s.trim()).filter(Boolean), limits: parsedLimits, confirmRisk: form.confirmRisk, reason: form.reason.trim() };
    try {
      if (plan) {
        await adminPatch(`/api/admin/billing/plans/${encodeURIComponent(plan.id)}`, body);
        toasts.push({ tone: "success", message: "New plan version saved. Existing subscriptions keep their saved terms." });
      } else {
        const newPlanId = form.id.trim().toLowerCase();
        await adminPost("/api/admin/billing/plans", { ...body, id: newPlanId });
        try { sessionStorage.setItem(createdToastKey, "1"); } catch { /* Continue to the new plan even if storage is unavailable. */ }
        setLoading(true);
        router.replace(`/admin/plans/${encodeURIComponent(newPlanId)}/edit`);
        router.refresh();
      }
    } catch (e) { toasts.push({ tone: "danger", message: e instanceof Error ? e.message : "Couldn’t save the plan." }); }
    finally { setSaving(false); }
  };

  const saveMapping = async () => {
    if (!plan || !scope?.configured || !integerText(mappingId, 1) || !integerText(variationId, 0) || !mappingReason.trim()) return;
    setMappingSaving(true);
    try {
      await adminPut(`/api/admin/billing/plans/${encodeURIComponent(plan.id)}/woo-mapping`, { productId: Number(mappingId), variationId: Number(variationId), reason: mappingReason.trim() }, { "Idempotency-Key": key() });
      setMappingReason(""); toasts.push({ tone: "success", message: "Woo product mapping saved. Checkout is unchanged." });
    } catch (e) { toasts.push({ tone: "danger", message: e instanceof Error ? e.message : "Couldn’t save the Woo mapping." }); }
    finally { setMappingSaving(false); }
  };
  const removeMapping = async () => {
    if (!plan || !mappingId || !mappingReason.trim()) return;
    setMappingSaving(true);
    try {
      await adminDelete(`/api/admin/billing/plans/${encodeURIComponent(plan.id)}/woo-mapping`, { reason: mappingReason.trim() }, { "Idempotency-Key": key() });
      setMappingId(""); setVariationId("0"); setMappingReason(""); toasts.push({ tone: "success", message: "Woo product mapping removed. Checkout is unchanged." });
    } catch (e) { toasts.push({ tone: "danger", message: e instanceof Error ? e.message : "Couldn’t remove the Woo mapping." }); }
    finally { setMappingSaving(false); }
  };

  if (!capability("settings_edit").allowed) return <Card><p className="p-5 text-sm text-muted">Your staff role has view-only access. Ask an owner to change plan settings.</p></Card>;
  if (loading) return <Card><p className="p-5 text-sm text-muted">Loading plan…</p></Card>;
  if (error && planId && !plan) return <Card><p role="alert" className="p-5 text-sm text-danger">{error}</p></Card>;
  return <div className="space-y-5">
    <aside role="note" className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm">Plan features and included minutes show on the customer plan page. Woo product mappings don’t change checkout.</aside>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <Card><div className="space-y-6 p-5">
      <section className="grid gap-4 sm:grid-cols-2" aria-labelledby="identity-heading">
        <h2 id="identity-heading" className="sm:col-span-2 text-sm font-semibold">Plan details</h2>
        {!plan && <label className="text-sm"><span className="font-medium">Plan ID</span><input value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} className={field} placeholder="team" aria-invalid={!!form.id && !/^[a-z][a-z0-9_-]{1,63}$/.test(form.id.trim().toLowerCase())} /><small className="mt-1 block text-muted">Permanent slug; it cannot be changed after creation.</small>{!!form.id && !/^[a-z][a-z0-9_-]{1,63}$/.test(form.id.trim().toLowerCase()) && <span role="alert" className="text-danger">Use a lowercase slug starting with a letter; only letters, numbers, hyphens and underscores are allowed.</span>}</label>}
        {plan && <p className="text-sm"><span className="font-medium">Plan ID</span><span className="mt-1 block text-muted">{plan.id} · version {plan.version} · {plan.status}</span></p>}
        <label className="text-sm"><span className="font-medium">Name</span><input value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label>
        <label className="text-sm sm:col-span-2"><span className="font-medium">Description</span><textarea rows={2} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={field} /></label>
        <label className="text-sm"><span className="font-medium">Display order</span><input value={form.rank} onChange={(e) => setForm({ ...form, rank: e.target.value })} inputMode="numeric" className={field} /></label>
      </section>
      <section className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2" aria-labelledby="terms-heading">
        <h2 id="terms-heading" className="sm:col-span-2 text-sm font-semibold">Price and included time</h2>
        <label className="text-sm"><span className="font-medium">Price</span><input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} inputMode="decimal" className={field} placeholder="29.00" aria-invalid={priceCents === null || priceCents > 10_000_000} /><small className="mt-1 block text-muted">Enter up to two decimal places (maximum 10,000,000 cents-equivalent). No silent rounding.</small></label>
        <label className="text-sm"><span className="font-medium">Currency</span><input value={form.currency} maxLength={8} onChange={(e) => setForm({ ...form, currency: e.target.value })} className={field} /></label>
        <label className="text-sm"><span className="font-medium">Billing cycle</span><select value={form.billingCycle} onChange={(e) => setForm({ ...form, billingCycle: e.target.value as Plan["billingCycle"] })} className={field}><option value="monthly">Monthly</option><option value="annual">Annual</option><option value="one_time">One time</option></select></label>
        <label className="text-sm"><span className="font-medium">Duration (days)</span><input value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} inputMode="numeric" className={field} /></label>
        <label className="text-sm"><span className="font-medium">Included minutes</span><input value={form.minutesAllowance} onChange={(e) => setForm({ ...form, minutesAllowance: e.target.value })} inputMode="numeric" className={field} /><small className="mt-1 block text-muted">Hours: {integerText(form.minutesAllowance, 0) ? (Number(form.minutesAllowance) / 60).toFixed(2) : "—"}</small></label>
        <label className="text-sm"><span className="font-medium">Maximum usage minutes (optional)</span><input value={form.maxUsageMinutes} onChange={(e) => setForm({ ...form, maxUsageMinutes: e.target.value })} inputMode="numeric" className={field} aria-invalid={!!form.maxUsageMinutes && !integerText(form.maxUsageMinutes, 0, 1_000_000)} /></label>
        <label className="text-sm"><span className="font-medium">Trial days</span><input value={form.trialDays} onChange={(e) => setForm({ ...form, trialDays: e.target.value })} inputMode="numeric" className={field} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.rollover} onChange={(e) => setForm({ ...form, rollover: e.target.checked })} /> Unused time rolls over</label>
      </section>
      <section className="grid gap-4 border-t border-border pt-5" aria-labelledby="features-heading">
        <h2 id="features-heading" className="text-sm font-semibold">Features and plan limits</h2>
        <label className="text-sm"><span className="font-medium">Feature bullets (one per line)</span><textarea rows={5} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className={field} /></label>
        <label className="text-sm"><span className="font-medium">Plan-specific limits (JSON object)</span><textarea rows={5} value={form.limits} onChange={(e) => setForm({ ...form, limits: e.target.value })} spellCheck={false} className={`${field} font-mono text-xs`} aria-invalid={!parsedLimits} /><small className="mt-1 block text-muted">Unknown keys are preserved when left in the object. Global capture and file-size limits stay in Product Policy.</small>{!parsedLimits && <span role="alert" className="text-danger">Enter a valid JSON object.</span>}</label>
      </section>
      {risky && <label className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm"><input type="checkbox" checked={form.confirmRisk} onChange={(e) => setForm({ ...form, confirmRisk: e.target.checked })} /><span>This raises price or lowers included minutes. Confirm this version applies only to future assignments; saved subscription snapshots stay unchanged.</span></label>}
      <label className="block text-sm"><span className="font-medium">Reason for this change</span><input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} maxLength={500} className={field} /></label>
      <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-border bg-background/95 py-3 backdrop-blur"><ButtonLink href="/admin/plans">Cancel</ButtonLink><Button variant="primary" disabled={!valid || saving} onClick={() => void submit()}>{saving ? "Saving…" : plan ? "Save new version" : "Create plan"}</Button></div>
    </div></Card>
    {plan && <Card><div className="space-y-4 p-5">
      <div><h2 className="text-sm font-semibold">WooCommerce product mapping</h2><p className="mt-1 text-sm text-muted">This associates an existing product with this plan for the displayed environment/store. It does not call WooCommerce or enable checkout.</p></div>
      <p className="rounded-lg bg-surface p-3 text-sm">Scope: {scope?.environment ?? "Loading"} · {scope?.storeHost ?? "No Woo store configured"}</p>
      {!scope?.configured && <p role="status" className="text-sm text-warning">A Woo store URL is not configured for this API environment; mapping edits are unavailable.</p>}
      {plan.status !== "active" && <p role="status" className="text-sm text-warning">This plan is archived. Its existing mapping can be removed, but a new mapping cannot be saved.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm"><span className="font-medium">Product ID</span><input value={mappingId} onChange={(e) => setMappingId(e.target.value)} inputMode="numeric" className={field} placeholder="e.g. 14" /></label>
        <label className="text-sm"><span className="font-medium">Variation ID</span><input value={variationId} onChange={(e) => setVariationId(e.target.value)} inputMode="numeric" className={field} /></label>
        <label className="text-sm sm:col-span-2"><span className="font-medium">Reason</span><input value={mappingReason} onChange={(e) => setMappingReason(e.target.value)} maxLength={500} className={field} /></label>
      </div>
      <div className="flex flex-wrap justify-end gap-2"><Button disabled={!scope?.configured || plan.status !== "active" || !integerText(mappingId, 1) || !integerText(variationId, 0) || !mappingReason.trim() || mappingSaving} onClick={() => void saveMapping()}>{mappingSaving ? "Saving…" : "Save mapping"}</Button>{mappingId && <Button variant="danger" disabled={!mappingReason.trim() || mappingSaving} onClick={() => void removeMapping()}>Remove mapping</Button>}</div>
    </div></Card>}
    <ToastStack items={toasts.items} onDismiss={toasts.dismiss} />
  </div>;
}
