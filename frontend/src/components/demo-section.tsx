import { roleLabels } from "@vigente/backend/domain/labels";
import type { Role } from "@vigente/backend/domain/permissions";
import Link from "next/link";
import { cn } from "@/lib/utils";

const roles: Role[] = ["ADMIN", "GESTOR", "LEITOR"];

/** Fica em Minha conta, a única página de ajustes que os três papéis abrem. */
export function DemoSection({ role }: { role: Role }) {
  return (
    <section aria-label="Demonstração" className="grid grid-cols-1 gap-5 rounded-xl bg-card p-5 sm:p-6">
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">Demonstração</h2>
        <p className="max-w-[65ch]">
          Esta conta é a mesma para todos os visitantes. Eles veem o que for escrito aqui, e tudo é restaurado todo dia. Não use
          dados reais. Para trocar o nome e a senha,{" "}
          <Link href="/cadastrar" className="font-medium text-primary underline underline-offset-4">crie a sua conta</Link>.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <form action="/demonstracao/entrar" method="post" aria-label="Ver como" className="flex flex-wrap items-center gap-2">
          <span className="mr-1 max-sm:w-full">Ver como</span>
          {roles.map((option) => (
            <button
              key={option}
              type="submit"
              name="papel"
              value={option}
              aria-pressed={option === role}
              className={cn(
                "h-11 rounded-lg border-2 px-4 font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring max-sm:px-3",
                option === role ? "border-primary bg-mint" : "border-input hover:bg-mint",
              )}
            >
              {roleLabels[option]}
            </button>
          ))}
        </form>
        <Link href="/" className="rounded-sm py-2.5 font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
          Voltar ao início do site
        </Link>
      </div>
    </section>
  );
}
