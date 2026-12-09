from datetime import datetime
from bson import ObjectId

from app.database.mongodb import db
from app.utils.mongo_mapper import conversation_to_dict


class ConversationRepository:
    collection = db.conversations

    async def create(self, user_email: str, title: str = "New Conversation"):
        now = datetime.utcnow()
        document = {
            "user_email": user_email,
            "title": title,
            "created_at": now,
            "updated_at": now,
        }
        result = await self.collection.insert_one(document)
        saved_document = await self.collection.find_one({"_id": result.inserted_id})
        return conversation_to_dict(saved_document)

    async def find_by_id(self, conversation_id: str):
        if not ObjectId.is_valid(conversation_id):
            return None
        document = await self.collection.find_one({"_id": ObjectId(conversation_id)})
        return conversation_to_dict(document) if document else None

    async def find_by_user_email(self, user_email: str):
        cursor = self.collection.find({"user_email": user_email}).sort("updated_at", -1)
        conversations = []
        async for document in cursor:
            conversations.append(conversation_to_dict(document))
        return conversations

    async def delete(self, conversation_id: str):
        if not ObjectId.is_valid(conversation_id):
            return {"deleted": False}
        result = await self.collection.delete_one({"_id": ObjectId(conversation_id)})
        await db.messages.delete_many({"conversation_id": conversation_id})
        return {"deleted": result.deleted_count > 0}
