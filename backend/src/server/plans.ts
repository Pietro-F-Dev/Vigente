import "server-only";
import { DEMO_COMPANY_ID } from "../domain/demo";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
import { todayInSaoPaulo } from "../domain/dates";
import { fits, plans, type Plan, type Usage } from "../domain/plans";
import type { Prisma } from "../generated/prisma/client";
import { assertCan, assertNotDemo } from "./actor";
import { prisma } from "./db";

type Tx = Prisma.TransactionClient;

const CEILING = 5000;
/** Qualquer visitante cadastra na demonstração. */
const DEMO_CEILING = 100;

/** Pessoas contam com os convites abertos. Contratos já encerrados não contam. */
async function countUsage(tx: Tx, companyId: string, now: Date): Promise<Usage> {
  const today = new Date(`${todayInSaoPaulo(now)}T00:00:00Z`);
  const [members, invites, contracts] = await Promise.all([
    tx.membership.count({ where: { companyId } }),
    tx.invite.count({ where: { companyId, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } } }),
    tx.contract.count({ where: { companyId, NOT: { decision: "ENCERRAR", endsOn: { lt: today } } } }),
  ]);
  return { people: members + invites, contracts };
}

/** Segura as outras gravações que mudam o uso da mesma empresa até esta terminar. */
export const lockUsage = (tx: Tx, companyId: string) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(7312, hashtext(${companyId}))`;

/** Chame dentro da transação que cria os contratos ou o convite. */
export async function assertRoom(tx: Tx, companyId: string, kind: keyof Usage, adding = 1, now = new Date()): Promise<void> {
  await lockUsage(tx, companyId);
  const { plan } = await tx.company.findUniqueOrThrow({ where: { id: companyId }, select: { plan: true } });
  const { name, [kind]: limit } = plans[plan];
  if (kind === "contracts") {
    // Vale para todos os planos, contando também os encerrados: é proteção do banco, não do plano.
    const ceiling = companyId === DEMO_COMPANY_ID ? DEMO_CEILING : CEILING;
    if ((await tx.contract.count({ where: { companyId } })) + adding > ceiling)
      throw new AppError("INVALID", `O sistema guarda até ${ceiling} contratos por empresa.`);
  }
  if (limit === null) return;
  const used = (await countUsage(tx, companyId, now))[kind];
  if (used + adding <= limit) return;
  const what = kind === "people" ? "pessoas, contando os convites abertos" : "contratos ativos";
  throw new AppError("INVALID", `O plano ${name} vai até ${limit} ${what}. O administrador pode trocar de plano em Empresa.`);
}

export async function getPlanUsage(actor: Actor, now = new Date()): Promise<Usage & { plan: Plan }> {
  assertCan(actor, "company.manage");
  const [{ plan }, usage] = await Promise.all([
    prisma.company.findUniqueOrThrow({ where: { id: actor.companyId }, select: { plan: true } }),
    countUsage(prisma, actor.companyId, now),
  ]);
  return { plan, ...usage };
}

export async function assertFits(tx: Tx, companyId: string, plan: Plan, now: Date): Promise<void> {
  if (!fits(plan, await countUsage(tx, companyId, now)))
    throw new AppError("INVALID", `O uso de hoje não cabe no plano ${plans[plan].name}. Encerre contratos ou reduza a equipe antes.`);
}

/** Cancela a assinatura. Os planos pagos só entram pelo pagamento, em billing.ts. */
export async function returnToFree(actor: Actor, now = new Date()): Promise<void> {
  assertCan(actor, "company.manage");
  // Lá o uso é de todos: no Grátis, ninguém mais cadastraria.
  assertNotDemo(actor);
  await prisma.$transaction(async (tx) => {
    await lockUsage(tx, actor.companyId);
    await assertFits(tx, actor.companyId, "GRATIS", now);
    await tx.company.update({ where: { id: actor.companyId }, data: { plan: "GRATIS" } });
  });
}
