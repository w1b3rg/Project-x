import { sv } from "./sv";
// Keep serialized keys and enum values stable in the workbook. Translate only
// their presentation. Never look up free text, resource names or project names.
export type LanguagePack = typeof sv;
const active: LanguagePack = sv;
export const { ui, locale } = active;
export function term(key: string) {
  return Object.hasOwn(active.terms, key)
    ? active.terms[key as keyof LanguagePack["terms"]]
    : key;
}
