-- AlterTable
ALTER TABLE "site_settings" ALTER COLUMN "theme" SET DEFAULT 'ember';

-- Switch existing default site row from previous default ('midnight') to 'ember'
UPDATE "site_settings" SET "theme" = 'ember' WHERE "id" = 'default' AND "theme" = 'midnight';
