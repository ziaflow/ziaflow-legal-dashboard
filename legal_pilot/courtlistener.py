"""Opt-in CourtListener opinion discovery, separate from verified legal answers."""
from dataclasses import dataclass, field
from datetime import date
from http.client import HTTPSConnection, HTTPException, HTTPResponse
import json
import re
from socket import SHUT_RDWR
from threading import Timer

from .qa import ResearchError

_HOST = "mcp.courtlistener.com"
_PROTOCOL = "2025-06-18"
_COURTS = ("ariz", "arizctapp", "ariztaxct")
_FIELDS = ("court_id", "dateFiled", "citation", "absolute_url")
_LIMIT = 5
_MAX_BYTES = 65536
_TIMEOUT = 3
_CITATION = re.compile(r"([1-9][0-9]{0,3}) +(Ariz\.?|P\.?[23]d) +([1-9][0-9]{0,4})", re.I)
_OPINION_PATH = re.compile(r"/opinion/[1-9][0-9]{0,11}/(?:[a-z0-9-]{1,200}/)?", re.I)


def _citation(value: str) -> str | None:
    match = _CITATION.fullmatch(value.strip()) if len(value) <= 32 else None
    if not match:
        return None
    reporter = {"ariz": "Ariz.", "p2d": "P.2d", "p3d": "P.3d"}[match[2].lower().replace(".", "")]
    return f"{match[1]} {reporter} {match[3]}"


@dataclass(frozen=True)
class OpinionLead:
    """Unverified discovery metadata. Consult the primary source before relying on it."""

    citation: str
    court_id: str
    filed_on: date
    discovery_url: str


def _read_rpc(response: HTTPResponse, request_id: int) -> dict:
    content_type = response.headers.get_content_type()
    if content_type == "application/json":
        body = response.read(_MAX_BYTES + 1)
        if len(body) <= _MAX_BYTES:
            return _validate_rpc(json.loads(body), request_id)
    elif content_type == "text/event-stream":
        # Stop as soon as the matching response arrives, even if the stream stays open.
        # Support LF and CRLF, comments, and multi-line SSE data. No reconnect or replay.
        pending = b""
        event = []
        remaining = _MAX_BYTES
        while remaining > 0:
            chunk = response.read1(min(4096, remaining))
            if not chunk:
                break
            remaining -= len(chunk)
            pending += chunk
            while b"\n" in pending:
                line, pending = pending.split(b"\n", 1)
                line = line.removesuffix(b"\r")
                if not line and event:
                    message = json.loads(b"\n".join(event))
                    event.clear()
                    if isinstance(message, dict) and message.get("id") == request_id:
                        return _validate_rpc(message, request_id)
                elif line.startswith(b"data:"):
                    event.append(line[5:].removeprefix(b" "))
    raise ResearchError("CourtListener returned no bounded MCP response")


def _validate_rpc(message, request_id: int) -> dict:
    if (not isinstance(message, dict) or message.get("jsonrpc") != "2.0"
            or type(message.get("id")) is not int or message["id"] != request_id
            or "error" in message or not isinstance(message.get("result"), dict)):
        raise ResearchError("Invalid CourtListener MCP response")
    return message["result"]


def _disconnect(sock):
    try:
        sock.shutdown(SHUT_RDWR)
    except OSError:
        pass


@dataclass(frozen=True)
class CourtListenerDiscovery:
    """Backend-only adapter. An explicit enable flag and injected token are required."""

    enabled: bool = False
    api_token: str | None = field(default=None, repr=False)

    def search_public_citation(self, public_citation: str) -> tuple[OpinionLead, ...]:
        if not self.enabled or not self.api_token or not re.fullmatch(r"[A-Za-z0-9_-]{1,256}", self.api_token):
            raise ResearchError("CourtListener discovery is not configured")
        citation = _citation(public_citation)
        if citation is None:
            raise ValueError("Provide only a public Arizona or Pacific reporter citation")
        try:
            initialized, session = self._post("initialize", {
                "protocolVersion": _PROTOCOL,
                "capabilities": {},
                "clientInfo": {"name": "ziaflow-legal-discovery", "version": "0.1"},
            }, request_id=1)
            capabilities = initialized.get("capabilities")
            if (initialized.get("protocolVersion") != _PROTOCOL or not isinstance(capabilities, dict)
                    or not isinstance(capabilities.get("tools"), dict)):
                raise ResearchError("Unsupported CourtListener MCP protocol or capabilities")
            self._post("notifications/initialized", session=session)
            result, _ = self._post("tools/call", {
                "name": "search",
                "arguments": {
                    "type": "o", "court": list(_COURTS), "citation": citation,
                    "fields": list(_FIELDS), "num_results": _LIMIT,
                },
            }, request_id=2, session=session)
            return _opinion_leads(result, citation)
        except (OSError, HTTPException, ValueError, RecursionError):
            raise ResearchError("CourtListener discovery request failed") from None

    def _post(self, method, params=None, *, request_id=None, session=None):
        payload = {"jsonrpc": "2.0", "method": method}
        if params is not None:
            payload["params"] = params
        if request_id is not None:
            payload["id"] = request_id
        headers = {
            "Authorization": f"Token {self.api_token}",
            "Accept": "application/json, text/event-stream",
            "Content-Type": "application/json",
        }
        if method != "initialize":
            headers["MCP-Protocol-Version"] = _PROTOCOL
        if session:
            headers["Mcp-Session-Id"] = session
        # Direct TLS to one fixed host. http.client never follows redirects or uses proxy settings.
        connection = HTTPSConnection(_HOST, timeout=_TIMEOUT)
        try:
            connection.connect()
            # Bound the whole exchange after connect, including slow-trickling headers or SSE.
            timer = Timer(_TIMEOUT, _disconnect, args=(connection.sock,))
            timer.start()
            try:
                connection.request("POST", "/", json.dumps(payload).encode(), headers)
                with connection.getresponse() as response:
                    if request_id is None and response.status == 202:
                        return None, None
                    if response.status != 200 or request_id is None:
                        raise ResearchError("CourtListener rejected the MCP request")
                    next_session = response.headers.get("Mcp-Session-Id")
                    if next_session and not re.fullmatch(r"[!-~]{1,200}", next_session):
                        raise ResearchError("Invalid CourtListener MCP session")
                    return _read_rpc(response, request_id), next_session
            finally:
                timer.cancel()
        finally:
            connection.close()


def _opinion_leads(result: dict, citation: str) -> tuple[OpinionLead, ...]:
    # CourtListener returns its search dictionary serialized in a single MCP TextContent block.
    content = result.get("content")
    if (result.get("isError") or not isinstance(content, list) or len(content) != 1
            or not isinstance(content[0], dict) or content[0].get("type") != "text"
            or not isinstance(content[0].get("text"), str)):
        raise ResearchError("Unexpected CourtListener search result")
    data = json.loads(content[0]["text"])
    rows = data.get("results") if isinstance(data, dict) and "error" not in data else None
    if not isinstance(rows, list) or len(rows) > _LIMIT:
        raise ResearchError("Unexpected CourtListener opinion results")
    leads = []
    for row in rows:
        if not isinstance(row, dict):
            raise ResearchError("Invalid CourtListener opinion result")
        court, filed, citations, path = (row.get(key) for key in _FIELDS)
        if (court not in _COURTS or not isinstance(path, str) or not _OPINION_PATH.fullmatch(path)
                or not isinstance(citations, list) or not any(
                    isinstance(value, str) and _citation(value) == citation for value in citations
                ) or not isinstance(filed, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", filed)):
            continue
        leads.append(OpinionLead(citation, court, date.fromisoformat(filed), "https://www.courtlistener.com" + path))
    return tuple(leads)
