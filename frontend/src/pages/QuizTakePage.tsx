import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Stack,
  CircularProgress,
  Breadcrumbs,
  Link,
  RadioGroup,
  FormControlLabel,
  Radio,
  Alert,
  Chip,
  Divider,
  Paper,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import SendIcon from "@mui/icons-material/Send";
import ReplayIcon from "@mui/icons-material/Replay";
import api from "../api/client";

interface Question {
  id: number;
  quiz_id: number;
  question_type: string;
  question_text: string;
  options: string[];
  correct_answer?: string;
  explanation?: string;
}

interface QuizDetail {
  id: number;
  title: string;
  subject_id: number;
  num_questions: number;
  created_at: string;
  questions: Question[];
}

interface AttemptResult {
  attempt: {
    id: number;
    score: number;
    total: number;
    answers: Record<string, string>;
  };
  quiz: {
    questions: Question[];
  } & QuizDetail;
}

export default function QuizTakePage() {
  const { courseId, subjectId, quizId } = useParams<{
    courseId: string;
    subjectId: string;
    quizId: string;
  }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);

  const fetchQuiz = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/quizzes/${quizId}`);
      setQuiz(res.data);
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    fetchQuiz();
  }, [fetchQuiz]);

  const handleAnswer = (questionId: number, value: string) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: value }));
  };

  const handleSubmit = async () => {
    if (!quiz) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/quizzes/${quizId}/submit`, { answers });
      setResult(res.data);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setResult(null);
    setAnswers({});
  };

  const allAnswered = quiz ? quiz.questions.every((q) => answers[String(q.id)]) : false;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" pt={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (!quiz) {
    return (
      <Box textAlign="center" pt={8}>
        <Typography>Quiz not found</Typography>
      </Box>
    );
  }

  const scorePercent = result ? Math.round((result.attempt.score / result.attempt.total) * 100) : 0;

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate("/courses")}>
          Courses
        </Link>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate(`/courses/${courseId}/subjects`)}>
          Subjects
        </Link>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate(`/courses/${courseId}/subjects/${subjectId}/documents`)}>
          Documents
        </Link>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate(`/courses/${courseId}/subjects/${subjectId}/quizzes`)}>
          Quizzes
        </Link>
        <Typography color="text.primary">{quiz.title}</Typography>
      </Breadcrumbs>

      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(`/courses/${courseId}/subjects/${subjectId}/quizzes`)}
          >
            Back
          </Button>
          <Typography variant="h4">{quiz.title}</Typography>
        </Stack>
        {result && (
          <Button variant="outlined" startIcon={<ReplayIcon />} onClick={handleRetake}>
            Retake
          </Button>
        )}
      </Stack>

      {result && (
        <Paper
          elevation={0}
          sx={{
            p: 3,
            mb: 3,
            borderRadius: 3,
            bgcolor: scorePercent >= 70 ? "success.light" : scorePercent >= 40 ? "warning.light" : "error.light",
            color: scorePercent >= 70 ? "success.dark" : scorePercent >= 40 ? "warning.dark" : "error.dark",
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="center" spacing={2}>
            <Typography variant="h3" fontWeight={700}>
              {result.attempt.score}/{result.attempt.total}
            </Typography>
            <Stack>
              <Typography variant="h5" fontWeight={600}>
                {scorePercent}%
              </Typography>
              <Typography variant="body2">
                {scorePercent >= 70 ? "Great job!" : scorePercent >= 40 ? "Keep studying!" : "Review the material"}
              </Typography>
            </Stack>
          </Stack>
        </Paper>
      )}

      <Stack spacing={3}>
        {(result ? result.quiz.questions : quiz.questions).map((question, index) => {
          const userAnswer = result ? result.attempt.answers[String(question.id)] : answers[String(question.id)];
          const isCorrect = result ? userAnswer === question.correct_answer : undefined;
          const showResult = result !== null;

          return (
            <Card
              key={question.id}
              sx={{
                border: showResult
                  ? `2px solid ${isCorrect ? "#4caf50" : "#f44336"}`
                  : "1px solid transparent",
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" alignItems="flex-start" spacing={2} mb={2}>
                  <Chip
                    label={`${index + 1}`}
                    size="small"
                    color="primary"
                    sx={{ minWidth: 32, fontWeight: 700 }}
                  />
                  <Box flex={1}>
                    <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                      <Typography variant="subtitle1" fontWeight={600}>
                        {question.question_text}
                      </Typography>
                      {showResult && (
                        isCorrect ? (
                          <CheckCircleIcon sx={{ color: "success.main", fontSize: 22 }} />
                        ) : (
                          <CancelIcon sx={{ color: "error.main", fontSize: 22 }} />
                        )
                      )}
                    </Stack>
                    <Chip
                      label={question.question_type === "true_false" ? "True / False" : "Multiple Choice"}
                      size="small"
                      variant="outlined"
                      sx={{ mb: 1.5 }}
                    />
                    <RadioGroup
                      value={userAnswer || ""}
                      onChange={(e) => !showResult && handleAnswer(question.id, e.target.value)}
                    >
                      {question.options.map((option) => {
                        let labelSx = {};
                        if (showResult) {
                          if (option === question.correct_answer) {
                            labelSx = { color: "success.main", fontWeight: 600 };
                          } else if (option === userAnswer && !isCorrect) {
                            labelSx = { color: "error.main", textDecoration: "line-through" };
                          }
                        }
                        return (
                          <FormControlLabel
                            key={option}
                            value={option}
                            control={<Radio disabled={showResult} />}
                            label={<Typography sx={labelSx}>{option}</Typography>}
                          />
                        );
                      })}
                    </RadioGroup>

                    {showResult && question.explanation && (
                      <>
                        <Divider sx={{ my: 1.5 }} />
                        <Alert severity="info" variant="outlined" sx={{ border: "none", p: 0 }}>
                          {question.explanation}
                        </Alert>
                      </>
                    )}
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          );
        })}
      </Stack>

      {!result && (
        <Box textAlign="center" mt={4} mb={4}>
          <Button
            variant="contained"
            size="large"
            startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
            onClick={handleSubmit}
            disabled={!allAnswered || submitting}
            sx={{ px: 6, py: 1.5 }}
          >
            {submitting ? "Submitting..." : `Submit Quiz (${Object.keys(answers).length}/${quiz.questions.length} answered)`}
          </Button>
          {!allAnswered && Object.keys(answers).length > 0 && (
            <Typography variant="body2" color="text.secondary" mt={1}>
              Answer all questions to submit
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}
