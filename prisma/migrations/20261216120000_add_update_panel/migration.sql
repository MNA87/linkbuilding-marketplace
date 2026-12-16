-- CreateTable
CREATE TABLE "PanelTraffic" (
    "domain" TEXT NOT NULL,
    "week" TIMESTAMP(3) NOT NULL,
    "traffic" INTEGER NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PanelTraffic_pkey" PRIMARY KEY ("domain","week")
);

-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN "updateEffectPublic" BOOLEAN NOT NULL DEFAULT false;
