import { UnifiedAuthForm } from '../components/UnifiedAuthForm';
import { useAuth } from '../context/useAuth';

export function AccountPage() {
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-sm text-[#E1E0C3]">Проверяем сессию...</p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <UnifiedAuthForm />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-12">
      <section className="flex flex-wrap items-center justify-between gap-4 border border-[#8B8A74] bg-[#22241C] p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#F5F4EA]">{user.name}</h1>
          <p className="mt-1 text-sm text-[#E1E0C3]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="border border-[#8B8A74] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F5F4EA] hover:border-[#FDE844] hover:text-[#FDE844]"
        >
          Выйти
        </button>
      </section>
    </main>
  );
}
