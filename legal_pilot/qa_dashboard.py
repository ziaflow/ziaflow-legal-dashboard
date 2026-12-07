"""Read one bounded local dashboard request on stdin."""
from datetime import date
import sys
from typing import Annotated

from pydantic import StringConstraints, ValidationError

from .authority import Record
from .qa import Reply, answer


class Question(Record):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    as_of: date | None = None


def answer_request(body: bytes) -> Reply:
    try:
        request = Question.model_validate_json(body)
    except ValidationError:
        return Reply(status="clarify", message="Enter a short question and, if provided, a valid as-of date.")
    return answer(request.question, as_of=request.as_of)


def main():
    print(answer_request(sys.stdin.buffer.read(4097)).model_dump_json())


if __name__ == "__main__":
    main()
