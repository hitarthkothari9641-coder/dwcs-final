-- Dynasty Wars Control System
-- PostgreSQL Production Migration
-- Run this once against your Neon / Supabase / Railway Postgres DB
-- OR use: npx prisma migrate deploy (with schema.postgres.prisma renamed to schema.prisma)

CREATE TYPE "Role"         AS ENUM ('ADMIN', 'JUDGE', 'DISPLAY');
CREATE TYPE "House"        AS ENUM ('A', 'B', 'C', 'D');
CREATE TYPE "TeamStatus"   AS ENUM ('ACTIVE', 'ELIMINATED', 'FINALIST');
CREATE TYPE "AgendaStatus" AS ENUM ('HIDDEN', 'PARTIAL', 'COMPLETE', 'FAILED');
CREATE TYPE "EventType"    AS ENUM ('RAVEN', 'CRISIS', 'POWER');
CREATE TYPE "DisplayMode"  AS ENUM ('LEADERBOARD', 'EVENT', 'HOUSE_VIEW', 'FINAL_ROUND', 'CRISIS');
CREATE TYPE "GamePhase"    AS ENUM ('SETUP', 'ROUND_1', 'ROUND_2', 'FINAL', 'ENDED');

CREATE TABLE "User" (
    "id"           TEXT        NOT NULL,
    "name"         TEXT        NOT NULL,
    "email"        TEXT        NOT NULL,
    "passwordHash" TEXT        NOT NULL,
    "role"         "Role"      NOT NULL DEFAULT 'JUDGE',
    "createdAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Team" (
    "id"            TEXT          NOT NULL,
    "name"          TEXT          NOT NULL,
    "house"         "House"       NOT NULL,
    "dynastySymbol" TEXT          NOT NULL DEFAULT 'account_balance',
    "influence"     INTEGER       NOT NULL DEFAULT 0,
    "status"        "TeamStatus"  NOT NULL DEFAULT 'ACTIVE',
    "hiddenAgenda"  TEXT,
    "agendaStatus"  "AgendaStatus" NOT NULL DEFAULT 'HIDDEN',
    "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ScoreEntry" (
    "id"           TEXT        NOT NULL,
    "teamId"       TEXT        NOT NULL,
    "judgeId"      TEXT        NOT NULL,
    "round"        INTEGER     NOT NULL,
    "strategy"     INTEGER     NOT NULL DEFAULT 0,
    "argument"     INTEGER     NOT NULL DEFAULT 0,
    "adaptability" INTEGER     NOT NULL DEFAULT 0,
    "presence"     INTEGER     NOT NULL DEFAULT 0,
    "agendaScore"  INTEGER     NOT NULL DEFAULT 0,
    "submitted"    BOOLEAN     NOT NULL DEFAULT FALSE,
    "createdAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt"    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "ScoreEntry_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ScoreEntry_teamId_fkey"  FOREIGN KEY ("teamId")  REFERENCES "Team"("id"),
    CONSTRAINT "ScoreEntry_judgeId_fkey" FOREIGN KEY ("judgeId") REFERENCES "User"("id")
);

CREATE TABLE "GameEvent" (
    "id"        TEXT        NOT NULL,
    "type"      "EventType" NOT NULL,
    "message"   TEXT        NOT NULL,
    "active"    BOOLEAN     NOT NULL DEFAULT TRUE,
    "round"     INTEGER     NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT "GameEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EventTarget" (
    "id"      TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "teamId"  TEXT NOT NULL,
    CONSTRAINT "EventTarget_pkey"    PRIMARY KEY ("id"),
    CONSTRAINT "EventTarget_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "GameEvent"("id"),
    CONSTRAINT "EventTarget_teamId_fkey"  FOREIGN KEY ("teamId")  REFERENCES "Team"("id")
);

CREATE TABLE "GameState" (
    "id"           TEXT          NOT NULL DEFAULT 'global',
    "currentRound" INTEGER       NOT NULL DEFAULT 1,
    "currentHouse" "House",
    "displayMode"  "DisplayMode" NOT NULL DEFAULT 'LEADERBOARD',
    "eventActive"  BOOLEAN       NOT NULL DEFAULT FALSE,
    "gamePhase"    "GamePhase"   NOT NULL DEFAULT 'SETUP',
    "updatedAt"    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT "GameState_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE UNIQUE INDEX "User_email_key"  ON "User"("email");
CREATE UNIQUE INDEX "Team_name_key"   ON "Team"("name");
CREATE UNIQUE INDEX "ScoreEntry_teamId_judgeId_round_key"
    ON "ScoreEntry"("teamId", "judgeId", "round");

-- Auto-update updatedAt trigger (PostgreSQL only)
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW."updatedAt" = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_user_updated      BEFORE UPDATE ON "User"       FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_team_updated      BEFORE UPDATE ON "Team"       FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_score_updated     BEFORE UPDATE ON "ScoreEntry" FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_gamestate_updated BEFORE UPDATE ON "GameState"  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
