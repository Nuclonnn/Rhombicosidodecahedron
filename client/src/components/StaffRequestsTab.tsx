import { ExternalLink, FileDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StyledSelect, type SelectOption } from './StyledSelect';
import { ApiError, apiFetch } from '../lib/api';
import type { CustomRequestStatus, CustomRequestView } from '../types/shop';
import { REQUEST_STATUS_LABELS } from '../utils/orderStatuses';

type RequestFilter = 'all' | CustomRequestStatus;

const REQUEST_STATUS_SEQUENCE: CustomRequestStatus[] = ['new', 'quoted', 'in_progress', 'done'];

const FILTER_OPTIONS: SelectOption<RequestFilter>[] = [
  { value: 'all', label: 'Все статусы' },
  ...REQUEST_STATUS_SEQUENCE.map((status) => ({
    value: status,
    label: REQUEST_STATUS_LABELS[status],
  })),
];

const STATUS_OPTIONS: SelectOption<CustomRequestStatus>[] = REQUEST_STATUS_SEQUENCE.map(
  (status) => ({
    value: status,
    label: REQUEST_STATUS_LABELS[status],
  }),
);

interface RequestDraft {
  status: CustomRequestStatus;
  quotedPriceRub: string;
  staffNote: string;
}

export function StaffRequestsTab() {
  const [filter, setFilter] = useState<RequestFilter>('all');
  const [requests, setRequests] = useState<CustomRequestView[]>([]);
  const [drafts, setDrafts] = useState<Record<number, RequestDraft>>({});
  const [loading, setLoading] = useState(true);
  const [apiPending, setApiPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardError, setCardError] = useState<{ id: number; message: string } | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setCardError(null);
    setApiPending(false);

    const query = filter === 'all' ? '' : `?status=${filter}`;
    apiFetch<{ requests: CustomRequestView[] }>(`/api/staff/custom-requests${query}`)
      .then((data) => {
        if (cancelled) return;
        setRequests(data.requests);
        const nextDrafts: Record<number, RequestDraft> = {};
        for (const item of data.requests) {
          nextDrafts[item.id] = {
            status: item.status,
            quotedPriceRub: item.quotedPriceRub != null ? String(item.quotedPriceRub) : '',
            staffNote: item.staffNote ?? '',
          };
        }
        setDrafts(nextDrafts);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setApiPending(true);
          setRequests([]);
          return;
        }
        setError(err instanceof Error ? err.message : 'Не удалось загрузить заявки');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filter]);

  function updateDraft(id: number, patch: Partial<RequestDraft>) {
    setSavedNotice(null);
    setCardError((prev) => (prev?.id === id ? null : prev));
    setDrafts((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return {
        ...prev,
        [id]: { ...current, ...patch },
      };
    });
  }

  async function handleSave(requestId: number) {
    const draft = drafts[requestId];
    if (!draft) return;

    setCardError(null);
    setSavedNotice(null);
    const trimmedPrice = draft.quotedPriceRub.trim();
    const parsedPrice = trimmedPrice === '' ? null : Number(trimmedPrice);

    if (
      parsedPrice !== null &&
      (!Number.isInteger(parsedPrice) || parsedPrice <= 0 || parsedPrice > 10_000_000)
    ) {
      setCardError({ id: requestId, message: 'Цена оценки должна быть целым числом больше нуля.' });
      return;
    }

    if (draft.status !== 'new' && (parsedPrice === null || parsedPrice <= 0)) {
      setCardError({
        id: requestId,
        message: 'Для статусов «Оценена», «В работе» и «Готова» укажите цену больше нуля.',
      });
      return;
    }

    setSavingId(requestId);
    try {
      const data = await apiFetch<{ request: CustomRequestView }>(
        `/api/staff/custom-requests/${requestId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: draft.status,
            quotedPriceRub: parsedPrice,
            staffNote: draft.staffNote.trim() || null,
          }),
        },
      );

      setDrafts((prev) => ({
        ...prev,
        [requestId]: {
          status: data.request.status,
          quotedPriceRub:
            data.request.quotedPriceRub != null ? String(data.request.quotedPriceRub) : '',
          staffNote: data.request.staffNote ?? '',
        },
      }));
      setRequests((prev) =>
        prev
          .map((item) => (item.id === requestId ? data.request : item))
          .filter((item) => filter === 'all' || item.status === filter),
      );
      setSavedNotice(`Заявка №${requestId} обновлена (${REQUEST_STATUS_LABELS[data.request.status]}).`);
    } catch (err: unknown) {
      setCardError({
        id: requestId,
        message: err instanceof Error ? err.message : 'Не удалось сохранить оценку заявки',
      });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="mt-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border border-[#8B8A74] bg-[#F5F4EA] p-4">
        <StyledSelect
          label="Фильтр по статусу"
          value={filter}
          options={FILTER_OPTIONS}
          onChange={setFilter}
          tone="light"
        />
        <p className="text-xs font-semibold uppercase tracking-wider text-[#22241C]">
          Найдено заявок: {requests.length}
        </p>
      </div>

      {loading && <p className="text-sm text-[#22241C]">Загружаем кастомные заявки...</p>}
      {apiPending && (
        <p className="border-l-4 border-[#181913] bg-[#F5F4EA] p-4 text-sm text-[#22241C]">
          Серверный маршрут <code>/api/staff/custom-requests</code> ещё не подключён на бэкенде.
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-4 border-red-700 bg-red-100 p-4 text-sm text-red-900">
          {error}
        </p>
      )}
      {savedNotice && (
        <p
          role="status"
          className="border-l-4 border-[#181913] bg-[#FDE844]/60 p-4 text-sm font-semibold text-[#181913]"
        >
          {savedNotice}
        </p>
      )}

      {!loading && !error && !apiPending && requests.length === 0 && (
        <p className="border border-[#8B8A74] bg-[#F5F4EA] p-6 text-sm text-[#22241C]">
          Кастомных заявок с выбранным статусом нет.
        </p>
      )}

      <div className="space-y-4">
        {requests.map((item) => {
          const draft = drafts[item.id] ?? {
            status: item.status,
            quotedPriceRub: item.quotedPriceRub != null ? String(item.quotedPriceRub) : '',
            staffNote: item.staffNote ?? '',
          };
          const isSaving = savingId === item.id;

          return (
            <article
              key={item.id}
              className="border border-[#181913] bg-[#F5F4EA] p-5 text-[#181913]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#8B8A74] pb-4">
                <div>
                  <h2 className="font-display text-base font-extrabold">
                    Заявка №{item.id} ·{' '}
                    {item.workType === 'print' ? 'Печать по файлу' : 'Моделирование и печать'}
                  </h2>
                  <p className="mt-1 text-xs text-[#22241C]">Почта: {item.contactEmail}</p>
                </div>
                <span className="border border-[#181913] bg-[#E1E0C3] px-2.5 py-1 text-xs font-bold uppercase">
                  {REQUEST_STATUS_LABELS[item.status]}
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#22241C]">{item.description}</p>

              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                {item.fileUrl && (
                  <a
                    href={item.fileUrl}
                    download
                    className="inline-flex items-center gap-1.5 border border-[#181913] bg-[#E1E0C3] px-3 py-1.5 font-semibold text-[#181913] hover:bg-[#FDE844]"
                  >
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Скачать прикреплённый файл
                  </a>
                )}
                {item.externalLink && (
                  <a
                    href={item.externalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#181913] px-3 py-1.5 font-semibold text-[#181913] hover:bg-[#E1E0C3]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Открыть внешнюю ссылку
                  </a>
                )}
              </div>

              <div className="mt-5 grid gap-4 border-t border-[#8B8A74]/70 pt-4 md:grid-cols-[auto_180px_1fr]">
                <StyledSelect
                  label="Статус заявки"
                  value={draft.status}
                  options={STATUS_OPTIONS}
                  disabled={isSaving}
                  onChange={(nextStatus) => updateDraft(item.id, { status: nextStatus })}
                  tone="light"
                />

                <div>
                  <label
                    htmlFor={`req-price-${item.id}`}
                    className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
                  >
                    Оценка, ₽
                  </label>
                  <input
                    id={`req-price-${item.id}`}
                    type="number"
                    min={1}
                    step={1}
                    disabled={isSaving}
                    value={draft.quotedPriceRub}
                    onChange={(event) =>
                      updateDraft(item.id, { quotedPriceRub: event.target.value })
                    }
                    className="mt-1.5 w-full border border-[#181913] bg-[#E1E0C3]/60 px-3 py-2.5 text-sm text-[#181913] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`req-note-${item.id}`}
                    className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
                  >
                    Комментарий для клиента
                  </label>
                  <input
                    id={`req-note-${item.id}`}
                    type="text"
                    disabled={isSaving}
                    value={draft.staffNote}
                    onChange={(event) => updateDraft(item.id, { staffNote: event.target.value })}
                    className="mt-1.5 w-full border border-[#181913] bg-[#E1E0C3]/60 px-3 py-2.5 text-sm text-[#181913] disabled:opacity-60"
                  />
                </div>
              </div>

              {cardError?.id === item.id && (
                <p role="alert" className="mt-3 border-l-4 border-red-700 bg-red-100 p-3 text-xs text-red-900">
                  {cardError.message}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSave(item.id)}
                  aria-label={`Сохранить оценку по заявке №${item.id}`}
                  className="bg-[#181913] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FDE844] hover:bg-[#22241C] disabled:opacity-50"
                >
                  {isSaving ? 'Сохраняем...' : 'Сохранить оценку'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
