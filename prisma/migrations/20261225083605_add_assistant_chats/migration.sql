-- CreateEnum
CREATE TYPE "AssistantMessageRole" AS ENUM ('system', 'user', 'assistant');

-- CreateTable
CREATE TABLE "assistant_chats" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(60),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "assistant_chats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assistant_messages" (
    "id" VARCHAR(64) NOT NULL,
    "chat_id" UUID NOT NULL,
    "role" "AssistantMessageRole" NOT NULL,
    "parts" JSON NOT NULL,
    "metadata" JSON,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "assistant_messages_pkey" PRIMARY KEY ("chat_id","id")
);

-- CreateIndex
CREATE INDEX "assistant_chats_user_id_created_at_idx" ON "assistant_chats"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "assistant_messages_chat_id_position_idx" ON "assistant_messages"("chat_id", "position");

-- AddForeignKey
ALTER TABLE "assistant_chats" ADD CONSTRAINT "assistant_chats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assistant_messages" ADD CONSTRAINT "assistant_messages_chat_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "assistant_chats"("id") ON DELETE CASCADE ON UPDATE CASCADE;
