import { beforeEach, expect, test } from "vitest";
import type { TestCard } from "../../src/domain/billing";
import { DEMO_COMPANY_ID } from "../../src/domain/demo";
import type { Plan } from "../../src/domain/plans";
import { confirmCheckout, getCheckout, listPayments, payCheckout, startCheckout } from "../../src/server/billing";
import { prisma } from "../../src/server/db";
import { returnToFree } from "../../src/server/plans";
import { createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);

async function free() {
  const created = await createCompanyWith("ADMIN");
  await prisma.company.update({ where: { id: created.company.id }, data: { plan: "GRATIS" } });
  return created.actor;
}
const planOf = async (companyId: string) => (await prisma.company.findUniqueOrThrow({ where: { id: companyId } })).plan;

test("o cartão aprovado muda o plano e entra no histórico", async () => {
  const actor = await free();
  const { id } = await startCheckout(actor, "PRO");
  expect(await planOf(actor.companyId)).toBe("GRATIS");
  await payCheckout(actor, id, "aprovado");
  expect(await planOf(actor.companyId)).toBe("PRO");
  expect(await listPayments(actor)).toMatchObject([{ plan: "PRO", amountCents: 4900, card: "4242" }]);
});

test("cliques repetidos cobram uma vez só", async () => {
  const actor = await free();
  const { id } = await startCheckout(actor, "PRO");
  await Promise.all(Array.from({ length: 4 }, () => payCheckout(actor, id, "aprovado")));
  expect(await listPayments(actor)).toHaveLength(1);
});

test("o cartão recusado não muda nada, e dá para tentar com outro", async () => {
  const actor = await free();
  const { id } = await startCheckout(actor, "EMPRESA");
  await expect(payCheckout(actor, id, "recusado")).rejects.toThrow("recusou");
  expect(await planOf(actor.companyId)).toBe("GRATIS");
  await payCheckout(actor, id, "aprovado");
  expect(await planOf(actor.companyId)).toBe("EMPRESA");
});

test("a confirmação do banco decide se o plano muda", async () => {
  const actor = await free();
  const { id } = await startCheckout(actor, "PRO");
  await expect(confirmCheckout(actor, id, true)).rejects.toMatchObject({ code: "INVALID" });
  await payCheckout(actor, id, "confirmar");
  expect(await planOf(actor.companyId)).toBe("GRATIS");
  await confirmCheckout(actor, id, false);
  expect(await getCheckout(actor, id)).toMatchObject({ status: "ABERTO" });
  await payCheckout(actor, id, "confirmar");
  await confirmCheckout(actor, id, true);
  expect(await planOf(actor.companyId)).toBe("PRO");
});

test("um pagamento parado por 30 minutos expira", async () => {
  const actor = await free();
  const { id } = await startCheckout(actor, "PRO", new Date(Date.now() - 31 * 60_000));
  expect(await getCheckout(actor, id)).toMatchObject({ expired: true });
  await expect(payCheckout(actor, id, "aprovado")).rejects.toThrow("expirou");
  expect(await planOf(actor.companyId)).toBe("GRATIS");
});

test("não aceita plano grátis, inventado ou em que o uso não cabe", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  for (const plan of ["GRATIS", "OURO", "toString", "EMPRESA"]) await expect(startCheckout(actor, plan as Plan)).rejects.toMatchObject({ code: "INVALID" });
  for (let i = 0; i < 10; i++) await joinCompany(actor, "LEITOR");
  await expect(startCheckout(actor, "PRO")).rejects.toThrow("não cabe");
});

test("outra empresa e outros papéis não pagam nem veem", async () => {
  const actor = await free();
  const { id } = await startCheckout(actor, "PRO");
  const { actor: thief } = await createCompanyWith("ADMIN");
  expect(await getCheckout(thief, id)).toBeNull();
  await expect(payCheckout(thief, id, "aprovado")).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(payCheckout(actor, id, "toString" as TestCard)).rejects.toMatchObject({ code: "INVALID" });
  await expect(payCheckout(actor, { not: "" } as unknown as string, "aprovado")).rejects.toMatchObject({ code: "NOT_FOUND" });
  for (const role of ["GESTOR", "LEITOR"] as const) {
    await expect(startCheckout({ ...actor, role }, "PRO")).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(() => listPayments({ ...actor, role })).toThrow("permissão");
  }
  expect(await planOf(actor.companyId)).toBe("GRATIS");
});

test("na demonstração dá para pagar, mas não voltar ao Grátis", async () => {
  const { user } = await createCompanyWith("ADMIN");
  await prisma.membership.deleteMany({ where: { userId: user.id } });
  await prisma.company.create({ data: { id: DEMO_COMPANY_ID, name: "Demonstração", plan: "EMPRESA", members: { create: { userId: user.id, role: "ADMIN" } } } });
  const actor = { userId: user.id, companyId: DEMO_COMPANY_ID, role: "ADMIN" as const };
  const { id } = await startCheckout(actor, "PRO");
  await payCheckout(actor, id, "aprovado");
  await expect(returnToFree(actor)).rejects.toThrow();
  expect(await planOf(DEMO_COMPANY_ID)).toBe("PRO");
});
