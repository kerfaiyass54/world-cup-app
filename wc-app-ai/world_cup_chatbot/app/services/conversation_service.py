from app.repositories.conversation_repository import ConversationRepository


class ConversationService:
    def __init__(self):
        self.repository = ConversationRepository()

    async def get_conversations(self, user_email: str):
        return await self.repository.find_by_user_email(user_email)

    async def delete_conversation(self, conversation_id: str):
        return await self.repository.delete(conversation_id)

    async def create_conversation(self, user_email: str, title: str = "New Conversation"):
        return await self.repository.create(user_email, title)
