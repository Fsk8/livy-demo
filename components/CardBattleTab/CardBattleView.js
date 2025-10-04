import ServiceResponse from "../shared/ServiceResponse";
import Image from "next/image";

function Badge({ children, type = "default" }) {
  const styles = {
    default: "bg-gray-100 text-gray-700",
    success: "bg-green-100 text-green-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-blue-100 text-blue-700",
    warn: "bg-yellow-100 text-yellow-700",
  }[type];
  return (
    <span
      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${styles}`}
    >
      {children}
    </span>
  );
}

function Stat({ label, value }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="text-xs uppercase tracking-wide text-gray-500">
        {label}
      </span>
      <span className="text-lg font-semibold">{value}</span>
    </div>
  );
}

/* ======= 🔽 NUEVO: mapa de imágenes + helper 🔽 ======= */
// Coloca tus archivos en: public/cards/{drake|golem|mage|rogue|paladin}.png
const CARD_ART = {
  drake: "/cards/dragon.png",
  golem: "/cards/golem.png",
  mage: "/cards/mage.png",
  rogue: "/cards/rogue.png",
  paladin: "/cards/paladin.png",
};

function getCardArtByName(name) {
  if (!name) return null;
  const key = String(name).trim().toLowerCase();
  return CARD_ART[key] || null; // si quieres fallback: || '/cards/placeholder.png'
}
/* ======= 🔼 NUEVO 🔼 ======= */

function CardPanel({ title, atk, def, ok, hits, imgSrc }) {
  return (
    <div className="rounded-2xl border p-4 shadow-sm bg-white">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{title}</h3>
        <div className="flex items-center gap-2">
          <Badge type={ok ? "success" : "danger"}>
            {ok ? "Commit ✓" : "Commit ✗"}
          </Badge>
          {typeof hits === "boolean" && (
            <Badge type={hits ? "success" : "default"}>
              {hits ? "Hits" : "No hit"}
            </Badge>
          )}
        </div>
      </div>

      {imgSrc && (
        <div className="mt-3 overflow-hidden rounded-xl border">
          <Image
            src={imgSrc}
            alt={title}
            width={640}
            height={400}
            className="w-40 h-40 object-contain mx-auto"
            priority
          />
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-gray-50 p-3">
          <Stat label="ATK" value={atk ?? "—"} />
        </div>
        <div className="rounded-xl bg-gray-50 p-3">
          <Stat label="DEF" value={def ?? "—"} />
        </div>
      </div>
    </div>
  );
}

export default function CardBattleView({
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
  da,
}) {
  const renderDABadge = () => {
    if (!da) return <Badge type="warn">DA not posted</Badge>;
    if (da.height)
      return <Badge type="info">DA posted (height {da.height})</Badge>;
    if (da.attempted) return <Badge type="info">DA posted (no metadata)</Badge>;
    return <Badge type="info">DA posted (no metadata)</Badge>;
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">
          Card Battle — Commit + Reveal + DA
        </h2>
        <p className="text-sm text-gray-600">
          El TEE baraja y reparte, comitea (sha256), revela y resuelve en una
          sola ejecución. Publicamos el resultado en Celestia (DA).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 max-w-3xl">
        <input
          className="border rounded px-3 py-2"
          placeholder="Seed opcional (número)"
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
        />
        <input
          className="border rounded px-3 py-2"
          placeholder="Nombre P1"
          value={p1}
          onChange={(e) => setP1(e.target.value)}
        />
        <input
          className="border rounded px-3 py-2"
          placeholder="Nombre P2"
          value={p2}
          onChange={(e) => setP2(e.target.value)}
        />
        <button
          className="px-3 py-2 rounded bg-black text-white disabled:opacity-60"
          onClick={handleFight}
          disabled={loading}
        >
          {loading ? "Running…" : "Fight & Publish to DA"}
        </button>
      </div>

      {summary && (
        <div className="rounded-2xl border p-4 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">Winner</span>
              <span className="text-lg font-semibold">
                {summary.winner || "—"}
              </span>
              {summary.tieBreaker && (
                <Badge type="info">tiebreaker: {summary.tieBreaker}</Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge type={proofValid ? "success" : "danger"}>
                Proof {proofValid ? "Valid" : "Invalid"}
              </Badge>
              {renderDABadge()}
            </div>
          </div>
          {summary.deckHash && (
            <p className="mt-2 text-xs text-gray-500 break-all">
              deck_hash: {summary.deckHash}
            </p>
          )}
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CardPanel
            title={`${p1} — ${summary.p1?.name ?? "???"}`}
            atk={summary.p1?.atk}
            def={summary.p1?.def}
            ok={summary.p1?.ok}
            hits={summary.p1Hits}
            imgSrc={getCardArtByName(summary.p1?.name)}
          />
          <CardPanel
            title={`${p2} — ${summary.p2?.name ?? "???"}`}
            atk={summary.p2?.atk}
            def={summary.p2?.def}
            ok={summary.p2?.ok}
            hits={summary.p2Hits}
            imgSrc={getCardArtByName(summary.p2?.name)}
          />
        </div>
      )}

      {da && !da.height && (
        <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto">
          {JSON.stringify(da, null, 2)}
        </pre>
      )}

      <ServiceResponse
        parsedResponse={parsedResponse}
        loading={loading}
        serviceId={"(via serviceKey: battle)"}
        inputParams={{
          ...(seed ? { seed: Number(seed) } : {}),
          ...(p1 ? { p1_label: p1 } : {}),
          ...(p2 ? { p2_label: p2 } : {}),
        }}
      />
    </div>
  );
}
