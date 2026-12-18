// server/utils/dbSync.js
// Auto-sincronización de columnas y tablas críticas en PostgreSQL
const prisma = require('../lib/prisma');

let syncCompleted = false;
let modelMaterialSchemaSynced = false;

async function ensureModelMaterialSchema() {
  if (modelMaterialSchemaSynced) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "InstallationMaterial" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "code" TEXT,
        "category" TEXT NOT NULL DEFAULT 'General',
        "stock" INTEGER NOT NULL DEFAULT 0,
        "minStock" INTEGER NOT NULL DEFAULT 5,
        "unit" TEXT NOT NULL DEFAULT 'Pza',
        "cost" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "imageUrl" TEXT,
        "status" TEXT NOT NULL DEFAULT 'ACTIVE',
        "notes" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "InstallationMaterial_name_key" ON "InstallationMaterial"("name");

      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'ModelMaterial' AND column_name = 'materialId'
        ) THEN
          ALTER TABLE "ModelMaterial" ADD COLUMN "materialId" TEXT;
        END IF;

        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'ModelMaterial' AND column_name = 'productId' AND is_nullable = 'NO'
        ) THEN
          ALTER TABLE "ModelMaterial" ALTER COLUMN "productId" DROP NOT NULL;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'ModelMaterial_materialId_fkey'
        ) THEN
          ALTER TABLE "ModelMaterial"
            ADD CONSTRAINT "ModelMaterial_materialId_fkey"
            FOREIGN KEY ("materialId") REFERENCES "InstallationMaterial"("id")
            ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$;
    `);
    modelMaterialSchemaSynced = true;
  } catch (error) {
    console.warn("⚠️ [DB Sync] Aviso en ensureModelMaterialSchema:", error.message);
  }
}

async function syncDatabaseSchema() {
  if (syncCompleted) return;

  try {
    // 1. Asegurar columnas en User
    await prisma.$executeRawUnsafe(`
      DO $$ 
      BEGIN 
        -- backgroundPreference
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'User' AND column_name = 'backgroundPreference'
        ) THEN 
          ALTER TABLE "User" ADD COLUMN "backgroundPreference" TEXT DEFAULT 'solid-light-ice';
        END IF;

        -- sexo
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'User' AND column_name = 'sexo'
        ) THEN 
          ALTER TABLE "User" ADD COLUMN "sexo" TEXT;
        END IF;

        -- purchaseFrequencyDays
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'User' AND column_name = 'purchaseFrequencyDays'
        ) THEN 
          ALTER TABLE "User" ADD COLUMN "purchaseFrequencyDays" INTEGER;
        END IF;

        -- preferredJugs
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'User' AND column_name = 'preferredJugs'
        ) THEN 
          ALTER TABLE "User" ADD COLUMN "preferredJugs" TEXT;
        END IF;

        -- lastPurchaseDate
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'User' AND column_name = 'lastPurchaseDate'
        ) THEN 
          ALTER TABLE "User" ADD COLUMN "lastPurchaseDate" TIMESTAMP(3);
        END IF;
      END $$;
    `);

    // 2. Asegurar tabla InstallationMaterial y relación ModelMaterial.materialId
    await ensureModelMaterialSchema();

    syncCompleted = true;
    console.log("✅ [DB Sync] Esquema de Base de Datos verificado y sincronizado correctamente.");
  } catch (error) {
    console.warn("⚠️ [DB Sync] Aviso durante auto-sincronización:", error.message);
  }
}

module.exports = { syncDatabaseSchema, ensureModelMaterialSchema };
