from motor.motor_asyncio import AsyncIOMotorClient
from typing import List, Optional, Dict, Any
import os
from models import Candidate, Question, Answer, ChatMessage
from datetime import datetime


class DatabaseService:
    def __init__(self, client: AsyncIOMotorClient, db_name: str):
        self.client = client
        self.db = client[db_name]
        
        # Collections
        self.candidates = self.db.candidates
        self.questions = self.db.questions
        self.answers = self.db.answers
        self.chat_messages = self.db.chat_messages
    
    # Candidate operations
    async def create_candidate(self, candidate: Candidate) -> str:
        """Create a new candidate"""
        result = await self.candidates.insert_one(candidate.dict())
        return str(result.inserted_id)
    
    async def get_candidate(self, candidate_id: str) -> Optional[Candidate]:
        """Get candidate by ID"""
        candidate_data = await self.candidates.find_one({"id": candidate_id})
        if candidate_data:
            candidate_data.pop("_id", None)
            return Candidate(**candidate_data)
        return None
    
    async def update_candidate(self, candidate_id: str, updates: Dict[str, Any]) -> bool:
        """Update candidate information"""
        result = await self.candidates.update_one(
            {"id": candidate_id}, 
            {"$set": updates}
        )
        return result.modified_count > 0
    
    async def get_all_candidates(self, skip: int = 0, limit: int = 100) -> List[Candidate]:
        """Get all candidates with pagination"""
        cursor = self.candidates.find().skip(skip).limit(limit)
        candidates = []
        async for candidate_data in cursor:
            candidate_data.pop("_id", None)
            candidates.append(Candidate(**candidate_data))
        return candidates
    
    async def count_candidates(self) -> int:
        """Count total candidates"""
        return await self.candidates.count_documents({})
    
    # Question operations
    async def create_question(self, question: Question) -> str:
        """Create a new question"""
        result = await self.questions.insert_one(question.dict())
        return str(result.inserted_id)
    
    async def get_question(self, question_id: str) -> Optional[Question]:
        """Get question by ID"""
        question_data = await self.questions.find_one({"id": question_id})
        if question_data:
            question_data.pop("_id", None)
            return Question(**question_data)
        return None
    
    async def get_candidate_questions(self, candidate_id: str) -> List[Question]:
        """Get all questions for a candidate"""
        cursor = self.questions.find({"candidate_id": candidate_id}).sort("question_number", 1)
        questions = []
        async for question_data in cursor:
            question_data.pop("_id", None)
            questions.append(Question(**question_data))
        return questions
    
    # Answer operations
    async def create_answer(self, answer: Answer) -> str:
        """Create a new answer"""
        result = await self.answers.insert_one(answer.dict())
        return str(result.inserted_id)
    
    async def get_candidate_answers(self, candidate_id: str) -> List[Answer]:
        """Get all answers for a candidate"""
        cursor = self.answers.find({"candidate_id": candidate_id}).sort("answered_at", 1)
        answers = []
        async for answer_data in cursor:
            answer_data.pop("_id", None)
            answers.append(Answer(**answer_data))
        return answers
    
    # Chat message operations
    async def create_chat_message(self, message: ChatMessage) -> str:
        """Create a new chat message"""
        result = await self.chat_messages.insert_one(message.dict())
        return str(result.inserted_id)
    
    async def get_candidate_chat_history(self, candidate_id: str) -> List[ChatMessage]:
        """Get chat history for a candidate"""
        cursor = self.chat_messages.find({"candidate_id": candidate_id}).sort("timestamp", 1)
        messages = []
        async for message_data in cursor:
            message_data.pop("_id", None)
            messages.append(ChatMessage(**message_data))
        return messages
    
    async def clear_candidate_data(self, candidate_id: str) -> bool:
        """Clear all data for a candidate (for starting fresh)"""
        await self.questions.delete_many({"candidate_id": candidate_id})
        await self.answers.delete_many({"candidate_id": candidate_id})
        await self.chat_messages.delete_many({"candidate_id": candidate_id})
        
        # Reset candidate to initial state
        updates = {
            "interview_started": False,
            "interview_completed": False,
            "current_question_number": 0,
            "score": None,
            "summary": None,
            "started_at": None,
            "completed_at": None
        }
        return await self.update_candidate(candidate_id, updates)