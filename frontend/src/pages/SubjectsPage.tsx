import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  CircularProgress,
  Breadcrumbs,
  Link,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import api from "../api/client";
import SubjectCard from "../components/SubjectCard";

interface Subject {
  id: number;
  name: string;
  description: string;
  course_id: number;
  document_count: number;
  created_at: string;
}

interface Course {
  id: number;
  name: string;
}

export default function SubjectsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, subjectsRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/subjects/?course_id=${courseId}`),
      ]);
      setCourse(courseRes.data);
      setSubjects(subjectsRes.data);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateDialog = () => {
    setEditingSubject(null);
    setName("");
    setDescription("");
    setDialogOpen(true);
  };

  const openEditDialog = (subject: Subject) => {
    setEditingSubject(subject);
    setName(subject.name);
    setDescription(subject.description);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (editingSubject) {
      await api.put(`/subjects/${editingSubject.id}`, { name, description });
    } else {
      await api.post("/subjects/", { name, description, course_id: Number(courseId) });
    }
    setDialogOpen(false);
    fetchData();
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/subjects/${id}`);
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
        <Link
          underline="hover"
          color="inherit"
          sx={{ cursor: "pointer" }}
          onClick={() => navigate("/courses")}
        >
          Courses
        </Link>
        <Typography color="text.primary">{course?.name}</Typography>
      </Breadcrumbs>

      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Button
            size="small"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate("/courses")}
          >
            Back
          </Button>
          <Typography variant="h4">Subjects</Typography>
        </Stack>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateDialog}>
          New Subject
        </Button>
      </Stack>

      {subjects.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No subjects yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Add subjects to organize your documents
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={openCreateDialog}>
            Add Subject
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {subjects.map((subject) => (
            <Grid key={subject.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <SubjectCard
                subject={subject}
                courseId={Number(courseId)}
                onEdit={() => openEditDialog(subject)}
                onDelete={() => handleDelete(subject.id)}
              />
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingSubject ? "Edit Subject" : "New Subject"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Subject Name"
              fullWidth
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!name.trim()}>
            {editingSubject ? "Save" : "Create"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
