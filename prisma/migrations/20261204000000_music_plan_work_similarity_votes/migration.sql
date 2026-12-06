CREATE TABLE "music_plan_work_similarity_votes" (
    "planId" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "voterId" TEXT NOT NULL,
    "similar" BOOLEAN NOT NULL,
    CONSTRAINT "music_plan_work_similarity_votes_pkey" PRIMARY KEY ("planId", "contentId", "voterId"),
    CONSTRAINT "music_plan_work_similarity_votes_planId_contentId_fkey"
        FOREIGN KEY ("planId", "contentId") REFERENCES "music_plan_works"("planId", "contentId")
        ON DELETE CASCADE ON UPDATE CASCADE
);
