import { useRef } from "react";
import { flushSync } from "react-dom";
import { getRelativeLocaleUrl } from "astro:i18n";
import type { CatalogSoftware } from "@/lib/software";
import { paginate } from "@/lib/pagination";
import { Pagination } from "./Pagination";
import { SoftwareCard } from "./SoftwareCard.tsx";
import { type Lang, useTranslations } from "@/i18n/utils";

type Props = {
  lang: Lang;
  softwares: CatalogSoftware[];
  requestedPage: number;
  onPageChange: (page: number) => void;
  t: ReturnType<typeof useTranslations>;
};

export function SoftwareList({
  lang,
  softwares,
  requestedPage,
  onPageChange,
  t,
}: Props) {
  const resultsRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { page, totalPages, items } = paginate(softwares, requestedPage);

  const changePage = (next: number) => {
    // Render first: a height change during the smooth scroll would shift its target.
    flushSync(() => onPageChange(next));
    headingRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView();
  };

  return (
    <div className="container gap--responsive">
      <div ref={resultsRef} className="search-results search-results--grid">
        <div className="search-results__header">
          {/* Only the count is live: a page change would read out every card. */}
          <div className="search-results__header__left" aria-live="polite">
            <strong>{softwares.length}</strong>
            {t("index.results")}
          </div>
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="sr-only">
          {t("index.resultList")}
        </h2>
        <ul className="search-results-list">
          {items.map((s) => {
            const detailUrl = `${getRelativeLocaleUrl(lang, "softwares")}${s.id}`;
            return (
              <li key={s.id}>
                <SoftwareCard
                  key={s.id}
                  software={s}
                  detailUrl={detailUrl}
                  lang={lang}
                />
              </li>
            );
          })}
        </ul>
        {totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={changePage}
            t={t}
          />
        )}
      </div>
    </div>
  );
}
