# AI-Powered Interview Assistant - Backend Contracts

## API Contracts

### 1. Resume Upload & Processing
**Endpoint:** `POST /api/candidates/upload-resume`
- **Input:** File upload (PDF/DOCX)
- **Output:** Extracted candidate data + resume text
- **Process:** Extract text using document parser, then use Gemini to extract Name, Email, Phone

### 2. Start Interview
**Endpoint:** `POST /api/candidates/{candidate_id}/start-interview`
- **Input:** Candidate ID
- **Output:** First interview question with metadata
- **Process:** Generate first question using Gemini based on full-stack role

### 3. Submit Answer & Get Next Question
**Endpoint:** `POST /api/candidates/{candidate_id}/submit-answer`
- **Input:** Answer text, question_id, time_used
- **Output:** Score + next question OR final results
- **Process:** Score current answer with Gemini, generate next question if not finished

### 4. Get Candidates List
**Endpoint:** `GET /api/candidates`
- **Output:** List of all candidates with scores and status

### 5. Get Candidate Details
**Endpoint:** `GET /api/candidates/{candidate_id}`
- **Output:** Full candidate data including chat history

### 6. Resume Interview Session
**Endpoint:** `GET /api/candidates/{candidate_id}/resume`
- **Output:** Current interview state for resuming

## Database Models

### Candidate Model
```python
{
    "id": "string",
    "name": "string", 
    "email": "string",
    "phone": "string",
    "resume_text": "string",
    "resume_filename": "string",
    "interview_started": "boolean",
    "interview_completed": "boolean", 
    "current_question_number": "int",
    "score": "int", 
    "summary": "string",
    "started_at": "datetime",
    "completed_at": "datetime",
    "session_id": "string"
}
```

### Question Model  
```python
{
    "id": "string",
    "candidate_id": "string",
    "question_number": "int",
    "difficulty": "string", # easy/medium/hard
    "question_text": "string",
    "time_limit": "int", # seconds
    "asked_at": "datetime"
}
```

### Answer Model
```python
{
    "id": "string", 
    "candidate_id": "string",
    "question_id": "string",
    "answer_text": "string",
    "time_used": "int", # seconds
    "score": "int", # 0-10
    "ai_feedback": "string",
    "answered_at": "datetime"
}
```

## Mock Data Replacement

### Frontend Changes Needed:
1. **Resume Upload**: Replace mock extraction with real API call to `/api/candidates/upload-resume`
2. **Question Flow**: Replace mock questions with API calls to get real AI-generated questions
3. **Answer Submission**: Replace mock scoring with real API calls to `/api/candidates/{id}/submit-answer` 
4. **Candidate List**: Replace mock candidates array with API call to `/api/candidates`
5. **Local Storage**: Keep for offline persistence but sync with backend

### Mock Files to Replace:
- `mock.js` - Replace mock functions with real API calls
- `IntervieweeTab.jsx` - Update file upload, question flow, and answer submission
- `InterviewerTab.jsx` - Update candidate list fetching and details view

## Gemini Integration Strategy

### Question Generation Prompt:
```
You are conducting a technical interview for a Full Stack Developer position (React/Node.js). 
Generate 1 {difficulty} level question that tests {specific_skill_area}.
Question should be clear, specific, and appropriate for {time_limit} seconds to answer.
Return only the question text without any formatting.
```

### Answer Evaluation Prompt:
```
Evaluate this candidate's answer to the interview question:

Question: {question_text}
Answer: {candidate_answer}
Time Used: {time_used}/{time_limit} seconds
Difficulty: {difficulty}

Provide:
1. Score (0-10)
2. Brief feedback (2-3 sentences)

Return as JSON: {"score": X, "feedback": "..."}
```

### Final Summary Prompt:
```
Generate a final interview summary for this candidate based on their performance:

Questions & Scores: {questions_and_scores}
Overall Score: {avg_score}/10

Provide a professional 2-3 sentence summary highlighting strengths and areas for improvement.
```

## Frontend-Backend Integration Plan

### Phase 1: Core Backend
1. Install emergentintegrations library
2. Set up MongoDB models 
3. Create resume upload endpoint with document parsing
4. Implement Gemini integration for question generation

### Phase 2: Interview Flow  
1. Create start interview endpoint
2. Implement answer submission with AI evaluation
3. Build question progression logic
4. Add resume session management

### Phase 3: Frontend Integration
1. Replace mock resume upload with real API
2. Update interview flow to use backend APIs
3. Replace candidate dashboard with real data
4. Maintain local storage for offline capability

### Phase 4: Testing & Polish
1. Test complete interview flow end-to-end
2. Verify data persistence and session management
3. Test resume parsing with various file formats
4. Validate AI question quality and scoring accuracy