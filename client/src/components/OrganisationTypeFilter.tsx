import { useMemo, useState } from "react";
import { useStore } from "@nanostores/react";
import type { WritableAtom } from "nanostores";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  type OrganisationType,
  clearSelectionsForType,
  organisationType,
  selectedCantons,
  selectedMunicipalities,
  selectedOrganisations,
} from "@/stores/filters";
import {
  findOrganisation,
  getCantonOfMunicipality,
  getOrganisationKind,
  isCantonGroup,
  isMunicipalityGroup,
  localizedName,
  organisationLabel,
  organisations,
} from "@/lib/organisations";
import { type Lang, useTranslations } from "@/i18n/utils";

type Props = {
  lang: Lang;
  organisationUris: (string | undefined)[];
};

type Option = { id: string; label: string; count?: number };
// Inactive buttons get a transparent border so switching type doesn't change their size.
const variant = (active: boolean) =>
  active ? "btn--outline" : "border border-transparent";
type Section = { id: string; title?: string; options: Option[] };

export default function OrganisationTypeFilter({
  lang,
  organisationUris,
}: Props) {
  const t = useTranslations(lang);
  const $type = useStore(organisationType);

  const softwareCounts = useMemo(() => {
    return organisationUris.reduce((counts, uri) => {
      if (uri) {
        counts.set(uri, (counts.get(uri) ?? 0) + 1);
      }
      return counts;
    }, new Map<string, number>());
  }, [organisationUris]);

  const byLabel = (a: Option, b: Option) =>
    a.label.localeCompare(b.label, lang);

  const departmentSections = useMemo(
    (): Section[] =>
      organisations
        .filter((d) => !isCantonGroup(d) && !isMunicipalityGroup(d))
        .filter((d) => d.organisations.length > 0)
        .map((d) => ({
          id: d.id,
          title: organisationLabel(d, lang),
          options: d.organisations.map((o) => ({
            id: o.id,
            label: organisationLabel(o, lang),
            count: softwareCounts.get(o.id),
          })),
        })),
    [lang, softwareCounts],
  );

  const cantonSections = useMemo((): Section[] => {
    const group = organisations.find(isCantonGroup);
    if (!group) return [];
    const options = group.organisations
      .map((o) => ({
        id: o.id,
        label: localizedName(o.name, lang) ?? o.id,
        count: softwareCounts.get(o.id),
      }))
      .sort(byLabel);
    return [{ id: group.id, options }];
  }, [lang, softwareCounts]);

  // Only municipalities with software, grouped by canton: all 2110 would be unusable.
  const municipalitySections = useMemo((): Section[] => {
    const sections = new Map<string, Section>();
    for (const [uri, count] of softwareCounts) {
      const found = findOrganisation(uri);
      const cantonUri = getCantonOfMunicipality(uri);
      if (!found || !cantonUri) continue;
      const section = sections.get(cantonUri) ?? {
        id: cantonUri,
        title: localizedName(
          findOrganisation(cantonUri)?.organisation.name,
          lang,
        ),
        options: [],
      };
      section.options.push({
        id: uri,
        label: localizedName(found.organisation.name, lang) ?? uri,
        count,
      });
      sections.set(cantonUri, section);
    }
    return [...sections.values()]
      .map((s) => ({ ...s, options: s.options.sort(byLabel) }))
      .sort((a, b) => (a.title ?? "").localeCompare(b.title ?? "", lang));
  }, [softwareCounts, lang]);

  const setType = (selected: OrganisationType) => {
    if (selected === $type) return;
    organisationType.set(selected);
    clearSelectionsForType(selected);
  };

  return (
    <div
      className="flex flex-wrap items-stretch gap-2 mb-4"
      role="group"
      aria-label={t("index.filter.type")}
    >
      <button
        type="button"
        className={`btn btn--sm ${variant($type === "all")}`}
        aria-pressed={$type === "all"}
        onClick={() => setType("all")}
      >
        <span className="btn__text">{t("index.filter.option.all")}</span>
      </button>

      <SelectionButton
        type="bund"
        currentType={$type}
        setType={setType}
        store={selectedOrganisations}
        sections={departmentSections}
        label={t("index.filter.option.bund")}
        openLabel={t("index.filter.option.bund.open")}
        searchLabel={t("select.search")}
        noResultsLabel={t("select.noresults")}
        selectAllLabel={t("select.all")}
        clearLabel={t("select.clear")}
      />
      <SelectionButton
        type="cantons"
        currentType={$type}
        setType={setType}
        store={selectedCantons}
        sections={cantonSections}
        label={t("index.filter.option.cantons")}
        openLabel={t("index.filter.option.cantons.open")}
        selectAllLabel={t("select.all")}
        clearLabel={t("select.clear")}
      />
      <SelectionButton
        type="municipalities"
        currentType={$type}
        setType={setType}
        store={selectedMunicipalities}
        sections={municipalitySections}
        label={t("index.filter.option.municipalities")}
        openLabel={t("index.filter.option.municipalities.open")}
        emptyLabel={t("index.filter.option.municipalities.empty")}
        selectAllLabel={t("select.all")}
        clearLabel={t("select.clear")}
      />
    </div>
  );
}

function SelectionButton({
  type,
  currentType,
  setType,
  store,
  sections,
  label,
  openLabel,
  selectAllLabel,
  clearLabel,
  emptyLabel,
  searchLabel,
  noResultsLabel,
}: {
  type: OrganisationType;
  currentType: OrganisationType;
  setType: (type: OrganisationType) => void;
  store: WritableAtom<string[]>;
  sections: Section[];
  label: string;
  openLabel: string;
  selectAllLabel: string;
  clearLabel: string;
  emptyLabel?: string;
  /** Shows a search field, for lists too long to scan. */
  searchLabel?: string;
  noResultsLabel?: string;
}) {
  const selected = useStore(store);
  const [query, setQuery] = useState("");
  const active = currentType === type;
  const allIds = sections.flatMap((s) => s.options.map((o) => o.id));

  // A matching section title (e.g. a department) keeps all its options.
  const needle = query.trim().toLowerCase();
  const matches = (text?: string) => !!text?.toLowerCase().includes(needle);
  const visibleSections = needle
    ? sections
        .map((s) =>
          matches(s.title)
            ? s
            : { ...s, options: s.options.filter((o) => matches(o.label)) },
        )
        .filter((s) => s.options.length > 0)
    : sections;
  // "Select all" acts on what the search shows, keeping hidden selections.
  const visibleIds = visibleSections.flatMap((s) => s.options.map((o) => o.id));
  const allVisibleSelected = visibleIds.every((id) => selected.includes(id));

  const toggle = (id: string) =>
    store.set(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id],
    );
  const selectIds = (ids: string[]) =>
    store.set([...new Set([...selected, ...ids])]);
  const toggleSection = (ids: string[], allSelected: boolean) =>
    allSelected
      ? store.set(selected.filter((id) => !ids.includes(id)))
      : selectIds(ids);

  // Anchored to the whole group, not the chevron: the label width changes with the selection count.
  return (
    <Popover onOpenChange={(open) => !open && setQuery("")}>
      <PopoverAnchor asChild>
        <div className="flex items-stretch">
          <button
            type="button"
            className={`btn btn--sm ${variant(active)}`}
            aria-pressed={active}
            onClick={() => setType(type)}
            style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
          >
            {/* Invisible widest label reserves the width, so a count doesn't shift the buttons after it. */}
            <span className="btn__text grid text-center">
              <span
                className="col-start-1 row-start-1 invisible"
                aria-hidden="true"
              >
                {`${label} (${allIds.length})`}
              </span>
              <span className="col-start-1 row-start-1">
                {selected.length > 0 ? `${label} (${selected.length})` : label}
              </span>
            </span>
          </button>

          <PopoverTrigger asChild>
            <button
              type="button"
              className={`btn btn--sm btn--icon-only ${variant(active)}`}
              aria-label={openLabel}
              onClick={() => setType(type)}
              style={{
                borderTopLeftRadius: 0,
                borderBottomLeftRadius: 0,
                marginLeft: "-1px",
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                className="icon icon--base icon--ChevronDown btn__icon"
                aria-hidden="true"
              >
                <path d="m5.706 10.015 6.669 3.85 6.669-3.85.375.649-7.044 4.067-7.044-4.067z" />
              </svg>
            </button>
          </PopoverTrigger>
        </div>
      </PopoverAnchor>
      <PopoverContent className="w-[min(40rem,90vw)] p-0 bg-white">
        {searchLabel && (
          <div className="px-3 pt-3">
            <input
              type="search"
              className="input--outline input--base w-full"
              placeholder={searchLabel}
              aria-label={searchLabel}
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b">
          <span className="text--sm font-bold">{openLabel}</span>
          {allIds.length > 0 && (
            <div className="flex items-center gap-1 whitespace-nowrap">
              <button
                type="button"
                className="btn btn--bare btn--sm"
                onClick={() => selectIds(visibleIds)}
                disabled={allVisibleSelected}
              >
                <span className="btn__text">{selectAllLabel}</span>
              </button>
              <button
                type="button"
                className="btn btn--bare btn--sm"
                onClick={() => store.set([])}
                disabled={selected.length === 0}
              >
                <span className="btn__text">{clearLabel}</span>
              </button>
            </div>
          )}
        </div>
        {allIds.length === 0 && emptyLabel && (
          <p className="px-3 py-3 text--sm">{emptyLabel}</p>
        )}
        {needle && visibleSections.length === 0 && noResultsLabel && (
          <p className="px-3 py-3 text--sm">{noResultsLabel}</p>
        )}
        <fieldset
          hidden={allIds.length === 0}
          className="max-h-80 overflow-y-auto py-2 border-0"
        >
          <legend className="sr-only">{openLabel}</legend>
          {visibleSections.map((section) => {
            // Acts on the visible units only, like "Select all".
            const ids = section.options.map((o) => o.id);
            const selectedCount = ids.filter((id) =>
              selected.includes(id),
            ).length;
            const allSelected = selectedCount === ids.length;
            return (
              <div
                key={section.id}
                role={section.title ? "group" : undefined}
                aria-label={section.title}
              >
                {section.title && (
                  <label className="flex items-center gap-2 px-3 py-2 bg-gray-100 border-y text--sm font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => {
                        if (el)
                          el.indeterminate = selectedCount > 0 && !allSelected;
                      }}
                      onChange={() => toggleSection(ids, allSelected)}
                    />
                    {section.title}
                  </label>
                )}
                {section.options.map((o) => (
                  <div
                    key={o.id}
                    className={`${section.title ? "pl-8" : "px-3"} pr-3 py-1 hover:bg-gray-50`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected.includes(o.id)}
                        onChange={() => toggle(o.id)}
                      />
                      <span className="pr-0.5 py-1">{o.label}</span>
                      {o.count && (
                        <span className="badge badge--sm badge--gray">
                          {o.count}
                        </span>
                      )}
                    </label>
                  </div>
                ))}
              </div>
            );
          })}
        </fieldset>
      </PopoverContent>
    </Popover>
  );
}
