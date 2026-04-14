import json

from openai import OpenAI, APIError, RateLimitError, AuthenticationError

from app.config import settings

SYSTEM_PROMPT = """You are an expert educator creating quiz questions from study material.
Generate questions that test understanding, not just memorization.
Return ONLY valid JSON with no markdown formatting, no code fences, no extra text.

The JSON must be an array of question objects with this exact structure:
[
  {
    "question_type": "multiple_choice" or "true_false",
    "question_text": "The question",
    "options": ["A", "B", "C", "D"] or ["True", "False"],
    "correct_answer": "The correct option exactly as it appears in options",
    "explanation": "Brief explanation of why this is correct"
  }
]

Rules:
- Mix multiple_choice and true_false questions (roughly 70% multiple choice, 30% true/false)
- Multiple choice questions must have exactly 4 options
- True/false questions must have exactly ["True", "False"] as options
- correct_answer must exactly match one of the options
- Keep questions clear and unambiguous
- Base all questions strictly on the provided material"""


def generate_quiz_questions(text: str, num_questions: int = 10) -> list[dict]:
    if not settings.OPENAI_API_KEY:
        raise ValueError("OPENAI_API_KEY is not configured")

    max_chars = 60000
    if len(text) > max_chars:
        text = text[:max_chars]

    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    try:
        response = _call_openai(client, text, num_questions)
    except AuthenticationError:
        raise ValueError("Invalid OpenAI API key. Check your OPENAI_API_KEY setting.")
    except RateLimitError as e:
        if "insufficient_quota" in str(e):
            raise ValueError("OpenAI API quota exceeded. Add credits at https://platform.openai.com/settings/organization/billing")
        raise ValueError("OpenAI rate limit reached. Please wait a moment and try again.")
    except APIError as e:
        raise ValueError(f"OpenAI API error: {e.message}")

    content = response.choices[0].message.content.strip()

    if content.startswith("```"):
        lines = content.split("\n")
        lines = [l for l in lines if not l.startswith("```")]
        content = "\n".join(lines)

    questions = json.loads(content)

    validated = []
    for q in questions:
        if (
            q.get("question_type") in ("multiple_choice", "true_false")
            and q.get("question_text")
            and isinstance(q.get("options"), list)
            and len(q["options"]) >= 2
            and q.get("correct_answer") in q["options"]
        ):
            validated.append(q)

    return validated


def _call_openai(client: OpenAI, text: str, num_questions: int):
    return client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Generate exactly {num_questions} quiz questions from the following study material:\n\n{text}",
            },
        ],
        temperature=0.7,
        max_tokens=4000,
    )
