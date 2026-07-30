import { AutomataTransition } from "../types/simulation";

export function inferObservedAcceptingStates(transitions: AutomataTransition[]): string[] {
  const lastTransition = transitions[transitions.length - 1];
  const accepted =
    transitions.length > 0 &&
    transitions.every((transition) => transition.status !== "error");

  return accepted && lastTransition ? [lastTransition.to] : [];
}
