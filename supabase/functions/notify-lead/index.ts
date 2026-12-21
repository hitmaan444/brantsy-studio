// Supabase Edge Function: emails you when a new lead arrives.
// Triggered by a Database Webhook on INSERT into public.leads (see SETUP.md).
// Secrets to set: RESEND_API_KEY, LEAD_EMAIL_TO, LEAD_EMAIL_FROM, WEBHOOK_SECRET.

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const l = body?.record;
  if (!l) return new Response("no record", { status: 400 });

  const rows: [string, unknown][] = [
    ["Name", l.name], ["Business", l.business], ["Phone", l.phone], ["Package", l.package],
    ["Message", l.message], ["From", [l.utm_source, l.utm_campaign].filter(Boolean).join(" · ")],
  ];
  const html = `<h2>New lead from brantsy.com</h2><table>${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`)
    .join("")}</table><p><a href="https://studio.brantsy.com/admin/#leads">Open admin</a></p>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: Deno.env.get("LEAD_EMAIL_FROM") ?? "BRANTSY <onboarding@resend.dev>",
      to: [Deno.env.get("LEAD_EMAIL_TO")],
      subject: `New lead: ${l.name}${l.business ? " · " + l.business : ""}`,
      html,
    }),
  });
  return new Response(r.ok ? "sent" : await r.text(), { status: r.ok ? 200 : 502 });
});
