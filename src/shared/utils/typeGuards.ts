export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNode(value: EventTarget | null): value is Node {
  return value !== null && typeof value === 'object' && 'nodeType' in value;
}

export function isHTMLElement(value: EventTarget | Element | Node | null): value is HTMLElement {
  return value !== null && typeof HTMLElement !== 'undefined' && value instanceof HTMLElement;
}

export function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

export function assertNever(value: never): never {
  throw new Error(`Unexpected exhaustive value: ${String(value)}`);
}
