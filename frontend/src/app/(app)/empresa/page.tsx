import type { Metadata } from "next";
import { DEMO_COMPANY_ID } from "@vigente/backend/domain/demo";
import { DemoSection } from "@/components/demo-section";
import { Fold } from "@/components/fold";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { can } from "@vigente/backend/domain/permissions";
import { requireActor } from "@/lib/session";
import { getCompany } from "@vigente/backend/server/companies";
import { plans } from "@vigente/backend/domain/plans";
import { listPayments } from "@vigente/backend/server/billing";
import { formatDateTime } from "@/lib/dates";
import { money } from "@/lib/format";
import { getPlanUsage } from "@vigente/backend/server/plans";
import { PlanSection } from "./plan";
import { CompanyForm, DeleteCompanyForm } from "./form";

export const metadata: Metadata = { title: "Empresa" };

export default async function CompanyPage() {
  const actor = await requireActor();
  if (!can(actor.role, "company.manage")) return <NoAccess />;
  const [company, { plan, ...usage }, payments] = await Promise.all([getCompany(actor), getPlanUsage(actor), listPayments(actor)]);
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Dados da empresa" intro="O nome aparece no topo de todas as telas da equipe." />
      {actor.companyId === DEMO_COMPANY_ID && <DemoSection role={actor.role} />}
      <CompanyForm name={company.name} phone={company.phone ?? ""} />
      <PlanSection plan={plan} usage={usage} locked={actor.companyId === DEMO_COMPANY_ID} />
      {payments.length > 0 && (
        <section className="grid grid-cols-1 gap-3">
          <h2 className="text-lg font-semibold">Pagamentos simulados</h2>
          <ul aria-label="Pagamentos" className="divide-y-2 divide-input/60 rounded-xl bg-card px-5 sm:px-6">
            {payments.map(({ id, plan, amountCents, card, paidAt }) => (
              <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                <span className="font-medium">Plano {plans[plan].name}</span>
                <span className="text-sm text-muted-foreground sm:mr-auto">{paidAt && formatDateTime(paidAt)}, cartão final {card}</span>
                <span className="font-semibold tabular-nums">{money(amountCents)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {actor.companyId !== DEMO_COMPANY_ID && (
        <Fold title="Excluir a empresa">
          <p className="max-w-[65ch]">
            Apaga os contratos, o histórico, os lembretes e o acesso de toda a equipe. Não dá para desfazer. Antes,{" "}
            <a href="/relatorios/exportar" className="font-medium text-primary underline underline-offset-4">baixe a planilha</a>{" "}
            com os seus contratos.
          </p>
          <DeleteCompanyForm name={company.name} />
        </Fold>
      )}
    </div>
  );
}
