-- CreateEnum
CREATE TYPE "CheckoutStatus" AS ENUM ('ABERTO', 'CONFIRMAR', 'PAGO');

-- CreateTable
CREATE TABLE "checkout" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "plan" "Plan" NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "status" "CheckoutStatus" NOT NULL DEFAULT 'ABERTO',
    "card" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "checkout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "checkout_companyId_createdAt_idx" ON "checkout"("companyId", "createdAt");

-- AddForeignKey
ALTER TABLE "checkout" ADD CONSTRAINT "checkout_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
