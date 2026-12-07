"""WSGI entry point for the protected, historical Q&A deployment."""
from json import dumps

from legal_pilot.qa_dashboard import answer_request

MAX_BYTES = 4096


def app(environ, start_response):
    headers = [
        ("Content-Type", "application/json; charset=utf-8"),
        ("Cache-Control", "no-store"),
        ("X-Content-Type-Options", "nosniff"),
    ]

    def respond(status, payload):
        start_response(status, headers)
        return [payload.encode("utf-8")]

    def error(status, message):
        return respond(status, dumps({"error": message}))

    if environ["REQUEST_METHOD"] != "POST":
        headers.append(("Allow", "POST"))
        return error("405 Method Not Allowed", "Use POST for questions.")
    if environ.get("HTTP_SEC_FETCH_SITE") not in (None, "same-origin"):
        return error("403 Forbidden", "Use the same origin as the Q&A page.")
    origin = environ.get("HTTP_ORIGIN")
    if origin and origin != f"https://{environ.get('HTTP_HOST', '')}":
        return error("403 Forbidden", "Use the same origin as the Q&A page.")
    if environ.get("CONTENT_TYPE", "").split(";", 1)[0].strip().lower() != "application/json":
        return error("415 Unsupported Media Type", "Expected a JSON question.")
    try:
        length = int(environ.get("CONTENT_LENGTH", ""))
    except ValueError:
        length = 0
    if not 1 <= length <= MAX_BYTES:
        return error("413 Content Too Large", "Question request is too large or missing a length.")
    body = environ["wsgi.input"].read(length)
    if len(body) != length:
        return error("400 Bad Request", "Incomplete question request.")
    return respond("200 OK", answer_request(body).model_dump_json())
