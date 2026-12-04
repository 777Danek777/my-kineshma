CREATE TABLE "AppearanceImage" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AppearanceImage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppearanceImage_filename_key" ON "AppearanceImage"("filename");
CREATE TABLE "SiteAppearance" (
  "id" TEXT NOT NULL DEFAULT 'main',
  "photos" JSONB,
  "sidebarPhotoId" TEXT NOT NULL DEFAULT 'gazebo',
  "interval" INTEGER NOT NULL DEFAULT 8,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SiteAppearance_pkey" PRIMARY KEY ("id")
);
INSERT INTO "SiteAppearance" ("id", "updatedAt") VALUES ('main', CURRENT_TIMESTAMP);
