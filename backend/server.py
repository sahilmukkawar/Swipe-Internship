from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from datetime import datetime
import uuid
from typing import List, Optional

# Import custom modules
from models import (
    Candidate, Question, Answer, ChatMessage,
    CandidateCreate, CandidateUpdate, StartInterviewRequest, 
    SubmitAnswerRequest, ResumeUploadResponse, QuestionResponse,
    AnswerResponse, CandidateListResponse, CandidateDetailResponse,
    DifficultyLevel
)
from database import DatabaseService
from services.gemini_service import GeminiService
from services.document_service import DocumentService

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db_service = DatabaseService(client, os.environ['DB_NAME'])

# Initialize services
gemini_service = GeminiService()
document_service = DocumentService()

# Create the main app
app = FastAPI(title="AI-Powered Interview Assistant API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@api_router.post("/candidates/upload-resume", response_model=ResumeUploadResponse)
async def upload_resume(file: UploadFile = File(...)):
    """Upload and process resume file"""
    try:
        # Validate file type
        if not file.filename.lower().endswith(('.pdf', '.docx')):
            raise HTTPException(
                status_code=400, 
                detail="Only PDF and DOCX files are supported"
            )
        
        # Read file content
        file_content = await file.read()
        
        # Extract text from file
        resume_text = document_service.extract_text_from_file(file.filename, file_content)
        if not resume_text:
            raise HTTPException(
                status_code=400, 
                detail="Could not extract text from file"
            )
        
        # Use Gemini to extract candidate information
        extracted_data = await gemini_service.extract_candidate_info(resume_text)
        
        # Create candidate
        candidate = Candidate(
            name=extracted_data.get("name"),
            email=extracted_data.get("email"), 
            phone=extracted_data.get("phone"),
            resume_text=resume_text,
            resume_filename=file.filename,
            session_id=str(uuid.uuid4())
        )
        
        await db_service.create_candidate(candidate)
        
        # Create initial chat message
        initial_message = ChatMessage(
            candidate_id=candidate.id,
            type="system",
            message="Resume uploaded and processed successfully! I've extracted your information."
        )
        await db_service.create_chat_message(initial_message)
        
        # Determine missing fields
        missing_fields = []
        if not extracted_data.get("name"):
            missing_fields.append("name")
        if not extracted_data.get("email"):
            missing_fields.append("email")
        if not extracted_data.get("phone"):
            missing_fields.append("phone")
        
        return ResumeUploadResponse(
            candidate_id=candidate.id,
            extracted_data=extracted_data,
            missing_fields=missing_fields
        )
        
    except Exception as e:
        logger.error(f"Error uploading resume: {e}")
        raise HTTPException(status_code=500, detail="Error processing resume")


@api_router.post("/candidates/{candidate_id}/update-info")
async def update_candidate_info(candidate_id: str, updates: CandidateUpdate):
    """Update candidate information (for missing fields)"""
    try:
        candidate = await db_service.get_candidate(candidate_id)
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        # Update candidate with new information
        update_dict = {k: v for k, v in updates.dict().items() if v is not None}
        await db_service.update_candidate(candidate_id, update_dict)
        
        return {"message": "Candidate information updated successfully"}
        
    except Exception as e:
        logger.error(f"Error updating candidate info: {e}")
        raise HTTPException(status_code=500, detail="Error updating candidate information")


@api_router.post("/candidates/{candidate_id}/start-interview", response_model=QuestionResponse)
async def start_interview(candidate_id: str, request: StartInterviewRequest):
    """Start the interview for a candidate"""
    try:
        candidate = await db_service.get_candidate(candidate_id)
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        if candidate.interview_started:
            raise HTTPException(status_code=400, detail="Interview already started")
        
        # Check if all required fields are present
        if not all([candidate.name, candidate.email, candidate.phone]):
            raise HTTPException(status_code=400, detail="Missing required candidate information")
        
        # Update candidate status
        await db_service.update_candidate(candidate_id, {
            "interview_started": True,
            "started_at": datetime.utcnow(),
            "current_question_number": 1
        })
        
        # Generate first question
        question_data = await gemini_service.generate_interview_question(1, candidate.session_id)
        
        # Create question record
        question = Question(
            candidate_id=candidate_id,
            question_number=1,
            difficulty=DifficultyLevel(question_data["difficulty"]),
            question_text=question_data["question_text"],
            time_limit=question_data["time_limit"]
        )
        await db_service.create_question(question)
        
        # Add system message
        system_message = ChatMessage(
            candidate_id=candidate_id,
            type="system",
            message=f"Question 1 ({question.difficulty} - {question.time_limit}s): {question.question_text}",
            question_number=1
        )
        await db_service.create_chat_message(system_message)
        
        return QuestionResponse(question=question, is_final_question=False)
        
    except Exception as e:
        logger.error(f"Error starting interview: {e}")
        raise HTTPException(status_code=500, detail="Error starting interview")


@api_router.post("/candidates/{candidate_id}/submit-answer", response_model=AnswerResponse)
async def submit_answer(candidate_id: str, request: SubmitAnswerRequest):
    """Submit an answer and get the next question or final results"""
    try:
        candidate = await db_service.get_candidate(candidate_id)
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        question = await db_service.get_question(request.question_id)
        if not question:
            raise HTTPException(status_code=404, detail="Question not found")
        
        # Evaluate answer using Gemini
        evaluation = await gemini_service.evaluate_answer(
            question.question_text,
            request.answer_text,
            request.time_used,
            question.time_limit,
            question.difficulty.value,
            candidate.session_id
        )
        
        # Create answer record
        answer = Answer(
            candidate_id=candidate_id,
            question_id=request.question_id,
            answer_text=request.answer_text,
            time_used=request.time_used,
            score=evaluation["score"],
            ai_feedback=evaluation["feedback"]
        )
        await db_service.create_answer(answer)
        
        # Add user message to chat
        user_message = ChatMessage(
            candidate_id=candidate_id,
            type="user",
            message=request.answer_text,
            question_number=question.question_number,
            time_used=request.time_used,
            score=evaluation["score"]
        )
        await db_service.create_chat_message(user_message)
        
        # Check if interview is complete
        if candidate.current_question_number >= 6:
            # Interview complete - generate final summary
            all_answers = await db_service.get_candidate_answers(candidate_id)
            scores = [ans.score for ans in all_answers if ans.score is not None]
            avg_score = int(sum(scores) / len(scores)) if scores else 0
            
            summary = await gemini_service.generate_final_summary(scores, candidate.session_id)
            
            # Update candidate with final results
            await db_service.update_candidate(candidate_id, {
                "interview_completed": True,
                "completed_at": datetime.utcnow(),
                "score": avg_score,
                "summary": summary
            })
            
            # Add final system message
            final_message = ChatMessage(
                candidate_id=candidate_id,
                type="system",
                message=f"Interview completed! Your final score is {avg_score}/10. {summary}"
            )
            await db_service.create_chat_message(final_message)
            
            return AnswerResponse(
                score=evaluation["score"],
                feedback=evaluation["feedback"],
                interview_completed=True,
                final_score=avg_score,
                summary=summary
            )
        
        else:
            # Generate next question
            next_question_num = candidate.current_question_number + 1
            question_data = await gemini_service.generate_interview_question(
                next_question_num, candidate.session_id
            )
            
            # Create next question record
            next_question = Question(
                candidate_id=candidate_id,
                question_number=next_question_num,
                difficulty=DifficultyLevel(question_data["difficulty"]),
                question_text=question_data["question_text"],
                time_limit=question_data["time_limit"]
            )
            await db_service.create_question(next_question)
            
            # Update candidate's current question number
            await db_service.update_candidate(candidate_id, {
                "current_question_number": next_question_num
            })
            
            # Add system message for next question
            system_message = ChatMessage(
                candidate_id=candidate_id,
                type="system",
                message=f"Question {next_question_num} ({next_question.difficulty} - {next_question.time_limit}s): {next_question.question_text}",
                question_number=next_question_num
            )
            await db_service.create_chat_message(system_message)
            
            return AnswerResponse(
                score=evaluation["score"],
                feedback=evaluation["feedback"],
                next_question=next_question,
                interview_completed=False
            )
        
    except Exception as e:
        logger.error(f"Error submitting answer: {e}")
        raise HTTPException(status_code=500, detail="Error processing answer")


@api_router.get("/candidates", response_model=CandidateListResponse)
async def get_candidates(skip: int = 0, limit: int = 100):
    """Get list of all candidates"""
    try:
        candidates = await db_service.get_all_candidates(skip, limit)
        total = await db_service.count_candidates()
        
        return CandidateListResponse(candidates=candidates, total=total)
        
    except Exception as e:
        logger.error(f"Error getting candidates: {e}")
        raise HTTPException(status_code=500, detail="Error fetching candidates")


@api_router.get("/candidates/{candidate_id}", response_model=CandidateDetailResponse)
async def get_candidate_details(candidate_id: str):
    """Get detailed information about a specific candidate"""
    try:
        candidate = await db_service.get_candidate(candidate_id)
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        questions = await db_service.get_candidate_questions(candidate_id)
        answers = await db_service.get_candidate_answers(candidate_id)
        chat_history = await db_service.get_candidate_chat_history(candidate_id)
        
        return CandidateDetailResponse(
            candidate=candidate,
            questions=questions,
            answers=answers,
            chat_history=chat_history
        )
        
    except Exception as e:
        logger.error(f"Error getting candidate details: {e}")
        raise HTTPException(status_code=500, detail="Error fetching candidate details")


@api_router.get("/candidates/{candidate_id}/resume")
async def resume_interview(candidate_id: str):
    """Get current interview state for resuming"""
    try:
        candidate = await db_service.get_candidate(candidate_id)
        if not candidate:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        chat_history = await db_service.get_candidate_chat_history(candidate_id)
        
        return {
            "candidate": candidate,
            "chat_history": chat_history,
            "can_resume": candidate.interview_started and not candidate.interview_completed
        }
        
    except Exception as e:
        logger.error(f"Error resuming interview: {e}")
        raise HTTPException(status_code=500, detail="Error resuming interview")


@api_router.delete("/candidates/{candidate_id}/reset")
async def reset_candidate(candidate_id: str):
    """Reset candidate data to start fresh"""
    try:
        success = await db_service.clear_candidate_data(candidate_id)
        if success:
            return {"message": "Candidate data reset successfully"}
        else:
            raise HTTPException(status_code=404, detail="Candidate not found")
        
    except Exception as e:
        logger.error(f"Error resetting candidate: {e}")
        raise HTTPException(status_code=500, detail="Error resetting candidate")


# Health check endpoint
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "AI-Powered Interview Assistant API"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()