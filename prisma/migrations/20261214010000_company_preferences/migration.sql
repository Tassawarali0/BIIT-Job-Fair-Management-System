-- AlterTable
ALTER TABLE "CompanyProfile" ADD COLUMN     "twoFactor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "notificationPrefs" JSONB;
