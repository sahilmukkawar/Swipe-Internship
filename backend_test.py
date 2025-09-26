#!/usr/bin/env python3
"""
Backend API Test Suite for AI-Powered Interview Assistant
Tests all core backend functionality including health check, resume upload,
interview flow, and data retrieval endpoints.
"""

import requests
import json
import io
import os
from datetime import datetime
from typing import Dict, Any, Optional

# Configuration
BACKEND_URL = "https://interviewmate-3.preview.emergentagent.com/api"
TEST_TIMEOUT = 30  # seconds for API calls

class InterviewAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.test_candidate_id = None
        self.test_question_id = None
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
    
    def test_health_check(self) -> bool:
        """Test GET /api/health endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/health", timeout=TEST_TIMEOUT)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "healthy":
                    self.log_test("Health Check", True, f"Service is healthy: {data}")
                    return True
                else:
                    self.log_test("Health Check", False, f"Unexpected health status: {data}", data)
                    return False
            else:
                self.log_test("Health Check", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Health Check", False, f"Request failed: {str(e)}")
            return False
    
    def create_test_resume_file(self) -> io.BytesIO:
        """Create a test resume file for upload"""
        try:
            from reportlab.pdfgen import canvas
            from reportlab.lib.pagesizes import letter
            
            # Create PDF in memory
            buffer = io.BytesIO()
            p = canvas.Canvas(buffer, pagesize=letter)
            
            # Add resume content
            y_position = 750
            resume_lines = [
                "John Smith",
                "Software Engineer",
                "Email: john.smith@email.com",
                "Phone: +1-555-0123",
                "",
                "EXPERIENCE:",
                "Senior Software Engineer at TechCorp (2020-2023)",
                "- Developed scalable web applications using Python and React",
                "- Led a team of 5 developers on microservices architecture",
                "- Implemented CI/CD pipelines reducing deployment time by 60%",
                "",
                "Software Engineer at StartupXYZ (2018-2020)",
                "- Built REST APIs using FastAPI and PostgreSQL",
                "- Developed frontend components using React and TypeScript",
                "- Collaborated with product team on feature requirements",
                "",
                "EDUCATION:",
                "Bachelor of Science in Computer Science",
                "University of Technology (2014-2018)",
                "",
                "SKILLS:",
                "- Programming: Python, JavaScript, TypeScript, Java",
                "- Frameworks: FastAPI, React, Node.js, Django",
                "- Databases: PostgreSQL, MongoDB, Redis",
                "- Cloud: AWS, Docker, Kubernetes",
                "- Tools: Git, Jenkins, Jira"
            ]
            
            for line in resume_lines:
                p.drawString(50, y_position, line)
                y_position -= 20
            
            p.save()
            buffer.seek(0)
            return buffer
            
        except ImportError:
            # Fallback: create a simple text file with .pdf extension
            # This won't work with the PDF parser but will test the endpoint
            resume_content = """John Smith
Software Engineer
Email: john.smith@email.com
Phone: +1-555-0123

EXPERIENCE:
Senior Software Engineer at TechCorp (2020-2023)
- Developed scalable web applications using Python and React
- Led a team of 5 developers on microservices architecture

EDUCATION:
Bachelor of Science in Computer Science
University of Technology (2014-2018)

SKILLS:
- Programming: Python, JavaScript, TypeScript, Java
- Frameworks: FastAPI, React, Node.js, Django
- Databases: PostgreSQL, MongoDB, Redis"""
            
            file_buffer = io.BytesIO()
            file_buffer.write(resume_content.encode('utf-8'))
            file_buffer.seek(0)
            return file_buffer
    
    def test_resume_upload(self) -> bool:
        """Test POST /api/candidates/upload-resume"""
        try:
            # Create test file
            resume_file = self.create_test_resume_file()
            
            files = {
                'file': ('john_smith_resume.pdf', resume_file, 'application/pdf')
            }
            
            response = self.session.post(
                f"{self.base_url}/candidates/upload-resume",
                files=files,
                timeout=TEST_TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'candidate_id' in data and 'extracted_data' in data:
                    self.test_candidate_id = data['candidate_id']
                    extracted = data['extracted_data']
                    self.log_test(
                        "Resume Upload", 
                        True, 
                        f"Resume uploaded successfully. Candidate ID: {self.test_candidate_id}, Extracted: {extracted}"
                    )
                    return True
                else:
                    self.log_test("Resume Upload", False, f"Missing required fields in response: {data}", data)
                    return False
            else:
                self.log_test("Resume Upload", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Resume Upload", False, f"Request failed: {str(e)}")
            return False
    
    def test_update_candidate_info(self) -> bool:
        """Test POST /api/candidates/{id}/update-info to add missing information"""
        if not self.test_candidate_id:
            self.log_test("Update Candidate Info", False, "No candidate ID available from previous test")
            return False
            
        try:
            update_data = {
                "name": "John Smith",
                "email": "john.smith@email.com",
                "phone": "+1-555-0123"
            }
            
            response = self.session.post(
                f"{self.base_url}/candidates/{self.test_candidate_id}/update-info",
                json=update_data,
                timeout=TEST_TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log_test("Update Candidate Info", True, f"Candidate info updated: {data}")
                return True
            else:
                self.log_test("Update Candidate Info", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Update Candidate Info", False, f"Request failed: {str(e)}")
            return False

    def test_start_interview(self) -> bool:
        """Test POST /api/candidates/{id}/start-interview"""
        if not self.test_candidate_id:
            self.log_test("Start Interview", False, "No candidate ID available from previous test")
            return False
            
        try:
            response = self.session.post(
                f"{self.base_url}/candidates/{self.test_candidate_id}/start-interview",
                json={},
                timeout=TEST_TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'question' in data and 'is_final_question' in data:
                    question = data['question']
                    self.test_question_id = question.get('id')
                    self.log_test(
                        "Start Interview", 
                        True, 
                        f"Interview started. Question ID: {self.test_question_id}, Question: {question.get('question_text', '')[:100]}..."
                    )
                    return True
                else:
                    self.log_test("Start Interview", False, f"Missing required fields in response: {data}", data)
                    return False
            else:
                self.log_test("Start Interview", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Start Interview", False, f"Request failed: {str(e)}")
            return False
    
    def test_submit_answer(self) -> bool:
        """Test POST /api/candidates/{id}/submit-answer"""
        if not self.test_candidate_id or not self.test_question_id:
            self.log_test("Submit Answer", False, "No candidate ID or question ID available from previous tests")
            return False
            
        try:
            answer_data = {
                "question_id": self.test_question_id,
                "answer_text": "I would approach this problem by first analyzing the requirements, then designing a scalable solution using appropriate design patterns. I'd implement it incrementally with proper testing at each stage.",
                "time_used": 45
            }
            
            response = self.session.post(
                f"{self.base_url}/candidates/{self.test_candidate_id}/submit-answer",
                json=answer_data,
                timeout=TEST_TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                if 'score' in data and 'feedback' in data:
                    score = data.get('score')
                    feedback = data.get('feedback', '')
                    interview_completed = data.get('interview_completed', False)
                    self.log_test(
                        "Submit Answer", 
                        True, 
                        f"Answer submitted. Score: {score}, Interview completed: {interview_completed}, Feedback: {feedback[:100]}..."
                    )
                    return True
                else:
                    self.log_test("Submit Answer", False, f"Missing required fields in response: {data}", data)
                    return False
            else:
                self.log_test("Submit Answer", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Submit Answer", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_candidates(self) -> bool:
        """Test GET /api/candidates"""
        try:
            response = self.session.get(f"{self.base_url}/candidates", timeout=TEST_TIMEOUT)
            
            if response.status_code == 200:
                data = response.json()
                if 'candidates' in data and 'total' in data:
                    candidates = data['candidates']
                    total = data['total']
                    self.log_test(
                        "Get Candidates", 
                        True, 
                        f"Retrieved {len(candidates)} candidates out of {total} total"
                    )
                    return True
                else:
                    self.log_test("Get Candidates", False, f"Missing required fields in response: {data}", data)
                    return False
            else:
                self.log_test("Get Candidates", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Get Candidates", False, f"Request failed: {str(e)}")
            return False
    
    def test_get_candidate_details(self) -> bool:
        """Test GET /api/candidates/{id}"""
        if not self.test_candidate_id:
            self.log_test("Get Candidate Details", False, "No candidate ID available from previous test")
            return False
            
        try:
            response = self.session.get(
                f"{self.base_url}/candidates/{self.test_candidate_id}",
                timeout=TEST_TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ['candidate', 'questions', 'answers', 'chat_history']
                if all(field in data for field in required_fields):
                    candidate = data['candidate']
                    questions = data['questions']
                    answers = data['answers']
                    chat_history = data['chat_history']
                    self.log_test(
                        "Get Candidate Details", 
                        True, 
                        f"Retrieved candidate details: {len(questions)} questions, {len(answers)} answers, {len(chat_history)} chat messages"
                    )
                    return True
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_test("Get Candidate Details", False, f"Missing required fields: {missing}", data)
                    return False
            else:
                self.log_test("Get Candidate Details", False, f"HTTP {response.status_code}: {response.text}", response.text)
                return False
                
        except Exception as e:
            self.log_test("Get Candidate Details", False, f"Request failed: {str(e)}")
            return False
    
    def run_all_tests(self) -> Dict[str, Any]:
        """Run all backend API tests"""
        print(f"🚀 Starting Backend API Tests for: {self.base_url}")
        print("=" * 60)
        
        # Test sequence following the interview flow
        tests = [
            ("Health Check", self.test_health_check),
            ("Resume Upload", self.test_resume_upload),
            ("Update Candidate Info", self.test_update_candidate_info),
            ("Start Interview", self.test_start_interview),
            ("Submit Answer", self.test_submit_answer),
            ("Get Candidates", self.test_get_candidates),
            ("Get Candidate Details", self.test_get_candidate_details),
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            try:
                if test_func():
                    passed += 1
            except Exception as e:
                self.log_test(test_name, False, f"Test execution failed: {str(e)}")
        
        print("=" * 60)
        print(f"📊 Test Results: {passed}/{total} tests passed")
        
        # Summary
        summary = {
            "total_tests": total,
            "passed_tests": passed,
            "failed_tests": total - passed,
            "success_rate": (passed / total) * 100 if total > 0 else 0,
            "test_details": self.test_results,
            "candidate_id": self.test_candidate_id,
            "backend_url": self.base_url
        }
        
        return summary

def main():
    """Main test execution"""
    tester = InterviewAPITester()
    results = tester.run_all_tests()
    
    # Print detailed results
    print("\n📋 Detailed Test Results:")
    for result in results["test_details"]:
        status = "✅" if result["success"] else "❌"
        print(f"{status} {result['test']}: {result['details']}")
    
    print(f"\n🎯 Overall Success Rate: {results['success_rate']:.1f}%")
    
    # Return exit code based on results
    if results["success_rate"] == 100:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {results['failed_tests']} test(s) failed")
        return 1

if __name__ == "__main__":
    exit(main())