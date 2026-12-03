import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware.js';
import {
  getCurriculumHierarchy,
  getLessonResources,
  submitQuizAttempt,
  saveVideoProgress,
  uploadLearningFile,
  createRecording,
  updateRecording,
  deleteRecording,
  createTutorial,
  updateTutorial,
  deleteTutorial,
  createNote,
  updateNote,
  deleteNote,
  createYouTubeRec,
  updateYouTubeRec,
  deleteYouTubeRec,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  getQuizSubmissions,
  gradeAssessmentAttempt,
  getStudentQuizzes,
  startQuizAttempt
} from '../controllers/learningController.js';

const router = Router();

// Student & Teacher Learning Endpoints
router.get('/curriculum', authenticateToken, getCurriculumHierarchy);
router.get('/student-quizzes', authenticateToken, getStudentQuizzes);
router.get('/resources/:topicId/:lessonIndex', authenticateToken, getLessonResources);
router.post('/quiz/:quizId/start', authenticateToken, startQuizAttempt);
router.post('/quiz/:quizId/submit', authenticateToken, submitQuizAttempt);
router.post('/youtube/:recId/progress', authenticateToken, saveVideoProgress);
router.post('/upload', authenticateToken, uploadLearningFile);

// Admin & Teacher Content Management
router.post('/recordings', authenticateToken, createRecording);
router.put('/recordings/:id', authenticateToken, updateRecording);
router.delete('/recordings/:id', authenticateToken, deleteRecording);

router.post('/tutorials', authenticateToken, createTutorial);
router.put('/tutorials/:id', authenticateToken, updateTutorial);
router.delete('/tutorials/:id', authenticateToken, deleteTutorial);

router.post('/notes', authenticateToken, createNote);
router.put('/notes/:id', authenticateToken, updateNote);
router.delete('/notes/:id', authenticateToken, deleteNote);

router.post('/youtube', authenticateToken, createYouTubeRec);
router.put('/youtube/:id', authenticateToken, updateYouTubeRec);
router.delete('/youtube/:id', authenticateToken, deleteYouTubeRec);

router.post('/quizzes', authenticateToken, createQuiz);
router.put('/quizzes/:id', authenticateToken, updateQuiz);
router.delete('/quizzes/:id', authenticateToken, deleteQuiz);
router.get('/quizzes/:quizId/submissions', authenticateToken, getQuizSubmissions);
router.put('/attempts/:attemptId/grade', authenticateToken, gradeAssessmentAttempt);

export default router;
