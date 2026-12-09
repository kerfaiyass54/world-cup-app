from datetime import datetime
from fastapi import HTTPException

from app.repositories.message_repository import MessageRepository
from app.repositories.conversation_repository import ConversationRepository
from app.services.conversation_memory import ConversationMemory
from app.services.orchestrator_instance import orchestrator
from app.services.moderation import validate_user_message


class ChatService:
    def __init__(self):
        self.message_repository = MessageRepository()
        self.conversation_repository = ConversationRepository()

    async def ask(self, conversation_id: str, message: str):
        return await self.send_message(conversation_id, message)

    async def send_message(self, conversation_id: str, user_message: str):
        cleaned_message = validate_user_message(user_message)

        conversation = await self.conversation_repository.find_by_id(conversation_id)
        if conversation is None:
            raise HTTPException(status_code=404, detail="Conversation not found.")

        previous_messages = await self.message_repository.find_by_conversation(conversation_id)
        memory = ConversationMemory.build_prompt(previous_messages, cleaned_message)

        # Persist the accepted user message before invoking the model so the
        # conversation remains auditable if the provider is temporarily down.
        await self.message_repository.create({
            "conversation_id": conversation_id,
            "role": "user",
            "content": cleaned_message,
            "created_at": datetime.utcnow(),
        })

        try:
            ai_response = await orchestrator.process(cleaned_message, memory)
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail="The AI service is temporarily unavailable. Please try again.",
            ) from exc

        await self.message_repository.create({
            "conversation_id": conversation_id,
            "role": "assistant",
            "content": ai_response,
            "created_at": datetime.utcnow(),
        })

        return {"response": ai_response}
