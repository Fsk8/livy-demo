import { useCardBattleController } from "./CardBattleController";
import CardBattleView from "./CardBattleView";

export default function CardBattleTab() {
  const {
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
  } = useCardBattleController();

  return (
    <CardBattleView
      loading={loading}
      parsedResponse={parsedResponse}
      handleFight={handleFight}
      seed={seed}
      setSeed={setSeed}
      p1={p1}
      setP1={setP1}
      p2={p2}
      setP2={setP2}
      summary={summary}
      proofValid={proofValid}
      da={da} // 👈 CRÍTICO: pasar la prop
    />
  );
}
