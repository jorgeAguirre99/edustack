import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Stack,
  CircularProgress,
  Breadcrumbs,
  Link,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Chip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import QuizIcon from "@mui/icons-material/Quiz";
import DeleteIcon from "@mui/icons-material/Delete";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import api from "../api/client";

interface Quiz {
  id: number;
  title: string;
  subject_id: number;
  num_questions: number;
  created_at: string;
}

interface Attempt {
  id: number;
  score: number;
  total: number;
  completed_at: string;
}

interface Subject {
  id: number;
  name: string;
  course_id: number;
}

interface Course {
  id: number;
  name: string;
}

export default function QuizListPage() {
  const { courseId, subjectId } = useParams<{ courseId: string; subjectId: string }>();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [bestScores, setBestScores] = useState<Record<number, Attempt>>({});
  const [subject, setSubject] = useState<Subject | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [numQuestions, setNumQuestions] = useState(10);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, subjectRes, quizzesRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/subjects/${subjectId}`),
        api.get(`/quizzes/?subject_id=${subjectId}`),
      ]);
      setCourse(courseRes.data);
      setSubject(subjectRes.data);
      setQuizzes(quizzesRes.data);

      const scores: Record<number, Attempt> = {};
      for (const quiz of quizzesRes.data) {
        try {
          const attRes = await api.get(`/quizzes/${quiz.id}/attempts`);
          if (attRes.data.length > 0) {
            const best = attRes.data.reduce((a: Attempt, b: Attempt) =>
              a.score / a.total > b.score / b.total ? a : b
            );
            scores[quiz.id] = best;
          }
        } catch {
          // ignore
        }
      }
      setBestScores(scores);
    } finally {
      setLoading(false);
    }
  }, [courseId, subjectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError("");
    try {
      await api.post("/quizzes/generate", {
        subject_id: Number(subjectId),
        num_questions: numQuestions,
      });
      setDialogOpen(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to generate quiz");
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (quizId: number) => {
    await api.delete(`/quizzes/${quizId}`);
    fetchData();
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" pt={8}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate("/courses")}>
          Courses
        </Link>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate(`/courses/${courseId}/subjects`)}>
          {course?.name}
        </Link>
        <Link underline="hover" color="inherit" sx={{ cursor: "pointer" }} onClick={() => navigate(`/courses/${courseId}/subjects/${subjectId}/documents`)}>
          {subject?.name}
        </Link>
        <Typography color="text.primary">Quizzes</Typography>
      </Breadcrumbs>

      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(`/courses/${courseId}/subjects/${subjectId}/documents`)}
          >
            Back
          </Button>
          <Typography variant="h4">Quizzes</Typography>
        </Stack>
        <Button
          variant="contained"
          startIcon={<AutoAwesomeIcon />}
          onClick={() => setDialogOpen(true)}
        >
          Generate Quiz
        </Button>
      </Stack>

      {quizzes.length === 0 ? (
        <Box textAlign="center" py={8}>
          <QuizIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No quizzes yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Generate a quiz from your uploaded documents using AI
          </Typography>
          <Button variant="outlined" startIcon={<AutoAwesomeIcon />} onClick={() => setDialogOpen(true)}>
            Generate Quiz
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {quizzes.map((quiz) => {
            const best = bestScores[quiz.id];
            return (
              <Grid key={quiz.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    transition: "transform 0.2s, box-shadow 0.2s",
                    "&:hover": {
                      transform: "translateY(-4px)",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                      <QuizIcon sx={{ color: "primary.main", fontSize: 32 }} />
                      <Chip
                        label={`${quiz.num_questions} Q`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    </Stack>
                    <Typography variant="h6" gutterBottom>
                      {quiz.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {new Date(quiz.created_at).toLocaleDateString()}
                    </Typography>
                    {best && (
                      <Stack direction="row" alignItems="center" spacing={0.5} mt={1}>
                        <EmojiEventsIcon sx={{ fontSize: 18, color: "secondary.main" }} />
                        <Typography variant="body2" color="secondary.main" fontWeight={600}>
                          Best: {best.score}/{best.total} ({Math.round((best.score / best.total) * 100)}%)
                        </Typography>
                      </Stack>
                    )}
                  </CardContent>
                  <CardActions sx={{ justifyContent: "space-between", px: 2, pb: 1.5 }}>
                    <Button
                      size="small"
                      startIcon={<PlayArrowIcon />}
                      onClick={() => navigate(`/courses/${courseId}/subjects/${subjectId}/quizzes/${quiz.id}`)}
                    >
                      Take Quiz
                    </Button>
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => handleDelete(quiz.id)}
                    >
                      Delete
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      <Dialog open={dialogOpen} onClose={() => !generating && setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Generate Quiz with AI</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            AI will read your uploaded documents and create a mix of multiple-choice and true/false questions.
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            label="Number of Questions"
            type="number"
            fullWidth
            value={numQuestions}
            onChange={(e) => setNumQuestions(Math.max(1, Math.min(30, Number(e.target.value))))}
            inputProps={{ min: 1, max: 30 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)} disabled={generating}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={generating}
            startIcon={generating ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeIcon />}
          >
            {generating ? "Generating..." : "Generate"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
