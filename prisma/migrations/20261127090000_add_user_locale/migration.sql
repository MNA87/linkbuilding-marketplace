-- Taal van het platform en de mails per gebruiker (nl/en).
ALTER TABLE "User" ADD COLUMN "locale" TEXT NOT NULL DEFAULT 'nl';
