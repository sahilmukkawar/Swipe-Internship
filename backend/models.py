from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from enum import Enum


class DifficultyLevel(str, Enum):
    EASY = "Easy"
    MEDIUM = "Medium" 
    HARD = "Hard"


class InterviewStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class Candidate(BaseModel):
    id: str = Field(default_factory=lambda: str(__import__('uuid').uuid4()))
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    resume_text: Optional[str] = None
    resume_filename: Optional[str] = None
    interview_started: bool = False
    interview_completed: bool = False
    current_question_number: int = 0
    score: Optional[int] = None
    summary: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    session_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Question(BaseModel):
    id: str = Field(default_factory=lambda: str(__import__('uuid').uuid4()))
    candidate_id: str
    question_number: int
    difficulty: DifficultyLevel
    question_text: str
    time_limit: int  # seconds
    asked_at: datetime = Field(default_factory=datetime.utcnow)


class Answer(BaseModel):
    id: str = Field(default_factory=lambda: str(__import__('uuid').uuid4()))
    candidate_id: str
    question_id: str
    answer_text: str
    time_used: int  # seconds
    score: Optional[int] = None  # 0-10
    ai_feedback: Optional[str] = None
    answered_at: datetime = Field(default_factory=datetime.utcnow)


class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(__import__('uuid').uuid4()))
    candidate_id: str
    type: str  # 'system' or 'user'
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    question_number: Optional[int] = None
    time_used: Optional[int] = None
    score: Optional[int] = None


# Request/Response models
class CandidateCreate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class CandidateUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None


class StartInterviewRequest(BaseModel):
    pass


class SubmitAnswerRequest(BaseModel):
    question_id: str
    answer_text: str
    time_used: int


class ResumeUploadResponse(BaseModel):
    candidate_id: str
    extracted_data: dict
    missing_fields: List[str]


class QuestionResponse(BaseModel):
    question: Question
    is_final_question: bool = False


class AnswerResponse(BaseModel):
    score: int
    feedback: str
    next_question: Optional[Question] = None
    interview_completed: bool = False
    final_score: Optional[int] = None
    summary: Optional[str] = None


class CandidateListResponse(BaseModel):
    candidates: List[Candidate]
    total: int


class CandidateDetailResponse(BaseModel):
    candidate: Candidate
    questions: List[Question]
    answers: List[Answer]
    chat_history: List[ChatMessage]