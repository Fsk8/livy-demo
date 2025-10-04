import { createClient, SDKError } from "@livylabs/sdk";
import debug from "debug";

const log = debug("livy:api:run");
const logError = debug("livy:api:run:error");

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      serviceId, // compat con tabs existentes
      serviceKey, // NUEVO: clave corta (seq, time, coin, price, battle)
      params = {},
      withAttestation = true,
      postToDataAvailability = false,
    } = req.body;

    // Mapa de claves → IDs (solo server-side)
    const SERVICE_MAP = {
      seq: process.env.SEQ_SERVICE_ID,
      time: process.env.TIME_SERVICE_ID,
      coin: process.env.COIN_SERVICE_ID,
      price: process.env.PRICE_SERVICE_ID,
      battle: process.env.BATTLE_SERVICE_ID, // 👈 tu nueva pestaña
    };

    // Resolver el ID
    const resolvedServiceId =
      serviceId || (serviceKey ? SERVICE_MAP[serviceKey] : null);

    if (!resolvedServiceId) {
      return res.status(400).json({ error: "serviceId is required" });
    }

    const apiKey = process.env.USER_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: "Missing USER_API_KEY" });
    }

    // Cliente Livy
    const client = createClient({ apiKey });

    // Ejecutar el servicio en el TEE
    const result = await client.run({
      serviceId: resolvedServiceId,
      params,
      withAttestation,
      postToDataAvailability,
    });
    console.log("[/api/livy/run] keys:", Object.keys(result));
    console.log("[/api/livy/run] postedToDA:", result.postedToDataAvailability);
    console.log("[/api/livy/run] DA result:", result.dataAvailabilityResult);

    const proofValid = withAttestation
      ? await result.verifyAttestation()
      : true;

    // Respuesta limpia al frontend
    res.status(200).json({
      output: result.output,
      proofValid,
      success: true,
      postedToDataAvailability: result.postedToDataAvailability,
      dataAvailabilityResult: result.dataAvailabilityResult,
    });
  } catch (err) {
    logError("Livy API Error:", err);

    if (err instanceof SDKError) {
      return res.status(400).json({
        error: err.message,
        code: err.code,
        success: false,
      });
    }

    res.status(500).json({
      error: err.message,
      success: false,
    });
  }
}
