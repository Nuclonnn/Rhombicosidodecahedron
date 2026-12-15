import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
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
    <section aria-labelledby="reviews-heading" className="mt-14 border-t border-[#8B8A74]/50 pt-10">
      <h2 id="reviews-heading" className="font-display text-xl font-extrabold text-[#F5F4EA] sm:text-2xl">
        Отзывы покупателей ({reviews.length})
      </h2>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          {loading && <p className="text-sm text-[#E1E0C3]">Загружаем отзывы...</p>}
          {loadError && (
            <p role="alert" className="border border-red-400 bg-red-950/40 p-4 text-xs text-red-200">
              {loadError}
            </p>
          )}
          {!loading && !loadError && reviews.length === 0 && (
            <p className="border border-[#8B8A74]/50 bg-[#22241C] p-5 text-sm text-[#E1E0C3]">
              Отзывов на эту модель пока нет.
            </p>
          )}

          {reviews.map((review) => (
            <article key={review.id} className="border border-[#8B8A74]/60 bg-[#22241C] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-[#F5F4EA]">{review.authorName}</span>
                  {review.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 border border-[#FDE844] bg-[#FDE844] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#181913]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Покупка подтверждена
                    </span>
                  )}
                </div>
                <span className="font-display text-sm font-bold text-[#FDE844]">
                  {review.rating} / 5
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#E1E0C3]">{review.comment}</p>
            </article>
          ))}
        </div>

        <div className="h-fit border border-[#8B8A74] bg-[#22241C] p-6">
          <h3 className="font-display text-base font-bold text-[#F5F4EA]">Оставить отзыв</h3>
          {!user ? (
            <p className="mt-4 text-sm leading-relaxed text-[#E1E0C3]">
              Отзывы могут оставлять вошедшие покупатели. Перейдите в{' '}
              <Link to="/account" className="font-bold text-[#FDE844] underline">
                личный кабинет
              </Link>
              , чтобы войти или зарегистрироваться.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <StyledSelect
                label="Оценка"
                value={rating}
                options={RATING_OPTIONS}
                onChange={setRating}
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="review-comment"
                  className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
                >
                  Комментарий о качестве печати и подготовке
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  maxLength={1500}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  className="border border-[#8B8A74] bg-[#181913] p-3 text-sm text-[#F5F4EA]"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-semibold text-red-300">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="chamfer-corner bg-[#FDE844] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A] disabled:opacity-50"
              >
                {submitting ? 'Отправляем...' : 'Опубликовать отзыв'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
