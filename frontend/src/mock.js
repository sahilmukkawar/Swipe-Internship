// Mock data for the interview assistant app

export const mockCandidates = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john.doe@email.com',
    phone: '+1-555-0123',
    resumeUploaded: true,
    interviewCompleted: true,
    score: 85,
    summary: 'Strong candidate with excellent React knowledge and good problem-solving skills. Shows promise in full-stack development.',
    startedAt: '2024-01-15T10:30:00Z',
    completedAt: '2024-01-15T11:15:00Z',
    chatHistory: [
      {
        id: '1',
        type: 'system',
        message: 'Welcome! Please upload your resume to begin the interview.',
        timestamp: '2024-01-15T10:30:00Z'
      },
      {
        id: '2',
        type: 'user',
        message: 'Resume uploaded successfully',
        timestamp: '2024-01-15T10:30:30Z'
      },
      {
        id: '3',
        type: 'system', 
        message: 'Great! Let\'s begin your interview. Question 1 (Easy - 20s): What is React and what are its main benefits?',
        timestamp: '2024-01-15T10:31:00Z',
        question: {
          number: 1,
          difficulty: 'Easy',
          timeLimit: 20,
          question: 'What is React and what are its main benefits?'
        }
      },
      {
        id: '4',
        type: 'user',
        message: 'React is a JavaScript library for building user interfaces. Its main benefits include virtual DOM for better performance, component reusability, and a strong ecosystem.',
        timestamp: '2024-01-15T10:31:15Z',
        timeUsed: 15,
        score: 8
      },
      {
        id: '5',
        type: 'system',
        message: 'Excellent answer! Question 2 (Easy - 20s): Explain the difference between props and state in React.',
        timestamp: '2024-01-15T10:31:20Z',
        question: {
          number: 2,
          difficulty: 'Easy', 
          timeLimit: 20,
          question: 'Explain the difference between props and state in React.'
        }
      },
      {
        id: '6',
        type: 'user',
        message: 'Props are read-only data passed from parent to child components, while state is mutable data managed within a component that can trigger re-renders when updated.',
        timestamp: '2024-01-15T10:31:35Z',
        timeUsed: 15,
        score: 9
      }
    ]
  },
  {
    id: '2', 
    name: 'Sarah Smith',
    email: 'sarah.smith@email.com',
    phone: '+1-555-0456',
    resumeUploaded: true,
    interviewCompleted: true,
    score: 92,
    summary: 'Outstanding candidate with deep understanding of both frontend and backend technologies. Excellent communication and technical skills.',
    startedAt: '2024-01-14T14:00:00Z',
    completedAt: '2024-01-14T14:50:00Z',
    chatHistory: [
      {
        id: '1',
        type: 'system',
        message: 'Welcome! Please upload your resume to begin the interview.',
        timestamp: '2024-01-14T14:00:00Z'
      },
      {
        id: '2',
        type: 'user',
        message: 'Resume uploaded successfully',
        timestamp: '2024-01-14T14:00:30Z'
      }
    ]
  },
  {
    id: '3',
    name: 'Mike Johnson', 
    email: 'mike.j@email.com',
    phone: '+1-555-0789',
    resumeUploaded: true,
    interviewCompleted: false,
    score: null,
    summary: null,
    startedAt: '2024-01-16T09:15:00Z',
    completedAt: null,
    currentQuestion: 3,
    chatHistory: [
      {
        id: '1',
        type: 'system',
        message: 'Welcome! Please upload your resume to begin the interview.',
        timestamp: '2024-01-16T09:15:00Z'
      },
      {
        id: '2',
        type: 'user',
        message: 'Resume uploaded successfully',
        timestamp: '2024-01-16T09:15:30Z'
      },
      {
        id: '3',
        type: 'system',
        message: 'Question 1 (Easy - 20s): What is React and what are its main benefits?',
        timestamp: '2024-01-16T09:16:00Z',
        question: {
          number: 1,
          difficulty: 'Easy',
          timeLimit: 20,
          question: 'What is React and what are its main benefits?'
        }
      },
      {
        id: '4',
        type: 'user',
        message: 'React is a library for building UIs with components.',
        timestamp: '2024-01-16T09:16:18Z',
        timeUsed: 18,
        score: 6
      }
    ]
  }
];

export const interviewQuestions = {
  easy: [
    'What is React and what are its main benefits?',
    'Explain the difference between props and state in React.',
    'What is the virtual DOM and why is it useful?',
    'What are React hooks and why were they introduced?'
  ],
  medium: [
    'Explain the React component lifecycle methods.',
    'What is Redux and how does it help with state management?',
    'How would you optimize a React application for performance?',
    'Explain the concept of server-side rendering in React.'
  ],
  hard: [
    'Design a scalable architecture for a large React application.',
    'How would you implement real-time features in a full-stack application?',
    'Explain how you would handle authentication and authorization in a React/Node.js app.',
    'Design a system to handle file uploads and processing in a web application.'
  ]
};

export const currentCandidate = {
  id: 'current',
  name: '',
  email: '',
  phone: '',
  resumeUploaded: false,
  interviewCompleted: false,
  interviewStarted: false,
  score: null,
  summary: null,
  startedAt: null,
  completedAt: null,
  currentQuestion: 0,
  chatHistory: [
    {
      id: '1',
      type: 'system',
      message: 'Welcome to the AI-Powered Interview Assistant! Please upload your resume to begin.',
      timestamp: new Date().toISOString()
    }
  ]
};

// Local storage utilities
export const saveToLocalStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

export const loadFromLocalStorage = (key, defaultValue = null) => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch (error) {
    console.error('Error loading from localStorage:', error);
    return defaultValue;
  }
};