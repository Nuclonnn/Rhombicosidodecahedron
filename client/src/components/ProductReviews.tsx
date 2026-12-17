import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from './FacetDivider';
import { StyledSelect, type SelectOption } from './StyledSelect';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../lib/api';
import type { ProductReview } from '../types/shop';

const RATING_OPTIONS: SelectOption<'5' | '4' | '3' | '2' | '1'>[] = [
  { value: '5', label: '5 из 5 — отлично' },
  { value: '4', label: '4 из 5 — хорошо' },
  { value: '3', label: '3 из 5 — нормально' },
  { value: '2', label: '2 из 5 — есть замечания' },
  { value: '1', label: '1 из 5 — плохо' },
];

interface ProductReviewsProps {
  slug: string;
}

export function ProductReviews({ slug }: ProductReviewsProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rating, setRating] = useState<'5' | '4' | '3' | '2' | '1'>('5');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setFormError(null);
    setComment('');
    setRating('5');

    apiFetch<{ reviews: ProductReview[] }>(`/api/products/${slug}/reviews`)
      .then((data) => {
        if (!cancelled) setReviews(data.reviews);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Не удалось загрузить отзывы');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (comment.trim().length < 3) {
      setFormError('Напишите короткий отзыв (минимум 3 символа)');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{ review: ProductReview }>(`/api/products/${slug}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: Number(rating),
          comment: comment.trim(),
        }),
      });
      setReviews((prev) => [data.review, ...prev]);
      setComment('');
      setRating('5');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Не удалось отправить отзыв');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="reviews-heading" className="bg-[#22241C] py-14 sm:py-18">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2
            id="reviews-heading"
            className="font-display text-xl font-bold text-[#F5F4EA] sm:text-2xl"
          >
            Отзывы покупателей
          </h2>
          <span className="border border-[#8B8A74]/60 bg-[#181913] px-3 py-1 text-xs font-bold text-[#FDE844] tabular-nums">
            {reviews.length}
          </span>
        </div>

        <FacetDivider variant="dark-rule" className="mt-4 mb-8" />

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {loading && <p className="text-sm text-[#E1E0C3]">Загружаем отзывы...</p>}
            {loadError && (
              <p role="alert" className="border border-[#FF7A59] bg-[#311E19] p-4 text-sm text-[#F5F4EA]">
                {loadError}
              </p>
            )}
            {!loading && !loadError && reviews.length === 0 && (
              <p className="border border-[#8B8A74]/60 bg-[#181913] p-6 text-sm text-[#B7B69E]">
                Отзывов на эту модель пока нет.
              </p>
            )}

            {reviews.map((review) => (
              <article
                key={review.id}
                className={`border border-[#8B8A74]/60 bg-[#181913] p-5 sm:p-6 ${
                  review.verifiedPurchase ? 'border-l-4 border-l-[#FDE844]' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-[#F5F4EA]">{review.authorName}</span>
                    {review.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 bg-[#FDE844] px-2.5 py-0.5 text-xs font-bold text-[#181913]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Покупка подтверждена
                      </span>
                    )}
                  </div>
                  <span className="font-display text-sm font-bold text-[#FDE844] tabular-nums">
                    {review.rating} / 5
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#E1E0C3]">{review.comment}</p>
              </article>
            ))}
          </div>

          <div className="relative h-fit lg:sticky lg:top-24 lg:col-span-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -bottom-2 top-2 left-2 hidden border border-[#8B8A74]/50 sm:block"
            />
            <div className="relative border border-[#8B8A74] bg-[#181913]">
              <div className="flex h-1.5 w-full" aria-hidden="true">
                <span className="h-full flex-1 bg-[#FDE844]" />
                <span className="h-full w-1/3 bg-[#C8B72A]" />
              </div>
              <div className="p-6">
                <h3 className="font-display text-base font-bold text-[#F5F4EA]">Оставить отзыв</h3>
                {!user ? (
                  <p className="mt-4 text-sm leading-relaxed text-[#E1E0C3]">
                    Отзывы могут оставлять вошедшие покупатели. Перейдите в{' '}
                    <Link to="/account" className="font-semibold text-[#FDE844] underline">
                      личный кабинет
                    </Link>
                    , чтобы войти или зарегистрироваться.
                  </p>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <StyledSelect
                      label="Оценка"
                      value={rating}
                      options={RATING_OPTIONS}
                      onChange={setRating}
                    />

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="review-comment" className="text-xs font-semibold text-[#E1E0C3]">
                        Комментарий о качестве печати и подготовке
                      </label>
                      <textarea
                        id="review-comment"
                        rows={4}
                        maxLength={1500}
                        value={comment}
                        onChange={(event) => setComment(event.target.value)}
                        className="border border-[#8B8A74] bg-[#22241C] p-3 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                      />
                    </div>

                    {formError && (
                      <p role="alert" className="text-xs font-semibold text-[#FF7A59]">
                        {formError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="clip-chamfer-tr w-full bg-[#FDE844] px-5 py-3 text-sm font-bold text-[#181913] transition-colors hover:bg-[#C8B72A] disabled:opacity-50"
                    >
                      {submitting ? 'Отправляем...' : 'Опубликовать отзыв'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
