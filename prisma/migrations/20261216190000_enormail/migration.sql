-- Enormail-koppeling voor de Google-update-mail
ALTER TABLE "SiteSettings" ADD COLUMN "enormailListId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN "enormailListName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSettings" ADD COLUMN "enormailSyncedAt" TIMESTAMP(3);
ALTER TABLE "SiteSettings" ADD COLUMN "enormailError" TEXT NOT NULL DEFAULT '';
ALTER TABLE "UpdateSubscriber" ADD COLUMN "enormailAt" TIMESTAMP(3);
