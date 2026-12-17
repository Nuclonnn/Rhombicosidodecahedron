import { CheckCircle2, FileUp, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FacetDivider } from '../components/FacetDivider';
import { PageBanner } from '../components/PageBanner';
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
    <main className="overflow-x-clip bg-[#181913] text-[#E1E0C3]">
      <PageBanner
        angle="split"
        title="Печать на заказ"
        description="Пришлите готовую 3D-модель или задачу на моделирование с нуля. Менеджер оценит объём материала, масштаб, необходимость грунта Tamiya и выставит цену — статус и комментарий появятся в личном кабинете."
        aside={
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -bottom-2 top-2 left-2 hidden border border-[#8B8A74]/70 sm:block"
            />
            <aside className="surface-yellow relative bg-[#FDE844] text-[#181913]">
              <div className="p-5 sm:p-6">
                <h2 className="font-display text-sm font-bold text-[#181913]">
                  Требования к файлам
                </h2>
                <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#181913]">
                  <li>• Форматы: .stl, .obj, .3mf или архив .zip.</li>
                  <li>• Загрузка файла до 20 МБ (на сайте через прокси — до 4.5 МБ).</li>
                  <li>• Для крупных архивов оставьте ссылку на облачное хранилище.</li>
                  <li>• Укажите желаемый масштаб и нужен ли серый грунт Tamiya.</li>
                </ul>
              </div>
              <div className="h-2.5 w-full bg-[#C8B72A]" aria-hidden="true" />
            </aside>
          </div>
        }
      />

      <FacetDivider variant="dark-to-stone" />

      <section className="surface-light relative overflow-hidden bg-[#E1E0C3] py-12 text-[#181913] sm:py-16">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        >
          <polygon points="1310,0 1440,0 1440,600 1370,600" fill="#D5D4B3" />
          <line
            x1="1296"
            y1="0"
            x2="1356"
            y2="600"
            stroke="#8B8A74"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <polygon points="0,420 110,600 0,600" fill="#D5D4B3" />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-[1000px] px-4 sm:px-6">
          <div role="status" aria-live="polite">
            {createdRequest && (
              <section className="surface-dark mb-8 border-2 border-[#181913] bg-[#181913] text-[#F5F4EA]">
                <div className="flex h-2 w-full" aria-hidden="true">
                  <span className="h-full flex-1 bg-[#FDE844]" />
                  <span className="h-full w-1/3 bg-[#C8B72A]" />
                </div>
                <div className="flex items-start gap-3 p-6">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#FDE844]"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#FDE844]">
                      Заявка №{createdRequest.id} отправлена
                    </h2>
                    <p className="mt-2 text-sm text-[#E1E0C3]">
                      Мы получили данные для {createdRequest.contactEmail}. После расчёта стоимости
                      менеджер обновит статус и комментарий.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link
                        to="/account"
                        className="clip-chamfer-tr-sm bg-[#FDE844] px-4 py-2.5 text-xs font-bold text-[#181913] no-underline hover:bg-[#C8B72A]"
                      >
                        {user ? 'Открыть личный кабинет' : 'Войти и отслеживать в кабинете'}
                      </Link>
                      <Link
                        to="/catalog"
                        className="border border-[#8B8A74] px-4 py-2.5 text-xs font-bold text-[#F5F4EA] no-underline hover:border-[#FDE844] hover:text-[#FDE844]"
                      >
                        Перейти в каталог
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#181913]/55 sm:block"
            />
            <form
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
              className="surface-dark relative border-2 border-[#181913] bg-[#181913] text-[#E1E0C3]"
            >
              <div className="flex h-2 w-full" aria-hidden="true">
                <span className="h-full flex-1 bg-[#FDE844]" />
                <span className="h-full w-1/4 bg-[#C8B72A]" />
              </div>

              <div className="p-6 sm:p-8 lg:p-10">
                <fieldset>
                  <legend className="text-xs font-bold text-[#F5F4EA]">Тип услуги</legend>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={workType === 'print'}
                      onClick={() => setWorkType('print')}
                      className={`border p-4 text-left transition-colors ${
                        workType === 'print'
                          ? 'clip-chamfer-tr-sm border-[#FDE844] border-l-4 bg-[#22241C] text-[#F5F4EA]'
                          : 'border-[#8B8A74]/70 bg-transparent text-[#E1E0C3] hover:border-[#FDE844]'
                      }`}
                    >
                      <span className="font-display block text-sm font-bold">
                        Печать по своему файлу
                      </span>
                      <span className="mt-1.5 block text-xs leading-relaxed text-[#B7B69E]">
                        У вас уже есть STL/OBJ/3MF — подготовим поддержки и напечатаем.
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={workType === 'model'}
                      onClick={() => setWorkType('model')}
                      className={`border p-4 text-left transition-colors ${
                        workType === 'model'
                          ? 'clip-chamfer-tr-sm border-[#FDE844] border-l-4 bg-[#22241C] text-[#F5F4EA]'
                          : 'border-[#8B8A74]/70 bg-transparent text-[#E1E0C3] hover:border-[#FDE844]'
                      }`}
                    >
                      <span className="font-display block text-sm font-bold">
                        3D-моделирование и печать
                      </span>
                      <span className="mt-1.5 block text-xs leading-relaxed text-[#B7B69E]">
                        Создадим или доработаем модель по вашим референсам и напечатаем.
                      </span>
                    </button>
                  </div>
                </fieldset>

                <div className="mt-7 grid gap-6 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="custom-file"
                      className="block text-xs font-semibold text-[#F5F4EA]"
                    >
                      Файл модели (.stl, .obj, .3mf, .zip)
                    </label>
                    <div className="mt-2 border border-[#8B8A74] bg-[#22241C] p-4">
                      <input
                        ref={fileInputRef}
                        id="custom-file"
                        type="file"
                        accept=".stl,.obj,.3mf,.zip"
                        onChange={handleFileChange}
                        className="block w-full text-xs text-[#E1E0C3] file:mr-4 file:cursor-pointer file:border-0 file:bg-[#FDE844] file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-[#181913] hover:file:bg-[#C8B72A]"
                      />
                      {selectedFile && (
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#8B8A74]/40 pt-2.5 text-xs text-[#F5F4EA]">
                          <span className="inline-flex items-center gap-2 truncate">
                            <FileUp
                              className="h-4 w-4 shrink-0 text-[#FDE844]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{selectedFile.name}</span>
                            <span className="shrink-0 text-[#B7B69E] tabular-nums">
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
                      className="block text-xs font-semibold text-[#F5F4EA]"
                    >
                      Или ссылка на файл / референсы (http или https)
                    </label>
                    <input
                      id="custom-link"
                      type="url"
                      value={externalLink}
                      onChange={(event) => setExternalLink(event.target.value)}
                      className="mt-2 min-h-[46px] w-full border border-[#8B8A74] bg-[#22241C] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                    />
                    <p className="mt-1.5 text-xs text-[#B7B69E]">
                      Заполните хотя бы одно из полей: прикрепите файл или укажите ссылку.
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <label
                    htmlFor="custom-description"
                    className="block text-xs font-semibold text-[#F5F4EA]"
                  >
                    Описание задачи, масштаб, материал и пожелания по грунту
                  </label>
                  <textarea
                    id="custom-description"
                    rows={5}
                    required
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    className="mt-2 w-full border border-[#8B8A74] bg-[#22241C] px-3.5 py-3 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                  />
                </div>

                <div className="mt-6 max-w-md">
                  <label
                    htmlFor="custom-email"
                    className="block text-xs font-semibold text-[#F5F4EA]"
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
                    className="mt-2 min-h-[46px] w-full border border-[#8B8A74] bg-[#22241C] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-6 border border-[#FF7A59] bg-[#311E19] p-3.5 text-sm text-[#F5F4EA]"
                  >
                    {error}
                  </p>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#8B8A74]/40 pt-6">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="clip-chamfer-tr min-h-[48px] bg-[#FDE844] px-7 py-3 text-sm font-bold text-[#181913] transition-colors hover:bg-[#C8B72A] disabled:opacity-50"
                  >
                    {submitting ? 'Отправляем заявку...' : 'Отправить на расчёт'}
                  </button>
                  <span className="text-xs text-[#B7B69E]">
                    Заявка привяжется к аккаунту, если вы вошли или войдёте позже с той же почтой.
                  </span>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

      <FacetDivider variant="stone-to-dark" />
    </main>
  );
}
