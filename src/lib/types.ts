export type EffectV4VizEventDetail =
  | {
      type: "fiber:supervision-established";
      id: number;
      creatorId: number;
      timestamp: number;
    }
  | {
      type: "fiber:constructed";
      id: number;
      timestamp: number;
    }
  | {
      type: "fiber:created";
      id: number;
      creatorId: number;
      daemon: boolean;
      timestamp: number;
    };

export type EffectV4VizEvent = CustomEvent<EffectV4VizEventDetail>;

declare global {
  interface DocumentEventMap {
    effectV4Viz: EffectV4VizEvent;
  }
}
