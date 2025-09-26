import React, { useState, useEffect } from 'react';
import './App.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import IntervieweeTab from './components/IntervieweeTab';
import InterviewerTab from './components/InterviewerTab';
import WelcomeBackModal from './components/WelcomeBackModal';
import { loadFromLocalStorage, saveToLocalStorage, currentCandidate, mockCandidates } from './mock';
import { Users, MessageCircle, BarChart3 } from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = useState('interviewee');
  const [candidates, setCandidates] = useState(mockCandidates);
  const [candidate, setCandidate] = useState(currentCandidate);
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);

  useEffect(() => {
    // Load persisted data
    const storedCandidates = loadFromLocalStorage('candidates', mockCandidates);
    const storedCandidate = loadFromLocalStorage('currentCandidate', currentCandidate);
    
    setCandidates(storedCandidates);
    setCandidate(storedCandidate);

    // Check if there's an unfinished interview
    if (storedCandidate.interviewStarted && !storedCandidate.interviewCompleted) {
      setShowWelcomeBack(true);
    }
  }, []);

  useEffect(() => {
    // Persist data whenever it changes
    saveToLocalStorage('candidates', candidates);
    saveToLocalStorage('currentCandidate', candidate);
  }, [candidates, candidate]);

  const handleContinueInterview = () => {
    setShowWelcomeBack(false);
    setActiveTab('interviewee');
  };

  const handleStartNewInterview = () => {
    setCandidate({ ...currentCandidate });
    setShowWelcomeBack(false);
    setActiveTab('interviewee');
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-slate-800 mb-2">
              AI-Powered Interview Assistant
            </h1>
            <p className="text-lg text-slate-600">
              Streamlined technical interviews with AI evaluation
            </p>
          </div>

          <Card className="max-w-6xl mx-auto shadow-lg border-0 bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-slate-800 to-slate-700 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-xl">
                <BarChart3 className="h-6 w-6" />
                Interview Platform
              </CardTitle>
              <CardDescription className="text-slate-200">
                Manage interviews and evaluate candidates efficiently
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 rounded-none border-b">
                  <TabsTrigger 
                    value="interviewee" 
                    className="flex items-center gap-2 text-base py-3"
                  >
                    <MessageCircle className="h-5 w-5" />
                    Interviewee Chat
                  </TabsTrigger>
                  <TabsTrigger 
                    value="interviewer" 
                    className="flex items-center gap-2 text-base py-3"
                  >
                    <Users className="h-5 w-5" />
                    Interviewer Dashboard
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="interviewee" className="m-0">
                  <IntervieweeTab 
                    candidate={candidate} 
                    setCandidate={setCandidate}
                    candidates={candidates}
                    setCandidates={setCandidates}
                  />
                </TabsContent>
                
                <TabsContent value="interviewer" className="m-0">
                  <InterviewerTab 
                    candidates={candidates} 
                    setCandidates={setCandidates}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {showWelcomeBack && (
          <WelcomeBackModal
            candidate={candidate}
            onContinue={handleContinueInterview}
            onStartNew={handleStartNewInterview}
          />
        )}
      </div>
    </BrowserRouter>
  );
}

export default App;