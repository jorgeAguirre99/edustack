import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  IconButton,
  Stack,
  Chip,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import TopicIcon from "@mui/icons-material/Topic";

interface Subject {
  id: number;
  name: string;
  description: string;
  course_id: number;
  document_count: number;
  created_at: string;
}

interface Props {
  subject: Subject;
  courseId: number;
  onEdit: () => void;
  onDelete: () => void;
}

export default function SubjectCard({ subject, courseId, onEdit, onDelete }: Props) {
  const navigate = useNavigate();

  return (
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
      <CardContent
        sx={{ flexGrow: 1, cursor: "pointer" }}
        onClick={() =>
          navigate(`/courses/${courseId}/subjects/${subject.id}/documents`)
        }
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
          <TopicIcon sx={{ color: "secondary.main", fontSize: 32 }} />
          <Chip
            label={`${subject.document_count} doc${subject.document_count !== 1 ? "s" : ""}`}
            size="small"
            color="secondary"
            variant="outlined"
          />
        </Stack>
        <Typography variant="h6" gutterBottom>
          {subject.name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}>
          {subject.description || "No description"}
        </Typography>
      </CardContent>
      <CardActions sx={{ justifyContent: "space-between", px: 2, pb: 1.5 }}>
        <Button
          size="small"
          onClick={() =>
            navigate(`/courses/${courseId}/subjects/${subject.id}/documents`)
          }
        >
          View Documents
        </Button>
        <Stack direction="row" spacing={0.5}>
          <IconButton size="small" onClick={onEdit} title="Edit">
            <EditIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" color="error" onClick={onDelete} title="Delete">
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Stack>
      </CardActions>
    </Card>
  );
}
