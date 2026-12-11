import { useState } from "react";
import { useDeals, useMoveDeal } from "../api/hooks";
import type { Deal, Stage } from "../api/types";
import Board from "../components/board/Board";
import DealForm from "../components/forms/DealForm";
import QueryState from "../components/QueryState";

export default function Pipeline() {
  const query = useDeals();
  const move = useMoveDeal();
  const [adding, setAdding] = useState<{ stage?: Stage }>();

  return (
    <>
      <QueryState<Deal[]> query={query}>
        {(deals) => <Board deals={deals} onMove={move} onAdd={(stage) => setAdding({ stage })} />}
      </QueryState>
      {adding && <DealForm stage={adding.stage} onClose={() => setAdding(undefined)} />}
    </>
  );
}
