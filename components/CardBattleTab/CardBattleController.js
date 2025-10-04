import { useState } from "react";
import { runService } from "../../lib/livy";
import { parseServiceResponse } from "../../lib/responseParser";

export function useCardBattleController() {
  const [loading, setLoading] = useState(false);
  const [parsedResponse, setParsedResponse] = useState(null);

  const [seed, setSeed] = useState("");
  const [p1, setP1] = useState("P1");
  const [p2, setP2] = useState("P2");

  const [summary, setSummary] = useState(null);
  const [proofValid, setProofValid] = useState(null);
  const [da, setDa] = useState(null);

  const handleFight = async () => {
    setLoading(true);
    try {
      const params = {};
      if (seed.trim()) params.seed = Number(seed);
      if (p1.trim()) params.p1_label = p1.trim();
      if (p2.trim()) params.p2_label = p2.trim();

      const resp = await runService({
        serviceKey: "battle",
        params,
        withAttestation: true,
        postToDataAvailability: true,
      });

      const parsed = parseServiceResponse(resp, null, "card-battle");
      setParsedResponse(parsed);
      setSummary(parsed.extractedData || null);
      setProofValid(!!parsed.proofValid);

      // 👇 DA robusto: resp -> parsed -> attempted
      const daValue =
        resp?.dataAvailabilityResult ??
        parsed?.dataAvailabilityResult ??
        parsed?.dataAvailability?.technicalDetails ??
        (resp?.postedToDataAvailability ? { attempted: true } : null);

      setDa(daValue);

      // Debug útil
      // console.log('[battle] resp:', resp);
      // console.log('[battle] parsed:', parsed);
      // console.log('[battle] da:', daValue);
    } catch (err) {
      const parsed = parseServiceResponse(null, err, "card-battle");
      setParsedResponse(parsed);
      setSummary(null);
      setProofValid(null);
      setDa(null);
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    parsedResponse,
    handleFight,
    seed,
    setSeed,
    p1,
    setP1,
    p2,
    setP2,
    summary,
    proofValid,
    da, // <- Asegúrate de exportar esto
  };
}
