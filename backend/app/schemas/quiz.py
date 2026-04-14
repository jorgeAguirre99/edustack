from datetime import datetime
from pydantic import BaseModel


class QuizGenerateRequest(BaseModel):
    subject_id: int
    num_questions: int = 10


class QuestionResponse(BaseModel):
    id: int
    quiz_id: int
    question_type: str
    question_text: str
    options: list[str]
    explanation: str = ""

    model_config = {"from_attributes": True}


class QuestionWithAnswerResponse(QuestionResponse):
    correct_answer: str


class QuizResponse(BaseModel):
    id: int
    title: str
    subject_id: int
    user_id: int
    num_questions: int
    created_at: datetime

    model_config = {"from_attributes": True}


class QuizDetailResponse(QuizResponse):
    questions: list[QuestionResponse]


class QuizWithAnswersResponse(QuizResponse):
    questions: list[QuestionWithAnswerResponse]


class QuizSubmitRequest(BaseModel):
    answers: dict[str, str]  # {question_id: selected_answer}


class QuizAttemptResponse(BaseModel):
    id: int
    quiz_id: int
    user_id: int
    score: int
    total: int
    answers: dict[str, str]
    completed_at: datetime

    model_config = {"from_attributes": True}


class QuizResultResponse(BaseModel):
    attempt: QuizAttemptResponse
    quiz: QuizWithAnswersResponse
