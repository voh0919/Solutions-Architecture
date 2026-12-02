-- CreateTable
CREATE TABLE "PreRefRow" (
    "id" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "reportTag" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "include" TEXT NOT NULL,
    "qty" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "cost" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PreRefRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostRefRow" (
    "id" TEXT NOT NULL,
    "districtId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "projectNo" TEXT NOT NULL,
    "school" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "qty" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "cost" TEXT NOT NULL,
    "estFE" TEXT NOT NULL,
    "actualFE" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PostRefRow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PreRefRow_districtId_idx" ON "PreRefRow"("districtId");

-- CreateIndex
CREATE INDEX "PostRefRow_districtId_idx" ON "PostRefRow"("districtId");

-- CreateIndex
CREATE INDEX "PostRefRow_category_idx" ON "PostRefRow"("category");

-- AddForeignKey
ALTER TABLE "PreRefRow" ADD CONSTRAINT "PreRefRow_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostRefRow" ADD CONSTRAINT "PostRefRow_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE CASCADE ON UPDATE CASCADE;
