-- AlterTable
ALTER TABLE "GoogleUpdate" ADD COLUMN "notifiedAt" TIMESTAMP(3);

-- Bestaande updates gelden als al gemeld: alleen nieuwe updates gaan per mail.
UPDATE "GoogleUpdate" SET "notifiedAt" = CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "UpdateSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'nl',
    "token" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "unsubscribedAt" TIMESTAMP(3),
    "confirmMailAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UpdateSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UpdateSubscriber_email_key" ON "UpdateSubscriber"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UpdateSubscriber_token_key" ON "UpdateSubscriber"("token");
