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
    <section className="mx-auto max-w-lg border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
      <div className="h-1.5 w-14 bg-[#FDE844]" aria-hidden="true" />
      <h1 className="font-display mt-4 text-2xl font-extrabold text-[#F5F4EA]">
        Вход и регистрация
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[#E1E0C3]">
        Введите почту и пароль. Если этой почты ещё нет в базе, аккаунт создастся автоматически —
        избранное, прошлые заказы и заявки привяжутся к нему, а корзина сохранится в браузере.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="auth-email"
            className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
          >
            Электронная почта
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="border border-[#8B8A74] bg-[#181913] px-3.5 py-2.5 text-sm text-[#F5F4EA]"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="auth-password"
            className="text-xs font-semibold uppercase tracking-wider text-[#E1E0C3]"
          >
            Пароль (от 6 символов)
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="border border-[#8B8A74] bg-[#181913] px-3.5 py-2.5 text-sm text-[#F5F4EA]"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="border-l-4 border-red-400 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="chamfer-corner w-full bg-[#FDE844] px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-[#181913] hover:bg-[#C8B72A] disabled:opacity-50"
        >
          {submitting ? 'Проверяем...' : 'Продолжить'}
        </button>
      </form>
    </section>
  );
}
