import { limitTexts, plans } from "@vigente/backend/domain/plans";
import { can } from "@vigente/backend/domain/permissions";
import { getCheckout } from "@vigente/backend/server/billing";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dates";
import { money } from "@/lib/format";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { BankForm, CardForm } from "./form";

export const metadata: Metadata = { title: "Pagamento" };

const back = cn(buttonVariants(), "h-11 w-fit px-5 text-base");

export default async function CheckoutPage({ params }: PageProps<"/empresa/pagamento/[id]">) {
  const actor = await requireActor();
  if (!can(actor.role, "company.manage")) return <NoAccess />;
  const checkout = await getCheckout(actor, (await params).id);
  if (!checkout) notFound();
  const { id, plan, status, card, paidAt, expired } = checkout;
  const amount = money(checkout.amountCents);
  const { name } = plans[plan];
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title={status === "PAGO" ? "Pagamento aprovado" : `Assinar o plano ${name}`} intro="Pagamento simulado: nada é cobrado, e nenhum cartão verdadeiro é aceito." />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="grid grid-cols-1 gap-5 rounded-xl bg-card p-5 sm:p-6">
          {status === "PAGO" ? (
            <>
              <h2 className="text-lg font-semibold">O plano {name} já está em uso</h2>
              <p>
                Cartão de teste com final {card}
                {paidAt && <>, em {formatDateTime(paidAt)}</>}.
              </p>
              <Link href="/empresa" className={back}>Voltar para Empresa</Link>
            </>
          ) : expired ? (
            <>
              <h2 className="text-lg font-semibold">Este pagamento expirou</h2>
              <p>Ele vale por 30 minutos. Seu plano não mudou.</p>
              <Link href="/empresa" className={back}>Escolher o plano de novo</Link>
            </>
          ) : status === "CONFIRMAR" ? (
            <BankForm id={id} amount={amount} />
          ) : (
            <CardForm id={id} amount={amount} />
          )}
        </section>
        <aside aria-label="Resumo" className="grid gap-4 rounded-xl bg-mint p-5 sm:p-6">
          <div>
            <p className="font-semibold">Vigente {name}</p>
            <ul className="text-sm">{limitTexts(plan).map((text) => <li key={text}>{text}</li>)}</ul>
          </div>
          <p className="flex items-baseline justify-between gap-4 border-t-2 border-input/60 pt-4">
            <span>Total por mês</span>
            <span className="text-2xl font-semibold tabular-nums">{amount}</span>
          </p>
        </aside>
      </div>
    </div>
  );
}
