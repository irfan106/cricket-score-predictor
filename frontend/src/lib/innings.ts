import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getProjection } from "api/client";
import type { LoggedBall } from "components/predictor/BallPad";
import { useDebounced } from "./hooks";
import { applyBall, normalise, validate, type Ball, type MatchState } from "./match-state";

interface LogEntry extends LoggedBall {
  before: MatchState;
  recentRuns: number;
}

/** One innings being edited: its state, the balls tapped in, and the live projection for it. */
export function useInnings(initial: () => MatchState, maxOvers: number) {
  const [state, setState] = useState(() => normalise(initial()));
  const [log, setLog] = useState<LogEntry[]>([]);

  const errors = useMemo(() => validate(state, maxOvers), [state, maxOvers]);
  const settled = useDebounced(state, 180);
  const projectionQuery = useQuery({
    queryKey: ["projection", settled],
    queryFn: ({ signal }) => getProjection(settled, signal),
    enabled: Object.keys(validate(settled, maxOvers)).length === 0,
    placeholderData: keepPreviousData,
  });

  return {
    state,
    /** The state the projection is for. It trails `state` by a moment while someone types. */
    settled,
    errors,
    isValid: Object.keys(errors).length === 0,
    log,
    projectionQuery,
    projection: projectionQuery.data,
    change(changes: Partial<MatchState>) {
      setState((current) => normalise({ ...current, ...changes }));
      setLog([]);
    },
    addBall(ball: Ball) {
      const recentRuns = log.length ? log[log.length - 1].recentRuns : state.last_five;
      const next = applyBall(state, recentRuns, ball);
      setState(next.state);
      setLog([
        ...log,
        {
          ball,
          before: state,
          recentRuns: next.recentRuns,
          endsOver: ball !== "Wd" && next.state.balls_this_over === 0,
        },
      ]);
    },
    undo() {
      const last = log[log.length - 1];
      if (last) {
        setState(last.before);
        setLog(log.slice(0, -1));
      }
    },
  };
}
