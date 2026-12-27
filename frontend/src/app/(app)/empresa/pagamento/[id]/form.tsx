"use client";

import { testCards, type TestCard } from "@vigente/backend/domain/billing";
import { CreditCard, Landmark } from "lucide-react";
import Link from "next/link";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { confirmCheckoutAction, payCheckoutAction } from "../../actions";

const big = "h-11 px-5 text-base";

export function CardForm({ id, amount }: { id: string; amount: string }) {
  const { state, pending, disabled, formProps } = useServerForm(payCheckoutAction);
  return (
    <form {...formProps} className="grid grid-cols-1 gap-5">
      <input type="hidden" name="id" value={id} />
      <fieldset className="grid grid-cols-1 gap-3">
        <legend className="mb-3 text-lg font-semibold">Escolha um cartão de teste</legend>
        {(Object.keys(testCards) as TestCard[]).map((card, index) => (
          <label key={card} className="flex cursor-pointer items-center gap-4 rounded-lg border-2 border-input p-4 transition-colors has-checked:border-primary has-checked:bg-mint has-focus-visible:ring-3 has-focus-visible:ring-ring">
            <input type="radio" name="card" value={card} defaultChecked={index === 0} className="size-5 shrink-0 accent-primary outline-none" />
            <span className="grid min-w-0 flex-1">
              <span className="font-semibold tabular-nums">{testCards[card].number}</span>
              <span className="text-sm">{testCards[card].result}</span>
            </span>
            <CreditCard aria-hidden="true" className="size-6 shrink-0 text-primary max-sm:hidden" />
          </label>
        ))}
      </fieldset>
      <FormError message={state.error} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button type="submit" disabled={disabled} className={big}>{pending ? "Processando…" : `Pagar ${amount}`}</Button>
        <Link href="/empresa" className="rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">Desistir</Link>
      </div>
    </form>
  );
}

/** Faz o papel da tela que o banco abre para confirmar uma compra. */
export function BankForm({ id, amount }: { id: string; amount: string }) {
  const { state, disabled, formProps } = useServerForm(confirmCheckoutAction);
  const approve = useServerForm(confirmCheckoutAction);
  const busy = disabled || approve.disabled;
  return (
    <div role="status" className="grid grid-cols-1 gap-5">
      <h2 className="flex items-center gap-3 text-lg font-semibold">
        <Landmark aria-hidden="true" className="size-6 shrink-0 text-primary" />
        Banco de teste: confirme a compra
      </h2>
      <p>A Vigente quer cobrar {amount} por mês no cartão com final {testCards.confirmar.number.slice(-4)}. Foi você?</p>
      <FormError message={state.error ?? approve.state.error} />
      <div className="flex flex-wrap gap-3">
        <form {...approve.formProps}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="approve" value="1" />
          <Button type="submit" disabled={busy} className={big}>Autorizar</Button>
        </form>
        <form {...formProps}>
          <input type="hidden" name="id" value={id} />
          <Button type="submit" variant="outline" disabled={busy} className={big}>Não autorizar</Button>
        </form>
      </div>
    </div>
  );
}
