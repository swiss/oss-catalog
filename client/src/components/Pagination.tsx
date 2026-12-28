import type { useTranslations } from "@/i18n/utils";
import { parsePage } from "@/lib/pagination";

type Props = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  t: ReturnType<typeof useTranslations>;
};

export function Pagination({ page, totalPages, onPageChange, t }: Props) {
  const commit = (input: HTMLInputElement) => {
    const next = Math.min(parsePage(input.value) ?? page, totalPages);
    input.value = String(next);
    if (next !== page) onPageChange(next);
  };

  return (
    <nav aria-label={t("pagination.label")}>
      <div className="pagination pagination--right">
        <input
          // Remounts with the new value when the page changes elsewhere.
          key={page}
          className="pagination__input input input--base input--outline"
          inputMode="numeric"
          autoComplete="off"
          aria-label={t("pagination.page")}
          defaultValue={page}
          onBlur={(e) => commit(e.currentTarget)}
          onKeyDown={(e) => e.key === "Enter" && commit(e.currentTarget)}
        />
        <div className="pagination__text">
          {t("pagination.total").replace("{total}", String(totalPages))}
        </div>
        <ul className="pagination_items">
          <li>
            <button
              type="button"
              className="btn btn--outline btn--icon-only"
              disabled={page === 1}
              onClick={() => onPageChange(page - 1)}
            >
              <svg
                viewBox="0 0 24 24"
                className="btn__icon icon icon--base icon--ChevronLeft"
                aria-hidden="true"
              >
                <path d="m14.733 5.704-3.85 6.669 3.85 6.669-.649.375-4.067-7.044 4.067-7.044z" />
              </svg>
              <span className="btn__text">{t("pagination.previous")}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              className="btn btn--outline btn--icon-only"
              disabled={page === totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <svg
                viewBox="0 0 24 24"
                className="btn__icon icon icon--base icon--ChevronRight"
                aria-hidden="true"
              >
                <path d="m10.017 19.042 3.85-6.669-3.85-6.669.649-.375 4.067 7.044-4.067 7.044z" />
              </svg>
              <span className="btn__text">{t("pagination.next")}</span>
            </button>
          </li>
        </ul>
      </div>
    </nav>
  );
}
