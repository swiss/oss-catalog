import koeniz from "../images/Flagge-Koeniz.svg";

// Not in organisations.json: the weekly sync from the publiccode-editor overwrites that file.
/** Organisations shown with their own flag or logo instead of the Swiss or cantonal one, by URI. */
export const organisationLogos: Record<string, ImageMetadata> = {
  // Köniz: just an example, used for the seed data (seed/software/vereinsverzeichnis.yml).
  "https://ld.admin.ch/municipality/355": koeniz,
};
