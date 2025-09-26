import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Clock, Play, RotateCcw, User } from 'lucide-react';

const WelcomeBackModal = ({ candidate, onContinue, onStartNew }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getTimeElapsed = (startTime) => {
    const elapsed = Math.round((new Date() - new Date(startTime)) / (1000 * 60));
    if (elapsed < 60) return `${elapsed} minutes ago`;
    const hours = Math.floor(elapsed / 60);
    const minutes = elapsed % 60;
    return `${hours}h ${minutes}m ago`;
  };

  return (
    <Dialog open={true} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Clock className="h-6 w-6 text-blue-600" />
            Welcome Back!
          </DialogTitle>
          <DialogDescription>
            We found an unfinished interview session. Would you like to continue or start fresh?
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <Card className="bg-slate-50">
            <CardContent className="pt-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-600" />
                  <span className="font-medium">{candidate.name || 'Unnamed Candidate'}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Started:</span>
                  <span className="text-sm">{formatDate(candidate.startedAt)}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Time elapsed:</span>
                  <span className="text-sm">{getTimeElapsed(candidate.startedAt)}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Progress:</span>
                  <Badge variant="secondary">
                    Question {candidate.currentQuestion}/6
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={onStartNew}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Start New Interview
          </Button>
          <Button
            onClick={onContinue}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <Play className="h-4 w-4" />
            Continue Interview
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WelcomeBackModal;