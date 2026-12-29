-- AlterTable
ALTER TABLE "payment" ADD COLUMN "planId" TEXT NOT NULL DEFAULT 'starter';

-- CreateTable
CREATE TABLE "paymentLog" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT,
    "txRef" TEXT NOT NULL,
    "transactionId" TEXT,
    "event" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "amount" INTEGER,
    "currency" TEXT,
    "message" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paymentLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "paymentLog_txRef_idx" ON "paymentLog"("txRef");

-- CreateIndex
CREATE INDEX "paymentLog_paymentId_idx" ON "paymentLog"("paymentId");

-- AddForeignKey
ALTER TABLE "paymentLog" ADD CONSTRAINT "paymentLog_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
