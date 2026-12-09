from pydantic import BaseModel, ConfigDict, Field, field_validator


class ConversationCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    user_email: str = Field(min_length=3, max_length=254)
    title: str = Field(default="New Conversation", min_length=1, max_length=100)

    @field_validator("user_email", "title")
    @classmethod
    def strip_values(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty.")
        return value
