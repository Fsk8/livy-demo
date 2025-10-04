// lib/livy.js
export async function runService({
  serviceId, // compat con tabs viejas
  serviceKey, // 🔑 NUEVO para "battle"
  params,
  withAttestation,
  postToDataAvailability,
}) {
  const body = { params, withAttestation, postToDataAvailability };
  if (serviceId) body.serviceId = serviceId;
  if (serviceKey) body.serviceKey = serviceKey; // <<-- IMPORTANTE

  const r = await fetch("/api/livy/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok || j.success === false) throw j;
  return j;
}
