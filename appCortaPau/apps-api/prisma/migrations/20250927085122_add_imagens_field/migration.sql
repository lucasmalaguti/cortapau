/*
  Warnings:

  - You are about to drop the column `imagens` on the `Solicitacao` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Solicitacao" DROP COLUMN "imagens";

-- CreateTable
CREATE TABLE "public"."Imagem" (
    "id" TEXT NOT NULL,
    "dataUrl" TEXT NOT NULL,
    "solicitacaoId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Imagem_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."Imagem" ADD CONSTRAINT "Imagem_solicitacaoId_fkey" FOREIGN KEY ("solicitacaoId") REFERENCES "public"."Solicitacao"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
