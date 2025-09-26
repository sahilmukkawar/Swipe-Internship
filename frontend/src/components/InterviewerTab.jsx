import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { ScrollArea } from './ui/scroll-area';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from './ui/table';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { 
  Search, 
  Eye, 
  ArrowUpDown, 
  Filter,
  Download,
  Calendar,
  Clock,
  Award,
  MessageSquare
} from 'lucide-react';

const InterviewerTab = ({ candidates, setCandidates }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('score');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [loading, setLoading] = useState(false);

  // Load candidates from backend on component mount
  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/candidates`);
      setCandidates(response.data.candidates);
    } catch (error) {
      console.error('Error fetching candidates:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort candidates
  const filteredCandidates = candidates
    .filter(candidate => {
      const matchesSearch = candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          candidate.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (filterStatus === 'all') return matchesSearch;
      if (filterStatus === 'completed') return matchesSearch && candidate.interviewCompleted;
      if (filterStatus === 'in-progress') return matchesSearch && candidate.interviewStarted && !candidate.interviewCompleted;
      if (filterStatus === 'pending') return matchesSearch && !candidate.interviewStarted;
      
      return matchesSearch;
    })
    .sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'score':
          aVal = a.score || 0;
          bVal = b.score || 0;
          break;
        case 'date':
          aVal = new Date(a.startedAt || 0);
          bVal = new Date(b.startedAt || 0);
          break;
        default:
          return 0;
      }
      
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const handleViewDetails = async (candidate) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/candidates/${candidate.id}`);
      setSelectedCandidate(response.data);
      setShowDetails(true);
    } catch (error) {
      console.error('Error fetching candidate details:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (candidate) => {
    if (candidate.interviewCompleted) {
      return <Badge variant="default" className="bg-green-500">Completed</Badge>;
    } else if (candidate.interviewStarted) {
      return <Badge variant="secondary">In Progress</Badge>;
    } else {
      return <Badge variant="outline">Pending</Badge>;
    }
  };

  const getScoreBadge = (score) => {
    if (score === null || score === undefined) return null;
    
    const variant = score >= 8 ? 'default' : score >= 6 ? 'secondary' : 'destructive';
    const bgColor = score >= 8 ? 'bg-green-500' : score >= 6 ? 'bg-yellow-500' : 'bg-red-500';
    
    return (
      <Badge variant={variant} className={score >= 8 ? bgColor : ''}>
        {score}/10
      </Badge>
    );
  };

  const formatDuration = (startTime, endTime) => {
    if (!startTime) return '-';
    if (!endTime) return 'In Progress';
    
    const duration = Math.round((new Date(endTime) - new Date(startTime)) / (1000 * 60));
    return `${duration} min`;
  };

  const exportData = () => {
    const csvContent = [
      ['Name', 'Email', 'Phone', 'Status', 'Score', 'Started', 'Duration'].join(','),
      ...filteredCandidates.map(candidate => [
        candidate.name,
        candidate.email,
        candidate.phone,
        candidate.interviewCompleted ? 'Completed' : candidate.interviewStarted ? 'In Progress' : 'Pending',
        candidate.score || 'N/A',
        candidate.startedAt ? new Date(candidate.startedAt).toLocaleString() : 'N/A',
        formatDuration(candidate.startedAt, candidate.completedAt)
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'interview-candidates.csv';
    a.click();
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Candidate Dashboard</h2>
          <p className="text-slate-600">Manage and evaluate interview candidates</p>
        </div>
        <Button onClick={exportData} className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export Data
        </Button>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>

            <Select value={`${sortBy}-${sortOrder}`} onValueChange={(value) => {
              const [field, order] = value.split('-');
              setSortBy(field);
              setSortOrder(order);
            }}>
              <SelectTrigger className="w-[180px]">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="score-desc">Score (High to Low)</SelectItem>
                <SelectItem value="score-asc">Score (Low to High)</SelectItem>
                <SelectItem value="name-asc">Name (A to Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z to A)</SelectItem>
                <SelectItem value="date-desc">Date (Newest)</SelectItem>
                <SelectItem value="date-asc">Date (Oldest)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Candidates</p>
                <p className="text-2xl font-bold">{candidates.length}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Award className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Completed</p>
                <p className="text-2xl font-bold">
                  {candidates.filter(c => c.interviewCompleted).length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <Calendar className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">In Progress</p>
                <p className="text-2xl font-bold">
                  {candidates.filter(c => c.interviewStarted && !c.interviewCompleted).length}
                </p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Avg Score</p>
                <p className="text-2xl font-bold">
                  {candidates.filter(c => c.score).length > 0 
                    ? Math.round(candidates.filter(c => c.score).reduce((sum, c) => sum + c.score, 0) / candidates.filter(c => c.score).length)
                    : 0}/10
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Award className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Candidates Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Candidates ({filteredCandidates.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCandidates.map((candidate) => (
                  <TableRow key={candidate.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{candidate.name}</p>
                        <p className="text-sm text-slate-500">{candidate.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(candidate)}</TableCell>
                    <TableCell>{getScoreBadge(candidate.score)}</TableCell>
                    <TableCell>
                      {candidate.startedAt 
                        ? new Date(candidate.startedAt).toLocaleDateString()
                        : '-'
                      }
                    </TableCell>
                    <TableCell>
                      {formatDuration(candidate.startedAt, candidate.completedAt)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(candidate)}
                        className="flex items-center gap-1"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredCandidates.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              No candidates found matching your criteria.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Candidate Details Modal */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Candidate Details - {selectedCandidate?.candidate?.name}
            </DialogTitle>
          </DialogHeader>
          
          {selectedCandidate && (
            <div className="space-y-6">
              {/* Profile Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Profile Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600">Name</label>
                      <p className="text-lg">{selectedCandidate.candidate?.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Email</label>
                      <p className="text-lg">{selectedCandidate.candidate?.email}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Phone</label>
                      <p className="text-lg">{selectedCandidate.candidate?.phone}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600">Status</label>
                      <div className="mt-1">{getStatusBadge(selectedCandidate.candidate)}</div>
                    </div>
                  </div>
                  
                  {selectedCandidate.candidate?.score && (
                    <Separator className="my-4" />
                  )}
                  
                  {selectedCandidate.candidate?.score && (
                    <div>
                      <label className="text-sm font-medium text-slate-600">Final Score & Summary</label>
                      <div className="mt-2 flex items-start gap-3">
                        {getScoreBadge(selectedCandidate.candidate.score)}
                        <p className="text-sm text-slate-700 flex-1">{selectedCandidate.candidate.summary}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Chat History */}
              <Card>
                <CardHeader>
                  <CardTitle>Interview Chat History</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                    <div className="space-y-4">
                      {selectedCandidate.chat_history?.map((message) => (
                        <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] p-3 rounded-lg ${
                            message.type === 'user' 
                              ? 'bg-slate-800 text-white' 
                              : 'bg-slate-100 text-slate-800'
                          }`}>
                            <p className="text-sm">{message.message}</p>
                            <div className="flex items-center gap-2 mt-2 text-xs opacity-70">
                              <span>{new Date(message.timestamp).toLocaleString()}</span>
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
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InterviewerTab;