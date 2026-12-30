/** US format: (123) 456-7890. Apni purani Utils file ka logic alag ho to yahan paste kar dein. */
export function onlyPhone(value: unknown): string {
  const d = String(value ?? "").replace(/\D/g, "").slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
