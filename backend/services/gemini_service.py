import os
import json
from emergentintegrations.llm.chat import LlmChat, UserMessage
from typing import Dict, Any


class GeminiService:
    def __init__(self):
        self.api_key = os.environ.get('GEMINI_API_KEY')
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY environment variable is required")
    
    def _create_chat_session(self, session_id: str, system_message: str) -> LlmChat:
        """Create a new Gemini chat session"""
        chat = LlmChat(
            api_key=self.api_key,
            session_id=session_id,
            system_message=system_message
        )
        chat.with_model("gemini", "gemini-2.0-flash")
        return chat
    
    async def extract_candidate_info(self, resume_text: str) -> Dict[str, Any]:
        """Extract candidate information from resume text using Gemini"""
        system_message = """You are a resume parser. Extract the candidate's name, email, and phone number from the resume text. 
        Return ONLY a JSON object with keys: name, email, phone. 
        If any field is not found, use null for that field.
        Example: {"name": "John Doe", "email": "john@email.com", "phone": "+1-555-0123"}"""
        
        chat = self._create_chat_session("resume_extraction", system_message)
        
        user_message = UserMessage(text=f"Extract information from this resume:\n\n{resume_text}")
        
        try:
            response = await chat.send_message(user_message)
            # Parse JSON response
            extracted_data = json.loads(response.strip())
            return extracted_data
        except (json.JSONDecodeError, Exception) as e:
            print(f"Error extracting candidate info: {e}")
            return {"name": None, "email": None, "phone": None}
    
    async def generate_interview_question(self, question_number: int, session_id: str) -> Dict[str, Any]:
        """Generate an interview question based on question number"""
        # Determine difficulty and time limit
        if question_number <= 2:
            difficulty = "Easy"
            time_limit = 20
            skill_area = "basic React concepts"
        elif question_number <= 4:
            difficulty = "Medium" 
            time_limit = 60
            skill_area = "intermediate full-stack development"
        else:
            difficulty = "Hard"
            time_limit = 120
            skill_area = "advanced system design and architecture"
        
        system_message = f"""You are conducting a technical interview for a Full Stack Developer position (React/Node.js). 
        Generate 1 {difficulty} level question that tests {skill_area}.
        The question should be clear, specific, and appropriate for {time_limit} seconds to answer.
        Return ONLY the question text without any formatting, prefixes, or numbering."""
        
        chat = self._create_chat_session(f"question_gen_{session_id}", system_message)
        
        user_message = UserMessage(text=f"Generate a {difficulty} difficulty question for question number {question_number}.")
        
        try:
            response = await chat.send_message(user_message)
            return {
                "question_text": response.strip(),
                "difficulty": difficulty,
                "time_limit": time_limit,
                "question_number": question_number
            }
        except Exception as e:
            print(f"Error generating question: {e}")
            # Fallback questions
            fallback_questions = {
                1: "What is React and what are its main benefits?",
                2: "Explain the difference between props and state in React.",
                3: "How would you optimize a React application for performance?", 
                4: "Explain how you would implement authentication in a React/Node.js application.",
                5: "Design a scalable architecture for a large React application.",
                6: "How would you handle real-time features in a full-stack application?"
            }
            return {
                "question_text": fallback_questions.get(question_number, "Describe your experience with full-stack development."),
                "difficulty": difficulty,
                "time_limit": time_limit,
                "question_number": question_number
            }
    
    async def evaluate_answer(self, question_text: str, answer_text: str, time_used: int, time_limit: int, difficulty: str, session_id: str) -> Dict[str, Any]:
        """Evaluate a candidate's answer using Gemini"""
        system_message = f"""You are an expert technical interviewer evaluating candidate answers for a Full Stack Developer position.
        
        Evaluate this candidate's answer fairly and provide:
        1. A score from 0-10 (10 being excellent)
        2. Brief constructive feedback (2-3 sentences maximum)
        
        Consider:
        - Technical accuracy and completeness
        - Time management (used {time_used}/{time_limit} seconds)
        - Communication clarity
        - Difficulty level: {difficulty}
        
        Return your response as a JSON object:
        {{"score": X, "feedback": "Brief feedback here"}}"""
        
        chat = self._create_chat_session(f"answer_eval_{session_id}", system_message)
        
        user_message = UserMessage(
            text=f"""Question: {question_text}
            
Answer: {answer_text}

Time Used: {time_used}/{time_limit} seconds
Difficulty: {difficulty}

Please evaluate this answer."""
        )
        
        try:
            response = await chat.send_message(user_message)
            evaluation = json.loads(response.strip())
            return {
                "score": evaluation.get("score", 5),
                "feedback": evaluation.get("feedback", "Answer received and evaluated.")
            }
        except (json.JSONDecodeError, Exception) as e:
            print(f"Error evaluating answer: {e}")
            # Fallback evaluation based on basic criteria
            score = 7 if len(answer_text.strip()) > 50 else 4
            return {
                "score": score,
                "feedback": "Answer evaluated. Consider providing more detailed explanations for better scores."
            }
    
    async def generate_final_summary(self, scores: list, session_id: str) -> str:
        """Generate final interview summary based on all scores"""
        avg_score = sum(scores) / len(scores) if scores else 0
        
        system_message = """You are an expert technical interviewer creating final candidate summaries.
        Generate a professional 2-3 sentence summary highlighting strengths and areas for improvement.
        Be constructive and specific."""
        
        chat = self._create_chat_session(f"summary_{session_id}", system_message)
        
        user_message = UserMessage(
            text=f"""Generate a final interview summary for this candidate:
            
Individual Question Scores: {scores}
Average Score: {avg_score:.1f}/10
Total Questions: {len(scores)}

Provide a professional summary of their performance."""
        )
        
        try:
            response = await chat.send_message(user_message)
            return response.strip()
        except Exception as e:
            print(f"Error generating summary: {e}")
            # Fallback summary
            if avg_score >= 8:
                return f"Excellent performance with an average score of {avg_score:.1f}/10. Strong technical knowledge and communication skills demonstrated."
            elif avg_score >= 6:
                return f"Good performance with an average score of {avg_score:.1f}/10. Solid understanding of concepts with room for improvement in some areas."
            else:
                return f"Performance shows potential with an average score of {avg_score:.1f}/10. Recommend focusing on strengthening technical fundamentals."