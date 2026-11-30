import { useEffect } from "react";
import type { Lang } from "../i18n/utils";
import { useTranslations } from "../i18n/utils";
import OrganisationTypeFilter from "@/components/OrganisationTypeFilter.tsx";
import { useStore } from "@nanostores/react";
import {
  applyFiltersFromUrl,
  searchTerm,
  syncFiltersToUrl,
} from "@/stores/filters";

interface Props {
  lang: Lang;
  organisationUris: (string | undefined)[];
}

export default function SearchFiltersIsland({ lang, organisationUris }: Props) {
  const t = useTranslations(lang);
  const $searchTerm = useStore(searchTerm);

  useEffect(() => {
    applyFiltersFromUrl();
    syncFiltersToUrl();
  }, []);

  return (
    <>
      <OrganisationTypeFilter lang={lang} organisationUris={organisationUris} />
      <div className="search search--large search--page-result">
        <div className="search__group">
          <input
            id="search-input"
            type="search"
            aria-labelledby="search-button"
            placeholder={t("index.search")}
            autoComplete="off"
            value={$searchTerm}
            onChange={(e) => searchTerm.set(e.target.value)}
          />
          <button
            type="button"
            className="btn btn--bare btn--lg btn--icon-only"
            disabled
            aria-hidden="true"
            tabIndex={-1}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              enableBackground="new 0 0 24 24"
              className="icon icon--3xl icon--Search"
            >
              <path
                xmlns="http://www.w3.org/2000/svg"
                d="m13.3 12.8c1.9-2.2 1.7-5.6-.5-7.5s-5.6-1.7-7.5.5-1.7 5.6.5 7.5c2 1.7 4.9 1.7 6.9 0l6 6 .5-.5zm-4 1c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5 4.5 2 4.5 4.5-2 4.5-4.5 4.5z"
              />
            </svg>
            <span className="btn__text" id="search-button">
              {t("index.search")}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
