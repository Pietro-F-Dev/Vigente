"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireWriter } from "@/lib/writer";
import { deleteCompany } from "@vigente/backend/server/account";
import type { TestCard } from "@vigente/backend/domain/billing";
import { confirmCheckout, payCheckout, startCheckout } from "@vigente/backend/server/billing";
import { returnToFree } from "@vigente/backend/server/plans";
import type { Plan } from "@vigente/backend/domain/plans";
import { updateCompany } from "@vigente/backend/server/companies";

export async function updateCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await updateCompany(actor, {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
    });
    revalidatePath("/", "layout");
    return { success: "Dados salvos." };
  });
}

export async function deleteCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const withAccount = form.get("withAccount") === "1";
  const state = await toActionState(() =>
    deleteCompany(actor, {
      name: String(form.get("confirmName") ?? ""),
      password: String(form.get("companyPassword") ?? ""),
      withAccount,
    }),
  );
  if (state.error) return state;
  redirect(withAccount ? "/" : "/criar-empresa");
}

export async function startCheckoutAction(plan: Plan): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  let id = "";
  const state = await toActionState(async () => {
    ({ id } = await startCheckout(actor, plan));
  });
  if (state.error) return state;
  redirect(`/empresa/pagamento/${id}`);
}

export async function payCheckoutAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await payCheckout(actor, String(form.get("id")), String(form.get("card")) as TestCard);
    revalidatePath("/", "layout");
  });
}

export async function confirmCheckoutAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await confirmCheckout(actor, String(form.get("id")), form.get("approve") === "1");
    revalidatePath("/", "layout");
  });
}

export async function returnToFreeAction(): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await returnToFree(actor);
    revalidatePath("/empresa");
  });
}
