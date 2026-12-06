/**
 * Fast, zero-allocation structural equality check for JSON-compatible values
 * (objects, arrays, primitives). Matches JSON.stringify semantics for plain
 * objects by treating omitted keys and keys with `undefined` values as equal,
 * while short-circuiting immediately on identical references or first mismatch
 * and remaining independent of object key insertion order.
 */
export function deepEqualJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;

  if (typeof a === 'number' && typeof b === 'number') {
    return Number.isNaN(a) && Number.isNaN(b);
  }

  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }

  const aIsArray = Array.isArray(a);
  const bIsArray = Array.isArray(b);
  if (aIsArray || bIsArray) {
    if (!aIsArray || !bIsArray) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqualJson(a[i], b[i])) return false;
    }
    return true;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;

  for (const key in objA) {
    if (!Object.prototype.hasOwnProperty.call(objA, key)) continue;
    const valA = objA[key];
    if (valA === undefined) continue;
    if (!Object.prototype.hasOwnProperty.call(objB, key)) return false;
    if (!deepEqualJson(valA, objB[key])) return false;
  }

  for (const key in objB) {
    if (!Object.prototype.hasOwnProperty.call(objB, key)) continue;
    const valB = objB[key];
    if (valB === undefined) continue;
    if (!Object.prototype.hasOwnProperty.call(objA, key) || objA[key] === undefined) {
      return false;
    }
  }

  return true;
}
