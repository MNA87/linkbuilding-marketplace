-- IndexNow: per URL een vingerafdruk van de pagina, zodat alleen nieuwe of
-- gewijzigde pagina's worden gemeld (src/lib/indexNow.ts).
ALTER TABLE "SiteSettings" ADD COLUMN "indexNowHashes" JSONB NOT NULL DEFAULT '{}';
