from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from app.models.course import Course
from app.models.subject import Subject
from app.models.document import Document
from app.models.quiz import Quiz, Question, QuizAttempt
from app.schemas.quiz import (
    QuizGenerateRequest,
    QuizResponse,
    QuizDetailResponse,
    QuizWithAnswersResponse,
    QuestionResponse,
    QuestionWithAnswerResponse,
    QuizSubmitRequest,
    QuizAttemptResponse,
    QuizResultResponse,
)
from app.utils.extract import extract_text_from_file
from app.utils.openai_client import generate_quiz_questions

router = APIRouter()


def _verify_subject_ownership(db: Session, subject_id: int, user_id: int) -> Subject:
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    course = db.query(Course).filter(Course.id == subject.course_id, Course.user_id == user_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    return subject


@router.post("/generate", response_model=QuizResponse, status_code=status.HTTP_201_CREATED)
def generate_quiz(
    body: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    subject = _verify_subject_ownership(db, body.subject_id, current_user.id)

    docs = db.query(Document).filter(Document.subject_id == body.subject_id).all()
    if not docs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No documents found for this subject. Upload documents first.",
        )

    all_text = []
    for doc in docs:
        text = extract_text_from_file(doc.file_path)
        if text.strip():
            all_text.append(f"--- {doc.original_filename} ---\n{text}")

    combined_text = "\n\n".join(all_text)
    if not combined_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract text from any documents.",
        )

    try:
        questions_data = generate_quiz_questions(combined_text, body.num_questions)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate quiz: {type(e).__name__}: {e}",
        )

    if not questions_data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No valid questions were generated. Please try again.",
        )

    quiz = Quiz(
        title=f"{subject.name} Quiz",
        subject_id=body.subject_id,
        user_id=current_user.id,
        num_questions=len(questions_data),
    )
    db.add(quiz)
    db.flush()

    for q_data in questions_data:
        question = Question(
            quiz_id=quiz.id,
            question_type=q_data["question_type"],
            question_text=q_data["question_text"],
            options=q_data["options"],
            correct_answer=q_data["correct_answer"],
            explanation=q_data.get("explanation", ""),
        )
        db.add(question)

    db.commit()
    db.refresh(quiz)
    return quiz


@router.get("/", response_model=list[QuizResponse])
def list_quizzes(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_subject_ownership(db, subject_id, current_user.id)
    quizzes = db.query(Quiz).filter(
        Quiz.subject_id == subject_id,
        Quiz.user_id == current_user.id,
    ).order_by(Quiz.created_at.desc()).all()
    return quizzes


@router.get("/{quiz_id}", response_model=QuizDetailResponse)
def get_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    questions = [
        QuestionResponse(
            id=q.id,
            quiz_id=q.quiz_id,
            question_type=q.question_type,
            question_text=q.question_text,
            options=q.options,
            explanation="",
        )
        for q in quiz.questions
    ]

    return QuizDetailResponse(
        id=quiz.id,
        title=quiz.title,
        subject_id=quiz.subject_id,
        user_id=quiz.user_id,
        num_questions=quiz.num_questions,
        created_at=quiz.created_at,
        questions=questions,
    )


@router.post("/{quiz_id}/submit", response_model=QuizResultResponse)
def submit_quiz(
    quiz_id: int,
    body: QuizSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    score = 0
    total = len(quiz.questions)
    for question in quiz.questions:
        user_answer = body.answers.get(str(question.id))
        if user_answer == question.correct_answer:
            score += 1

    attempt = QuizAttempt(
        quiz_id=quiz_id,
        user_id=current_user.id,
        score=score,
        total=total,
        answers=body.answers,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    questions_with_answers = [
        QuestionWithAnswerResponse(
            id=q.id,
            quiz_id=q.quiz_id,
            question_type=q.question_type,
            question_text=q.question_text,
            options=q.options,
            correct_answer=q.correct_answer,
            explanation=q.explanation or "",
        )
        for q in quiz.questions
    ]

    return QuizResultResponse(
        attempt=QuizAttemptResponse(
            id=attempt.id,
            quiz_id=attempt.quiz_id,
            user_id=attempt.user_id,
            score=attempt.score,
            total=attempt.total,
            answers=attempt.answers,
            completed_at=attempt.completed_at,
        ),
        quiz=QuizWithAnswersResponse(
            id=quiz.id,
            title=quiz.title,
            subject_id=quiz.subject_id,
            user_id=quiz.user_id,
            num_questions=quiz.num_questions,
            created_at=quiz.created_at,
            questions=questions_with_answers,
        ),
    )


@router.get("/{quiz_id}/attempts", response_model=list[QuizAttemptResponse])
def list_attempts(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")

    attempts = db.query(QuizAttempt).filter(
        QuizAttempt.quiz_id == quiz_id,
        QuizAttempt.user_id == current_user.id,
    ).order_by(QuizAttempt.completed_at.desc()).all()
    return attempts


@router.delete("/{quiz_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == current_user.id).first()
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found")
    db.delete(quiz)
    db.commit()
