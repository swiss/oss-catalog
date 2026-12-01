import data from "../data/ossTools.json";
import type { LocalizedString } from "./organisations";

export type OssTool = {
  id: string;
  title: LocalizedString;
  bk?: LocalizedString;
  github?: LocalizedString;
};

export const ossTools = data as OssTool[];

/** Value for `lang`, else the German one; `lang` tells which was used. */
export function localize(
  value: LocalizedString | undefined,
  lang: string,
): { text: string; lang: string } | undefined {
  if (value?.[lang]) return { text: value[lang], lang };
  if (value?.de) return { text: value.de, lang: "de" };
  return undefined;
}
