import "server-only";
import { lastDigits, testCards, type TestCard } from "../domain/billing";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
import { plans, type Plan } from "../domain/plans";
import type { Prisma } from "../generated/prisma/client";
import { assertCan } from "./actor";
import { prisma } from "./db";
import { assertFits, lockUsage } from "./plans";
import { requireId } from "./validation";

const VALID_FOR_MS = 30 * 60_000;
const HISTORY = 12;

const invalid = (message: string) => new AppError("INVALID", message);
const expired = (createdAt: Date, now: Date) => now.getTime() - createdAt.getTime() > VALID_FOR_MS;

/** O preço vem daqui, nunca do navegador, e fica gravado: mudar a tabela não muda uma compra aberta. */
export async function startCheckout(actor: Actor, plan: Plan, now = new Date()): Promise<{ id: string }> {
  assertCan(actor, "company.manage");
  if (!Object.hasOwn(plans, plan) || plans[plan].price === 0) throw invalid("Escolha um plano pago.");
  const { companyId } = actor;
  return prisma.$transaction(async (tx) => {
    await lockUsage(tx, companyId);
    const company = await tx.company.findUniqueOrThrow({ where: { id: companyId }, select: { plan: true } });
    if (company.plan === plan) throw invalid(`A empresa já está no plano ${plans[plan].name}.`);
    await assertFits(tx, companyId, plan, now);
    // Uma compra por vez: a que ficou pela metade não serve mais.
    await tx.checkout.deleteMany({ where: { companyId, status: { not: "PAGO" } } });
    return tx.checkout.create({
      data: { companyId, plan, amountCents: plans[plan].price * 100, createdAt: now },
      select: { id: true },
    });
  });
}

export async function getCheckout(actor: Actor, id: string, now = new Date()) {
  assertCan(actor, "company.manage");
  const checkout = await prisma.checkout.findFirst({
    where: { id: requireId(id), companyId: actor.companyId },
    select: { id: true, plan: true, amountCents: true, status: true, card: true, createdAt: true, paidAt: true },
  });
  return checkout && { ...checkout, expired: checkout.status !== "PAGO" && expired(checkout.createdAt, now) };
}

/** Trava a empresa e entrega a compra em aberto, ou null se ela já foi paga. */
async function openCheckout(tx: Prisma.TransactionClient, actor: Actor, id: string, now: Date) {
  await lockUsage(tx, actor.companyId);
  const checkout = await tx.checkout.findFirst({ where: { id: requireId(id), companyId: actor.companyId } });
  if (!checkout) throw new AppError("NOT_FOUND", "Este pagamento não existe mais. Escolha o plano de novo.");
  if (checkout.status === "PAGO") return null;
  if (expired(checkout.createdAt, now)) throw invalid("Este pagamento expirou. Escolha o plano de novo.");
  return checkout;
}

/** Marcar como pago e trocar o plano acontecem juntos, ou nenhum dos dois. */
async function settle(tx: Prisma.TransactionClient, actor: Actor, id: string, plan: Plan, card: TestCard, now: Date) {
  await assertFits(tx, actor.companyId, plan, now);
  await tx.checkout.update({ where: { id }, data: { status: "PAGO", card: lastDigits(card), paidAt: now } });
  await tx.company.update({ where: { id: actor.companyId }, data: { plan } });
}

/** Repetir o envio não cobra duas vezes: uma compra paga só responde que já foi. */
export async function payCheckout(actor: Actor, id: string, card: TestCard, now = new Date()): Promise<void> {
  assertCan(actor, "company.manage");
  if (!Object.hasOwn(testCards, card)) throw invalid("Escolha um dos cartões de teste.");
  await prisma.$transaction(async (tx) => {
    const checkout = await openCheckout(tx, actor, id, now);
    if (!checkout) return;
    if (card === "recusado") throw invalid("O banco recusou o cartão, e nada mudou no seu plano. Escolha outro cartão.");
    if (card === "confirmar") await tx.checkout.update({ where: { id: checkout.id }, data: { status: "CONFIRMAR" } });
    else await settle(tx, actor, checkout.id, checkout.plan, card, now);
  });
}

/** A resposta da pessoa na tela do banco. */
export async function confirmCheckout(actor: Actor, id: string, approve: boolean, now = new Date()): Promise<void> {
  assertCan(actor, "company.manage");
  await prisma.$transaction(async (tx) => {
    const checkout = await openCheckout(tx, actor, id, now);
    if (!checkout) return;
    if (checkout.status !== "CONFIRMAR") throw invalid("Este pagamento não espera confirmação.");
    if (approve === true) await settle(tx, actor, checkout.id, checkout.plan, "confirmar", now);
    else await tx.checkout.update({ where: { id: checkout.id }, data: { status: "ABERTO" } });
  });
}

export function listPayments(actor: Actor) {
  assertCan(actor, "company.manage");
  return prisma.checkout.findMany({
    where: { companyId: actor.companyId, status: "PAGO" },
    select: { id: true, plan: true, amountCents: true, card: true, paidAt: true },
    orderBy: { paidAt: "desc" },
    take: HISTORY,
  });
}
