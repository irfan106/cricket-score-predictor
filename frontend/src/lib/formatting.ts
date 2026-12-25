export function formatOvers(oversCompleted: number, ballsThisOver: number) {
  return ballsThisOver === 0 ? String(oversCompleted) : `${oversCompleted}.${ballsThisOver}`;
}

export function formatTimestamp(value: string) {
  // The API stores UTC and sends it without an offset.
  const utc = /(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(utc));
}

export function formatCount(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function plural(count: number, one: string, many = `${one}s`) {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}
