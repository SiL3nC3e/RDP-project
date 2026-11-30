export type Place = {
  id: string;
  name: string;
  tokens: number;
  x?: number;
  y?: number;
};

export type Transition = {
  id: string;
  name: string;
  x?: number;
  y?: number;
};

/** pre[t][p] = weight p -> t ; post[t][p] = weight t -> p */
export type Net = {
  places: Place[];
  transitions: Transition[];
  pre: Record<string, Record<string, number>>;
  post: Record<string, Record<string, number>>;
  /** optional arc bend: key `${fromId}->${toId}` → curve offset (0 = straight) */
  curves?: Record<string, number>;
};

export function emptyNet(): Net {
  return { places: [], transitions: [], pre: {}, post: {}, curves: {} };
}

export function arcKey(from: string, to: string): string {
  return `${from}->${to}`;
}

export function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}
