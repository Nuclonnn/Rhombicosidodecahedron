import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/useAuth';

export function UnifiedAuthForm() {
  const { enter } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setError('Введите корректную электронную почту');
      return;
    }

    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов');
      return;
    }

    setSubmitting(true);
    try {
      await enter(normalizedEmail, password);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить вход');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-2.5 -bottom-2.5 top-3 left-3 hidden border border-[#8B8A74]/55 sm:block"
      />
      <section className="relative border border-[#8B8A74] bg-[#181913]">
        <div className="flex h-2 w-full" aria-hidden="true">
          <span className="h-full flex-1 bg-[#FDE844]" />
          <span className="h-full w-1/3 bg-[#C8B72A]" />
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#F5F4EA] sm:text-2xl">
            Вход и регистрация
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#E1E0C3]">
            Введите почту и пароль. Если этой почты ещё нет в базе, аккаунт создастся автоматически
            — избранное, прошлые заказы и заявки привяжутся к нему, а корзина сохранится в браузере.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-email" className="text-xs font-semibold text-[#F5F4EA]">
                Электронная почта
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-[46px] border border-[#8B8A74] bg-[#22241C] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="text-xs font-semibold text-[#F5F4EA]">
                Пароль (от 6 символов)
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-[46px] border border-[#8B8A74] bg-[#22241C] px-3.5 py-2.5 text-sm text-[#F5F4EA] focus:border-[#FDE844]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border-l-4 border-[#FF7A59] bg-[#311E19] px-3.5 py-2.5 text-xs text-[#F5F4EA]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="clip-chamfer-tr min-h-[48px] w-full bg-[#FDE844] px-6 py-3 text-sm font-bold text-[#181913] transition-colors hover:bg-[#C8B72A] disabled:opacity-50"
            >
              {submitting ? 'Проверяем...' : 'Продолжить'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
