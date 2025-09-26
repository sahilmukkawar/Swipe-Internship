import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { useToast } from '../hooks/use-toast';
import { 
  Upload, 
  FileText, 
  Clock, 
  Send, 
  CheckCircle, 
  AlertCircle,
  Play,
  Pause
} from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const IntervieweeTab = ({ candidate, setCandidate, candidates, setCandidates }) => {
  const [currentMessage, setCurrentMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showMissingFields, setShowMissingFields] = useState(false);
  const [missingFieldInput, setMissingFieldInput] = useState('');
  const [currentMissingField, setCurrentMissingField] = useState('');
  
  const chatEndRef = useRef(null);
  const { toast } = useToast();

  // Auto scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [candidate.chatHistory]);

  // Timer logic
  useEffect(() => {
    let interval = null;
    if (isTimerActive && timeLeft > 0 && !isPaused) {
      interval = setInterval(() => {
        setTimeLeft(time => {
          if (time <= 1) {
            handleTimeUp();
            return 0;
          }
          return time - 1;
        });
      }, 1000);
    } else if (!isTimerActive) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft, isPaused]);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.endsWith('.docx')) {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF or DOCX file.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsTyping(true);
      
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API}/candidates/upload-resume`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const { candidate_id, extracted_data, missing_fields } = response.data;

      const updatedCandidate = {
        ...candidate,
        id: candidate_id,
        ...extracted_data,
        resumeUploaded: true,
        chatHistory: [
          ...candidate.chatHistory,
          {
            id: Date.now().toString(),
            type: 'user',
            message: `Resume uploaded: ${file.name}`,
            timestamp: new Date().toISOString()
          },
          {
            id: (Date.now() + 1).toString(),
            type: 'system',
            message: 'Resume processed successfully! I extracted your information.',
            timestamp: new Date().toISOString()
          }
        ]
      };

      setCandidate(updatedCandidate);
      setIsTyping(false);

      if (missing_fields.length > 0) {
        setCurrentMissingField(missing_fields[0]);
        setShowMissingFields(true);
        addSystemMessage(`I need to collect some missing information. Please provide your ${missing_fields[0]}:`);
      } else {
        startInterview();
      }

      toast({
        title: "Resume uploaded successfully",
        description: "Information extracted and processed."
      });
    } catch (error) {
      setIsTyping(false);
      console.error('Error uploading resume:', error);
      toast({
        title: "Upload failed",
        description: "Error processing resume. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleMissingFieldSubmit = async () => {
    if (!missingFieldInput.trim()) return;

    try {
      // Update candidate information on backend
      await axios.post(`${API}/candidates/${candidate.id}/update-info`, {
        [currentMissingField]: missingFieldInput
      });

      const updatedCandidate = {
        ...candidate,
        [currentMissingField]: missingFieldInput,
        chatHistory: [
          ...candidate.chatHistory,
          {
            id: Date.now().toString(),
            type: 'user',
            message: missingFieldInput,
            timestamp: new Date().toISOString()
          }
        ]
      };

      // Check if all fields are now complete
      const missing = [];
      if (!updatedCandidate.name) missing.push('name');
      if (!updatedCandidate.email) missing.push('email');  
      if (!updatedCandidate.phone) missing.push('phone');

      if (missing.length > 0) {
        setCurrentMissingField(missing[0]);
        addSystemMessage(`Thank you! Now please provide your ${missing[0]}:`);
      } else {
        setShowMissingFields(false);
        addSystemMessage('Perfect! All information collected. Let\'s begin your technical interview.');
        setTimeout(() => startInterview(), 1000);
      }

      setCandidate(updatedCandidate);
      setMissingFieldInput('');
    } catch (error) {
      console.error('Error updating candidate info:', error);
      toast({
        title: "Update failed",
        description: "Error updating information. Please try again.",
        variant: "destructive"
      });
    }
  };

  const startInterview = async () => {
    try {
      const response = await axios.post(`${API}/candidates/${candidate.id}/start-interview`, {});
      const { question } = response.data;
      
      const updatedCandidate = {
        ...candidate,
        interviewStarted: true,
        startedAt: new Date().toISOString(),
        currentQuestion: 1,
        currentQuestionId: question.id
      };

      setCandidate(updatedCandidate);
      
      const systemMessage = {
        id: Date.now().toString(),
        type: 'system',
        message: `Question 1 (${question.difficulty} - ${question.time_limit}s): ${question.question_text}`,
        timestamp: new Date().toISOString(),
        question: {
          number: 1,
          difficulty: question.difficulty,
          timeLimit: question.time_limit,
          question: question.question_text
        }
      };

      setCandidate(prev => ({
        ...prev,
        chatHistory: [...prev.chatHistory, systemMessage]
      }));

      setTimeLeft(question.time_limit);
      setIsTimerActive(true);
      setIsPaused(false);
    } catch (error) {
      console.error('Error starting interview:', error);
      toast({
        title: "Interview start failed",
        description: "Error starting interview. Please try again.",
        variant: "destructive"
      });
    }
  };

  const askNextQuestion = (questionNumber) => {
    const difficulty = questionNumber <= 2 ? 'easy' : questionNumber <= 4 ? 'medium' : 'hard';
    const timeLimit = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 60 : 120;
    const questions = interviewQuestions[difficulty];
    const question = questions[Math.floor(Math.random() * questions.length)];

    const systemMessage = {
      id: Date.now().toString(),
      type: 'system',
      message: `Question ${questionNumber} (${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} - ${timeLimit}s): ${question}`,
      timestamp: new Date().toISOString(),
      question: {
        number: questionNumber,
        difficulty: difficulty.charAt(0).toUpperCase() + difficulty.slice(1),
        timeLimit,
        question
      }
    };

    setCandidate(prev => ({
      ...prev,
      chatHistory: [...prev.chatHistory, systemMessage]
    }));

    setTimeLeft(timeLimit);
    setIsTimerActive(true);
    setIsPaused(false);
  };

  const handleSendMessage = async () => {
    if (!currentMessage.trim() || showMissingFields) return;

    try {
      setIsTimerActive(false);
      const timeUsed = getCurrentQuestionTimeLimit() - timeLeft;

      // Submit answer to backend
      const response = await axios.post(`${API}/candidates/${candidate.id}/submit-answer`, {
        question_id: candidate.currentQuestionId,
        answer_text: currentMessage,
        time_used: timeUsed
      });

      const { score, feedback, next_question, interview_completed, final_score, summary } = response.data;

      const userMessage = {
        id: Date.now().toString(),
        type: 'user',
        message: currentMessage,
        timestamp: new Date().toISOString(),
        timeUsed: timeUsed,
        score: score
      };

      const updatedCandidate = {
        ...candidate,
        chatHistory: [...candidate.chatHistory, userMessage]
      };

      setCandidate(updatedCandidate);
      setCurrentMessage('');

      if (interview_completed) {
        // Interview finished
        const finalMessage = {
          id: Date.now().toString(),
          type: 'system',
          message: `Interview completed! Your final score is ${final_score}/10. ${summary}`,
          timestamp: new Date().toISOString()
        };

        const completedCandidate = {
          ...updatedCandidate,
          interviewCompleted: true,
          completedAt: new Date().toISOString(),
          score: final_score,
          summary: summary,
          chatHistory: [...updatedCandidate.chatHistory, finalMessage]
        };

        setCandidate(completedCandidate);

        // Add to candidates list
        setCandidates(prev => {
          const existing = prev.find(c => c.id === completedCandidate.id);
          if (existing) {
            return prev.map(c => c.id === completedCandidate.id ? completedCandidate : c);
          } else {
            return [...prev, completedCandidate];
          }
        });

        toast({
          title: "Interview Completed!",
          description: `Final score: ${final_score}/10`
        });
      } else if (next_question) {
        // Move to next question
        setTimeout(() => {
          const nextQuestionMessage = {
            id: Date.now().toString(),
            type: 'system',
            message: `Question ${next_question.question_number} (${next_question.difficulty} - ${next_question.time_limit}s): ${next_question.question_text}`,
            timestamp: new Date().toISOString(),
            question: {
              number: next_question.question_number,
              difficulty: next_question.difficulty,
              timeLimit: next_question.time_limit,
              question: next_question.question_text
            }
          };

          setCandidate(prev => ({
            ...prev,
            currentQuestion: next_question.question_number,
            currentQuestionId: next_question.id,
            chatHistory: [...prev.chatHistory, nextQuestionMessage]
          }));

          setTimeLeft(next_question.time_limit);
          setIsTimerActive(true);
          setIsPaused(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      toast({
        title: "Submission failed",
        description: "Error submitting answer. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleTimeUp = async () => {
    setIsTimerActive(false);
    
    try {
      // Submit empty answer when time runs out
      const response = await axios.post(`${API}/candidates/${candidate.id}/submit-answer`, {
        question_id: candidate.currentQuestionId,
        answer_text: '[Time up - No answer provided]',
        time_used: getCurrentQuestionTimeLimit()
      });

      const { score, feedback, next_question, interview_completed, final_score, summary } = response.data;

      const timeUpMessage = {
        id: Date.now().toString(),
        type: 'user',
        message: '[Time up - No answer provided]',
        timestamp: new Date().toISOString(),
        timeUsed: getCurrentQuestionTimeLimit(),
        score: score
      };

      const updatedCandidate = {
        ...candidate,
        chatHistory: [...candidate.chatHistory, timeUpMessage]
      };

      setCandidate(updatedCandidate);

      if (interview_completed) {
        // Interview finished
        const finalMessage = {
          id: Date.now().toString(),
          type: 'system',
          message: `Interview completed! Your final score is ${final_score}/10. ${summary}`,
          timestamp: new Date().toISOString()
        };

        const completedCandidate = {
          ...updatedCandidate,
          interviewCompleted: true,
          completedAt: new Date().toISOString(),
          score: final_score,
          summary: summary,
          chatHistory: [...updatedCandidate.chatHistory, finalMessage]
        };

        setCandidate(completedCandidate);

        setCandidates(prev => {
          const existing = prev.find(c => c.id === completedCandidate.id);
          if (existing) {
            return prev.map(c => c.id === completedCandidate.id ? completedCandidate : c);
          } else {
            return [...prev, completedCandidate];
          }
        });

        toast({
          title: "Interview Completed!",
          description: `Final score: ${final_score}/10`
        });
      } else if (next_question) {
        // Move to next question
        setTimeout(() => {
          const nextQuestionMessage = {
            id: Date.now().toString(),
            type: 'system',
            message: `Question ${next_question.question_number} (${next_question.difficulty} - ${next_question.time_limit}s): ${next_question.question_text}`,
            timestamp: new Date().toISOString(),
            question: {
              number: next_question.question_number,
              difficulty: next_question.difficulty,
              timeLimit: next_question.time_limit,
              question: next_question.question_text
            }
          };

          setCandidate(prev => ({
            ...prev,
            currentQuestion: next_question.question_number,
            currentQuestionId: next_question.id,
            chatHistory: [...prev.chatHistory, nextQuestionMessage]
          }));

          setTimeLeft(next_question.time_limit);
          setIsTimerActive(true);
          setIsPaused(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Error handling time up:', error);
    }
  };

  const getCurrentQuestionTimeLimit = () => {
    const questionNumber = candidate.currentQuestion;
    return questionNumber <= 2 ? 20 : questionNumber <= 4 ? 60 : 120;
  };

  const finishInterview = () => {
    const scores = candidate.chatHistory
      .filter(msg => msg.type === 'user' && msg.score !== undefined)
      .map(msg => msg.score);
    
    const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    
    const completedCandidate = {
      ...candidate,
      interviewCompleted: true,
      completedAt: new Date().toISOString(),
      score: avgScore,
      summary: `Interview completed with ${scores.length} questions answered. Average score: ${avgScore}/10. ${
        avgScore >= 8 ? 'Excellent performance with strong technical knowledge.' : 
        avgScore >= 6 ? 'Good performance with solid understanding.' :
        'Needs improvement in technical areas.'
      }`
    };

    // Add final message
    const finalMessage = {
      id: Date.now().toString(),
      type: 'system',
      message: `Interview completed! Your final score is ${avgScore}/10. ${completedCandidate.summary}`,
      timestamp: new Date().toISOString()
    };

    completedCandidate.chatHistory.push(finalMessage);
    
    setCandidate(completedCandidate);

    // Add to candidates list
    setCandidates(prev => {
      const existing = prev.find(c => c.id === completedCandidate.id);
      if (existing) {
        return prev.map(c => c.id === completedCandidate.id ? completedCandidate : c);
      } else {
        return [...prev, { ...completedCandidate, id: Date.now().toString() }];
      }
    });

    toast({
      title: "Interview Completed!",
      description: `Final score: ${avgScore}/10`
    });
  };

  const addSystemMessage = (message) => {
    const systemMessage = {
      id: Date.now().toString(),
      type: 'system',
      message,
      timestamp: new Date().toISOString()
    };

    setCandidate(prev => ({
      ...prev,
      chatHistory: [...prev.chatHistory, systemMessage]
    }));
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
    toast({
      title: isPaused ? "Interview Resumed" : "Interview Paused",
      description: isPaused ? "Timer is now active" : "Timer has been paused"
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    if (!candidate.interviewStarted) return 0;
    return (candidate.currentQuestion / 6) * 100;
  };

  return (
    <div className="flex flex-col h-[600px]">
      {/* Header with progress */}
      <div className="p-4 border-b bg-slate-50">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">
              {candidate.interviewCompleted ? 'Interview Completed' : 
               candidate.interviewStarted ? `Question ${candidate.currentQuestion}/6` : 'Getting Started'}
            </h3>
            {candidate.name && (
              <p className="text-sm text-slate-600">Candidate: {candidate.name}</p>
            )}
          </div>
          
          {isTimerActive && (
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={togglePause}
                className="flex items-center gap-1"
              >
                {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {isPaused ? 'Resume' : 'Pause'}
              </Button>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-slate-600" />
                <Badge variant={timeLeft <= 10 ? "destructive" : "secondary"} className="font-mono">
                  {formatTime(timeLeft)}
                </Badge>
              </div>
            </div>
          )}
        </div>
        
        {candidate.interviewStarted && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Progress</span>
              <span>{Math.round(getProgressPercentage())}%</span>
            </div>
            <Progress value={getProgressPercentage()} className="h-2" />
          </div>
        )}
      </div>

      {/* Chat Area */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {candidate.chatHistory.map((message) => (
            <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-3 rounded-lg ${
                message.type === 'user' 
                  ? 'bg-slate-800 text-white' 
                  : 'bg-slate-100 text-slate-800'
              }`}>
                <p className="text-sm">{message.message}</p>
                <div className="flex items-center gap-2 mt-2 text-xs opacity-70">
                  <span>{new Date(message.timestamp).toLocaleTimeString()}</span>
                  {message.score !== undefined && (
                    <Badge variant="secondary" className="text-xs">
                      Score: {message.score}/10
                    </Badge>
                  )}
                  {message.timeUsed !== undefined && (
                    <span>({message.timeUsed}s)</span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-slate-100 p-3 rounded-lg">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                </div>
              </div>
            </div>
          )}
        </div>
        <div ref={chatEndRef} />
      </ScrollArea>

      {/* Input Area */}
      <div className="p-4 border-t bg-white">
        {!candidate.resumeUploaded ? (
          <div className="space-y-4">
            <div className="text-center p-8 border-2 border-dashed border-slate-300 rounded-lg">
              <Upload className="h-12 w-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-700 mb-2">Upload Your Resume</h3>
              <p className="text-slate-500 mb-4">Please upload your resume in PDF or DOCX format to begin</p>
              <Label htmlFor="resume-upload" className="cursor-pointer">
                <Button asChild>
                  <span className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Choose File
                  </span>
                </Button>
                <Input
                  id="resume-upload"
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </Label>
            </div>
          </div>
        ) : showMissingFields ? (
          <div className="space-y-3">
            <Label htmlFor="missing-field" className="text-sm font-medium">
              Enter your {currentMissingField}:
            </Label>
            <div className="flex gap-2">
              <Input
                id="missing-field"
                value={missingFieldInput}
                onChange={(e) => setMissingFieldInput(e.target.value)}
                placeholder={`Enter your ${currentMissingField}`}
                onKeyPress={(e) => e.key === 'Enter' && handleMissingFieldSubmit()}
              />
              <Button onClick={handleMissingFieldSubmit} disabled={!missingFieldInput.trim()}>
                <CheckCircle className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : candidate.interviewCompleted ? (
          <div className="text-center p-4">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
            <p className="text-lg font-medium text-slate-700">Interview Completed!</p>
            <p className="text-slate-500">Your responses have been recorded and evaluated.</p>
          </div>
        ) : candidate.interviewStarted ? (
          <div className="space-y-3">
            <Label htmlFor="answer-input" className="text-sm font-medium">
              Your Answer:
            </Label>
            <div className="flex gap-2">
              <Textarea
                id="answer-input"
                value={currentMessage}
                onChange={(e) => setCurrentMessage(e.target.value)}
                placeholder="Type your answer here..."
                className="min-h-[80px] resize-none"
                onKeyPress={(e) => e.key === 'Enter' && e.ctrlKey && handleSendMessage()}
                disabled={isPaused}
              />
              <Button 
                onClick={handleSendMessage} 
                disabled={!currentMessage.trim() || isPaused}
                className="self-end"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-slate-500">Press Ctrl+Enter to send</p>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default IntervieweeTab;