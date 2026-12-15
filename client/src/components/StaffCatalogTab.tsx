import { EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { StyledSelect, type SelectOption } from './StyledSelect';
import { ApiError, apiFetch } from '../lib/api';
import type { Product } from '../types/shop';
import { formatPriceRub } from '../utils/pricing';

interface StaffProduct extends Product {
  isActive: boolean;
}

interface RefCategory {
  slug: string;
  name: string;
}

interface RefMaterial {
  code: string;
  name: string;
}

interface VariantFormRow {
  clientKey: string;
  id?: number;
  label: string;
  scaleMm: string;
  isPrimed: boolean;
  priceRub: string;
  stock: string;
}

interface ProductFormState {
  slug: string;
  title: string;
  description: string;
  categorySlug: string;
  materialCode: string;
  imageUrl: string;
  isActive: boolean;
  variants: VariantFormRow[];
}

const DEFAULT_CATEGORIES: RefCategory[] = [
  { slug: 'tabletop', name: 'Настольные игры' },
  { slug: 'scifi', name: 'Видеоигры и sci-fi' },
  { slug: 'terrain', name: 'Террейн и диорамы' },
  { slug: 'cosplay', name: 'Аниме и косплей' },
  { slug: 'decor', name: 'Интерьерный декор' },
];

const DEFAULT_MATERIALS: RefMaterial[] = [
  { code: 'resin_16k', name: 'Фотополимер 16K' },
  { code: 'pla', name: 'Пластик PLA' },
];

const SLUG_PATTERN = /^[a-z0-9-]+$/;

let nextRowSeq = 1;
function makeClientKey(): string {
  nextRowSeq += 1;
  return `row-${nextRowSeq}`;
}

function createEmptyVariantRow(): VariantFormRow {
  return {
    clientKey: makeClientKey(),
    label: '32 мм · чистая',
    scaleMm: '32',
    isPrimed: false,
    priceRub: '950',
    stock: '3',
  };
}

function createInitialForm(): ProductFormState {
  return {
    slug: '',
    title: '',
    description: '',
    categorySlug: 'tabletop',
    materialCode: 'resin_16k',
    imageUrl: '',
    isActive: true,
    variants: [createEmptyVariantRow()],
  };
}

function pickNonCollidingVariant(existing: VariantFormRow[]): VariantFormRow {
  const used = new Set(existing.map((row) => `${row.scaleMm.trim()}:${row.isPrimed ? '1' : '0'}`));
  const candidates: Array<{ scaleMm: number; isPrimed: boolean }> = [
    { scaleMm: 32, isPrimed: true },
    { scaleMm: 50, isPrimed: false },
    { scaleMm: 50, isPrimed: true },
    { scaleMm: 75, isPrimed: false },
    { scaleMm: 75, isPrimed: true },
  ];

  for (const candidate of candidates) {
    const key = `${candidate.scaleMm}:${candidate.isPrimed ? '1' : '0'}`;
    if (!used.has(key)) {
      return {
        clientKey: makeClientKey(),
        label: `${candidate.scaleMm} мм · ${candidate.isPrimed ? 'грунт Tamiya' : 'чистая'}`,
        scaleMm: String(candidate.scaleMm),
        isPrimed: candidate.isPrimed,
        priceRub: candidate.isPrimed ? '1150' : '950',
        stock: '2',
      };
    }
  }

  const nextScale = 100 + existing.length * 10;
  return {
    clientKey: makeClientKey(),
    label: `${nextScale} мм · чистая`,
    scaleMm: String(nextScale),
    isPrimed: false,
    priceRub: '1500',
    stock: '1',
  };
}

export function StaffCatalogTab() {
  const formRef = useRef<HTMLFormElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<StaffProduct[]>([]);
  const [categories, setCategories] = useState<RefCategory[]>(DEFAULT_CATEGORIES);
  const [materials, setMaterials] = useState<RefMaterial[]>(DEFAULT_MATERIALS);
  const [loading, setLoading] = useState(true);
  const [apiPending, setApiPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(() => createInitialForm());
  const [submitting, setSubmitting] = useState(false);
  const [hidingId, setHidingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setApiPending(false);
    try {
      const data = await apiFetch<{
        products: StaffProduct[];
        categories?: RefCategory[];
        materials?: RefMaterial[];
      }>('/api/staff/products');
      setProducts(data.products);
      if (data.categories && data.categories.length > 0) {
        setCategories(data.categories);
      }
      if (data.materials && data.materials.length > 0) {
        setMaterials(data.materials);
      }
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 404) {
        setApiPending(true);
        setProducts([]);
        return;
      }
      setError(err instanceof Error ? err.message : 'Не удалось загрузить каталог');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const categoryOptions: SelectOption[] = categories.map((cat) => ({
    value: cat.slug,
    label: cat.name,
  }));

  const materialOptions: SelectOption[] = materials.map((mat) => ({
    value: mat.code,
    label: mat.name,
  }));

  function startCreate() {
    setEditingId(null);
    setForm(createInitialForm());
    setError(null);
    setNotice(null);
  }

  function startEdit(product: StaffProduct) {
    setEditingId(product.id);
    setError(null);
    setNotice(null);
    setForm({
      slug: product.slug,
      title: product.title,
      description: product.description,
      categorySlug: product.category.slug,
      materialCode: product.material.code,
      imageUrl: product.imageUrl ?? '',
      isActive: product.isActive,
      variants: product.variants.map((variant) => ({
        clientKey: `existing-${variant.id}`,
        id: variant.id,
        label: variant.label,
        scaleMm: String(variant.scaleMm),
        isPrimed: variant.isPrimed,
        priceRub: String(variant.priceRub),
        stock: String(variant.stock),
      })),
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => titleInputRef.current?.focus(), 0);
  }

  function updateVariantRow(clientKey: string, patch: Partial<VariantFormRow>) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((row) => (row.clientKey === clientKey ? { ...row, ...patch } : row)),
    }));
  }

  function addVariantRow() {
    setForm((prev) => ({
      ...prev,
      variants: [...prev.variants, pickNonCollidingVariant(prev.variants)],
    }));
  }

  function removeVariantRow(clientKey: string) {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((row) => row.clientKey !== clientKey),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedTitle = form.title.trim();
    const trimmedSlug = form.slug.trim();
    const trimmedDescription = form.description.trim();

    if (trimmedTitle.length < 2) {
      setError('Укажите название модели (минимум 2 символа).');
      return;
    }

    if (editingId === null && (trimmedSlug.length < 2 || !SLUG_PATTERN.test(trimmedSlug))) {
      setError('Slug должен содержать только строчную латиницу, цифры и дефис (от 2 символов).');
      return;
    }

    if (trimmedDescription.length < 5) {
      setError('Укажите описание модели (минимум 5 символов).');
      return;
    }

    if (form.variants.length === 0) {
      setError('Добавьте хотя бы одну комплектацию модели.');
      return;
    }

    const parsedVariants = form.variants.map((row) => ({
      ...(row.id !== undefined ? { id: row.id } : {}),
      label: row.label.trim(),
      scaleMm: Number(row.scaleMm),
      isPrimed: row.isPrimed,
      priceRub: Number(row.priceRub),
      stock: Number(row.stock),
    }));

    const seenKeys = new Set<string>();
    for (const variant of parsedVariants) {
      if (variant.label.length < 2) {
        setError('Укажите название для каждой комплектации.');
        return;
      }
      if (!Number.isInteger(variant.scaleMm) || variant.scaleMm < 5 || variant.scaleMm > 1000) {
        setError('Масштаб комплектации должен быть целым числом от 5 до 1000 мм.');
        return;
      }
      if (!Number.isInteger(variant.priceRub) || variant.priceRub <= 0) {
        setError('Цена комплектации должна быть целым числом больше нуля.');
        return;
      }
      if (!Number.isInteger(variant.stock) || variant.stock < 0) {
        setError('Остаток комплектации не может быть отрицательным.');
        return;
      }
      const pairKey = `${variant.scaleMm}:${variant.isPrimed ? '1' : '0'}`;
      if (seenKeys.has(pairKey)) {
        setError('Комплектации не должны дублировать масштаб и признак грунта.');
        return;
      }
      seenKeys.add(pairKey);
    }

    setSubmitting(true);
    try {
      if (editingId === null) {
        const res = await apiFetch<{ product: StaffProduct }>('/api/staff/products', {
          method: 'POST',
          body: JSON.stringify({
            slug: trimmedSlug,
            title: trimmedTitle,
            description: trimmedDescription,
            categorySlug: form.categorySlug,
            materialCode: form.materialCode,
            imageUrl: form.imageUrl.trim() || null,
            isActive: form.isActive,
            variants: parsedVariants,
          }),
        });
        setProducts((prev) => [...prev, res.product]);
        setNotice(`Модель «${res.product.title}» добавлена в каталог.`);
        setForm(createInitialForm());
      } else {
        const res = await apiFetch<{ product: StaffProduct }>(`/api/staff/products/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: trimmedTitle,
            description: trimmedDescription,
            categorySlug: form.categorySlug,
            materialCode: form.materialCode,
            imageUrl: form.imageUrl.trim() || null,
            isActive: form.isActive,
            variants: parsedVariants,
          }),
        });
        setProducts((prev) => prev.map((item) => (item.id === editingId ? res.product : item)));
        setNotice(`Изменения модели «${res.product.title}» сохранены.`);
        setEditingId(null);
        setForm(createInitialForm());
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить модель');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHideProduct(product: StaffProduct) {
    if (hidingId === product.id) return;
    setError(null);
    setNotice(null);
    setHidingId(product.id);
    try {
      await apiFetch(`/api/staff/products/${product.id}`, { method: 'DELETE' });
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, isActive: false } : item)),
      );
      if (editingId === product.id) {
        setForm((prev) => ({ ...prev, isActive: false }));
      }
      setNotice(`Модель «${product.title}» скрыта из каталога (история заказов сохранена).`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось скрыть модель');
    } finally {
      setHidingId(null);
    }
  }

  return (
    <section className="mt-6 space-y-6">
      {apiPending && (
        <p className="border-l-4 border-[#181913] bg-[#F5F4EA] p-4 text-sm text-[#22241C]">
          Серверный маршрут <code>/api/staff/products</code> ещё не подключён на бэкенде.
        </p>
      )}
      {error && (
        <p role="alert" className="border-l-4 border-red-700 bg-red-100 p-4 text-sm text-red-900">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="border-l-4 border-[#181913] bg-[#FDE844]/60 p-4 text-sm font-semibold text-[#181913]"
        >
          {notice}
        </p>
      )}

      {!apiPending && (
        <form
          ref={formRef}
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="border-2 border-[#181913] bg-[#F5F4EA] p-6 text-[#181913]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8B8A74] pb-3">
            <h2 className="font-display text-lg font-extrabold">
              {editingId === null ? 'Новая модель каталога' : `Редактирование модели #${editingId}`}
            </h2>
            {editingId !== null && (
              <button
                type="button"
                onClick={startCreate}
                className="border border-[#181913] px-3 py-1.5 text-xs font-bold uppercase hover:bg-[#E1E0C3]"
              >
                Отменить редактирование
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="cat-title"
                className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
              >
                Название модели
              </label>
              <input
                ref={titleInputRef}
                id="cat-title"
                type="text"
                required
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                className="mt-1.5 w-full border border-[#181913] bg-[#E1E0C3]/55 px-3 py-2.5 text-sm text-[#181913]"
              />
            </div>

            <div>
              <label
                htmlFor="cat-slug"
                className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
              >
                Slug (латиница, цифры, дефис)
              </label>
              <input
                id="cat-slug"
                type="text"
                required
                disabled={editingId !== null}
                value={form.slug}
                onChange={(event) => setForm((prev) => ({ ...prev, slug: event.target.value }))}
                className="mt-1.5 w-full border border-[#181913] bg-[#E1E0C3]/55 px-3 py-2.5 text-sm text-[#181913] disabled:bg-[#E1E0C3] disabled:opacity-75"
              />
            </div>

            <StyledSelect
              label="Направление каталога"
              value={form.categorySlug}
              options={categoryOptions}
              onChange={(value) => setForm((prev) => ({ ...prev, categorySlug: value }))}
              tone="light"
            />

            <StyledSelect
              label="Материал"
              value={form.materialCode}
              options={materialOptions}
              onChange={(value) => setForm((prev) => ({ ...prev, materialCode: value }))}
              tone="light"
            />

            <div className="md:col-span-2">
              <label
                htmlFor="cat-description"
                className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
              >
                Описание модели
              </label>
              <textarea
                id="cat-description"
                rows={3}
                required
                value={form.description}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, description: event.target.value }))
                }
                className="mt-1.5 w-full border border-[#181913] bg-[#E1E0C3]/55 px-3 py-2.5 text-sm text-[#181913]"
              />
            </div>

            <div>
              <label
                htmlFor="cat-image"
                className="block text-xs font-semibold uppercase tracking-wider text-[#22241C]"
              >
                URL изображения (необязательно)
              </label>
              <input
                id="cat-image"
                type="text"
                value={form.imageUrl}
                onChange={(event) => setForm((prev) => ({ ...prev, imageUrl: event.target.value }))}
                className="mt-1.5 w-full border border-[#181913] bg-[#E1E0C3]/55 px-3 py-2.5 text-sm text-[#181913]"
              />
            </div>

            <label className="flex items-center gap-2.5 self-end border border-[#8B8A74] bg-[#E1E0C3]/55 px-3.5 py-2.5 text-xs font-semibold text-[#181913]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, isActive: event.target.checked }))
                }
                className="h-4 w-4 accent-[#181913]"
              />
              Показывать модель на витрине
            </label>
          </div>

          <div className="mt-6 border-t border-[#8B8A74] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold uppercase">Комплектации</h3>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1.5 border border-[#181913] bg-[#E1E0C3] px-3 py-1.5 text-xs font-bold uppercase hover:bg-[#FDE844]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Добавить комплектацию
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {form.variants.map((row) => (
                <div
                  key={row.clientKey}
                  className="grid gap-3 border border-[#8B8A74] bg-[#E1E0C3]/55 p-3.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_90px_110px_90px_auto_auto]"
                >
                  <div>
                    <label
                      htmlFor={`var-label-${row.clientKey}`}
                      className="block text-xs font-semibold text-[#22241C]"
                    >
                      Название
                    </label>
                    <input
                      id={`var-label-${row.clientKey}`}
                      type="text"
                      value={row.label}
                      onChange={(event) =>
                        updateVariantRow(row.clientKey, { label: event.target.value })
                      }
                      className="mt-1 w-full border border-[#181913] bg-[#F5F4EA] px-2.5 py-1.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`var-scale-${row.clientKey}`}
                      className="block text-xs font-semibold text-[#22241C]"
                    >
                      Масштаб, мм
                    </label>
                    <input
                      id={`var-scale-${row.clientKey}`}
                      type="number"
                      min={5}
                      value={row.scaleMm}
                      onChange={(event) =>
                        updateVariantRow(row.clientKey, { scaleMm: event.target.value })
                      }
                      className="mt-1 w-full border border-[#181913] bg-[#F5F4EA] px-2.5 py-1.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`var-price-${row.clientKey}`}
                      className="block text-xs font-semibold text-[#22241C]"
                    >
                      Цена, ₽
                    </label>
                    <input
                      id={`var-price-${row.clientKey}`}
                      type="number"
                      min={1}
                      value={row.priceRub}
                      onChange={(event) =>
                        updateVariantRow(row.clientKey, { priceRub: event.target.value })
                      }
                      className="mt-1 w-full border border-[#181913] bg-[#F5F4EA] px-2.5 py-1.5 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`var-stock-${row.clientKey}`}
                      className="block text-xs font-semibold text-[#22241C]"
                    >
                      Остаток
                    </label>
                    <input
                      id={`var-stock-${row.clientKey}`}
                      type="number"
                      min={0}
                      value={row.stock}
                      onChange={(event) =>
                        updateVariantRow(row.clientKey, { stock: event.target.value })
                      }
                      className="mt-1 w-full border border-[#181913] bg-[#F5F4EA] px-2.5 py-1.5 text-sm"
                    />
                  </div>

                  <label className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-[#181913]">
                    <input
                      type="checkbox"
                      checked={row.isPrimed}
                      onChange={(event) =>
                        updateVariantRow(row.clientKey, { isPrimed: event.target.checked })
                      }
                      className="h-4 w-4 accent-[#181913]"
                    />
                    Грунт
                  </label>

                  <div className="self-end pb-1">
                    {form.variants.length > 1 && row.id === undefined && (
                      <button
                        type="button"
                        onClick={() => removeVariantRow(row.clientKey)}
                        aria-label="Убрать новую комплектацию"
                        className="border border-[#8B8A74] bg-[#F5F4EA] p-2 text-[#22241C] hover:border-red-700 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 border-l-4 border-red-700 bg-red-100 p-3 text-xs text-red-900">
              {error}
            </p>
          )}

          <div className="mt-6">
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#181913] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FDE844] hover:bg-[#22241C] disabled:opacity-50"
            >
              {submitting
                ? 'Сохраняем...'
                : editingId === null
                  ? 'Создать модель'
                  : 'Сохранить изменения'}
            </button>
          </div>
        </form>
      )}

      {loading && <p className="text-sm text-[#22241C]">Загружаем список моделей...</p>}

      {!loading && !apiPending && (
        <div className="space-y-3">
          {products.map((product) => (
            <article
              key={product.id}
              className="flex flex-wrap items-start justify-between gap-4 border border-[#181913] bg-[#F5F4EA] p-5 text-[#181913]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-extrabold">{product.title}</h3>
                  <span
                    className={`border border-[#181913] px-2 py-0.5 text-xs font-bold uppercase ${
                      product.isActive ? 'bg-[#FDE844]' : 'bg-[#E1E0C3]'
                    }`}
                  >
                    {product.isActive ? 'Активен' : 'Скрыт'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#22241C]">
                  <code>{product.slug}</code> · {product.category.name} · {product.material.name}
                </p>
                <p className="mt-2 text-xs text-[#22241C]">
                  Комплектации:{' '}
                  {product.variants
                    .map((v) => `${v.label} — ${formatPriceRub(v.priceRub)} (${v.stock} шт.)`)
                    .join(' / ')}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(product)}
                  aria-label={`Редактировать модель «${product.title}»`}
                  className="inline-flex items-center gap-1.5 border border-[#181913] bg-[#E1E0C3] px-3.5 py-2 text-xs font-bold uppercase hover:bg-[#FDE844]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Редактировать
                </button>
                {product.isActive && (
                  <button
                    type="button"
                    disabled={hidingId === product.id}
                    onClick={() => void handleHideProduct(product)}
                    aria-label={`Скрыть модель «${product.title}» из каталога`}
                    className="inline-flex items-center gap-1.5 border border-red-800 bg-[#F5F4EA] px-3.5 py-2 text-xs font-bold uppercase text-red-900 hover:bg-red-100 disabled:opacity-50"
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    {hidingId === product.id ? 'Скрываем...' : 'Скрыть'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
