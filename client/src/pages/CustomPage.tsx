import { CheckCircle2, FileUp, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { useAuth } from '../context/useAuth';
import { apiFetch } from '../lib/api';
import type { CustomRequestView } from '../types/shop';

const ALLOWED_EXTENSIONS = ['.stl', '.obj', '.3mf', '.zip'];
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} Б`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} КБ`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function CustomPage() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prefilledUserIdRef = useRef<number | null>(null);

  const [workType, setWorkType] = useState<'print' | 'model'>('print');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [externalLink, setExternalLink] = useState('');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdRequest, setCreatedRequest] = useState<CustomRequestView | null>(null);

  useEffect(() => {
    if (!user) {
      prefilledUserIdRef.current = null;
      return;
    }
    if (prefilledUserIdRef.current !== user.id) {
      prefilledUserIdRef.current = user.id;
      setContactEmail((prev) => (prev.trim() ? prev : user.email));
    }
  }, [user]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasAllowedExt) {
      setError('Допустимы только файлы форматов .stl, .obj, .3mf или .zip.');
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size === 0) {
      setError('Выбран пустой файл.');
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('Размер файла не должен превышать 20 МБ. Для крупных архивов укажите ссылку ниже.');
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  function clearFile() {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setCreatedRequest(null);

    const trimmedDesc = description.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedLink = externalLink.trim();

    if (!selectedFile && !trimmedLink) {
      setError('Прикрепите файл модели или укажите ссылку на файл.');
      return;
    }

    if (trimmedLink && !isSafeHttpUrl(trimmedLink)) {
      setError('Ссылка должна начинаться с http:// или https://.');
      return;
    }

    if (trimmedDesc.length < 5) {
      setError('Опишите задачу чуть подробнее (минимум 5 символов).');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Укажите корректную контактную почту.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('workType', workType);
      formData.append('description', trimmedDesc);
      formData.append('contactEmail', trimmedEmail);
      if (trimmedLink) {
        formData.append('externalLink', trimmedLink);
      }
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const data = await apiFetch<{ request: CustomRequestView }>('/api/custom-requests', {
        method: 'POST',
        body: formData,
      });

      setCreatedRequest(data.request);
      setDescription('');
      setExternalLink('');
      clearFile();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось отправить заявку');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FDE844]">
            Индивидуальное изготовление
          </p>
          <h1 className="font-display mt-2 text-2xl font-extrabold text-[#F5F4EA] sm:text-4xl">
            Печать на заказ
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#E1E0C3]">
            Пришлите готовую 3D-модель или задачу на моделирование с нуля. Менеджер оценит объём
            материала, масштаб, необходимость грунта Tamiya и выставит цену — статус и комментарий
            появятся в личном кабинете.
          </p>
        </div>

        <aside className="border border-[#8B8A74] bg-[#22241C] p-6 text-sm text-[#E1E0C3]">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#FDE844]">
            Требования к файлам
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed">
            <li>• Форматы: .stl, .obj, .3mf или архив .zip.</li>
            <li>• Максимальный размер файла при загрузке — 20 МБ.</li>
            <li>• Если архив тяжелее — оставьте ссылку на облачное хранилище.</li>
            <li>• Укажите желаемый масштаб (например, 32 мм или 75 мм) и нужен ли серый грунт.</li>
          </ul>
        </aside>
      </section>

      <div className="my-6">
        <FacetDivider topColor="#181913" bottomColor="#181913" accentColor="#FDE844" />
      </div>

      <div role="status" aria-live="polite">
        {createdRequest && (
          <section className="mb-8 border-2 border-[#FDE844] bg-[#22241C] p-6 text-[#F5F4EA]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#FDE844]" aria-hidden="true" />
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#FDE844]">
                  Заявка №{createdRequest.id} отправлена
                </h2>
                <p className="mt-2 text-sm text-[#E1E0C3]">
                  Мы получили данные для {createdRequest.contactEmail}. После расчёта стоимости
                  менеджер обновит статус и комментарий.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/account"
                    className="bg-[#FDE844] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A]"
                  >
                    {user ? 'Открыть личный кабинет' : 'Войти и отслеживать в кабинете'}
                  </Link>
                  <Link
                    to="/catalog"
                    className="border border-[#8B8A74] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
                  >
                    Перейти в каталог
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8"
      >
        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]">
            Тип услуги
          </legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={workType === 'print'}
              onClick={() => setWorkType('print')}
              className={`border p-4 text-left transition-colors ${
                workType === 'print'
                  ? 'border-[#FDE844] bg-[#181913] text-[#F5F4EA]'
                  : 'border-[#8B8A74] bg-transparent text-[#E1E0C3] hover:border-[#FDE844]'
              }`}
            >
              <span className="font-display block text-sm font-bold">Печать по своему файлу</span>
              <span className="mt-1 block text-xs opacity-80">
                У вас уже есть STL/OBJ/3MF — подготовим поддержки и напечатаем.
              </span>
            </button>
            <button
              type="button"
              aria-pressed={workType === 'model'}
              onClick={() => setWorkType('model')}
              className={`border p-4 text-left transition-colors ${
                workType === 'model'
                  ? 'border-[#FDE844] bg-[#181913] text-[#F5F4EA]'
                  : 'border-[#8B8A74] bg-transparent text-[#E1E0C3] hover:border-[#FDE844]'
              }`}
            >
              <span className="font-display block text-sm font-bold">3D-моделирование и печать</span>
              <span className="mt-1 block text-xs opacity-80">
                Создадим или доработаем модель по вашим референсам и напечатаем.
              </span>
            </button>
          </div>
        </fieldset>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="custom-file"
              className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
            >
              Файл модели (.stl, .obj, .3mf, .zip, до 20 МБ)
            </label>
            <div className="mt-2 border border-[#8B8A74] bg-[#181913] p-4">
              <input
                ref={fileInputRef}
                id="custom-file"
                type="file"
                accept=".stl,.obj,.3mf,.zip"
                onChange={handleFileChange}
                className="block w-full text-xs text-[#E1E0C3] file:mr-4 file:border-0 file:bg-[#FDE844] file:px-3.5 file:py-2 file:text-xs file:font-bold file:uppercase file:text-[#181913] hover:file:bg-[#C8B72A]"
              />
              {selectedFile && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#8B8A74]/40 pt-2.5 text-xs text-[#F5F4EA]">
                  <span className="inline-flex items-center gap-2 truncate">
                    <FileUp className="h-4 w-4 shrink-0 text-[#FDE844]" aria-hidden="true" />
                    <span className="truncate">{selectedFile.name}</span>
                    <span className="shrink-0 text-[#E1E0C3]">
                      ({formatFileSize(selectedFile.size)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={clearFile}
                    aria-label="Убрать выбранный файл"
                    className="p-1 text-[#E1E0C3] hover:text-[#FDE844]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-link"
              className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
            >
              Или ссылка на файл / референсы (http или https)
            </label>
            <input
              id="custom-link"
              type="url"
              value={externalLink}
              onChange={(event) => setExternalLink(event.target.value)}
              className="mt-2 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-3 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
            />
            <p className="mt-1.5 text-xs text-[#E1E0C3]/80">
              Обязательно заполните хотя бы одно из полей: прикрепите файл или укажите ссылку.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <label
            htmlFor="custom-description"
            className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
          >
            Описание задачи, масштаб, материал и пожелания по грунту
          </label>
          <textarea
            id="custom-description"
            rows={5}
            required
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-2 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-3 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
          />
        </div>

        <div className="mt-6 max-w-md">
          <label
            htmlFor="custom-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
          >
            Контактная электронная почта
          </label>
          <input
            id="custom-email"
            type="email"
            required
            autoComplete="email"
            value={contactEmail}
            onChange={(event) => setContactEmail(event.target.value)}
            className="mt-2 w-full border border-[#8B8A74] bg-[#181913] px-3.5 py-3 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
          />
        </div>

        {error && (
          <p role="alert" className="mt-6 border border-red-400 bg-red-950/40 p-3.5 text-sm text-red-200">
            {error}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="chamfer-corner bg-[#FDE844] px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A] disabled:opacity-50"
          >
            {submitting ? 'Отправляем заявку...' : 'Отправить на расчёт'}
          </button>
          <span className="text-xs text-[#E1E0C3]">
            Заявка привяжется к аккаунту, если вы вошли или войдёте позже с той же почтой.
          </span>
        </div>
      </form>
    </main>
  );
}
