"""Optional MCP Streamable HTTP, JSON-response subset, for approved evidence servers."""
from dataclasses import dataclass
from http.client import HTTPException
import json
import re
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

from pydantic import TypeAdapter

from .qa import Evidence, Lookup, ResearchError

_PROTOCOL = "2025-06-18"
_MAX_BYTES = 65536
_EVIDENCE = TypeAdapter(tuple[Evidence, ...])


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


@dataclass(frozen=True)
class ReadOnlyMCP:
    endpoint: str
    approved_endpoints: frozenset[str]
    synthetic_loopback: bool = False

    def __post_init__(self):
        target = urlsplit(self.endpoint)
        is_loopback = self.synthetic_loopback and target.scheme == "http" and target.hostname == "127.0.0.1"
        if (self.endpoint not in self.approved_endpoints or not target.hostname
                or not (target.scheme == "https" or is_loopback)
                or target.username or target.password or target.fragment or target.query):
            raise ValueError("Configure an exact approved HTTPS research endpoint")

    def _post(self, method, params=None, *, request_id=None, session=None):
        payload = {"jsonrpc": "2.0", "method": method}
        if params is not None:
            payload["params"] = params
        if request_id is not None:
            payload["id"] = request_id
        headers = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
        if method != "initialize":
            headers["MCP-Protocol-Version"] = _PROTOCOL
        if session:
            headers["Mcp-Session-Id"] = session
        request = Request(self.endpoint, data=json.dumps(payload).encode(), headers=headers)
        # Exact endpoint only, with redirects and implicit proxy configuration disabled.
        opener = build_opener(NoRedirect(), ProxyHandler({}))
        with opener.open(request, timeout=3) as response:
            if request_id is None and response.status == 202:
                return None, None
            if response.status != 200 or response.headers.get_content_type() != "application/json":
                raise ResearchError("Expected an MCP JSON response")
            body = response.read(_MAX_BYTES + 1)
            if len(body) > _MAX_BYTES:
                raise ResearchError("MCP response exceeded the evidence size limit")
            result = json.loads(body)
            if (not isinstance(result, dict) or result.get("jsonrpc") != "2.0"
                    or result.get("id") != request_id or "error" in result
                    or not isinstance(result.get("result"), dict)):
                raise ResearchError("Invalid MCP response envelope")
            session = response.headers.get("Mcp-Session-Id")
            if session and not re.fullmatch(r"[!-~]{1,200}", session):
                raise ResearchError("Invalid MCP session identifier")
            return result["result"], session

    def __call__(self, query: Lookup) -> tuple[Evidence, ...]:
        try:
            initialized, session = self._post("initialize", {
                "protocolVersion": _PROTOCOL,
                "capabilities": {},
                "clientInfo": {"name": "ziaflow-legal-qa", "version": "0.1"},
            }, request_id=1)
            capabilities = initialized.get("capabilities")
            if (initialized.get("protocolVersion") != _PROTOCOL or not isinstance(capabilities, dict)
                    or not isinstance(capabilities.get("tools"), dict)):
                raise ResearchError("Unsupported MCP protocol or tools capability")
            self._post("notifications/initialized", session=session)
            result, _ = self._post("tools/call", {
                "name": "lookup_authority",
                "arguments": {
                    "citation": query.citation,
                    "jurisdiction": query.jurisdiction,
                    "as_of": query.as_of.isoformat(),
                },
            }, request_id=2, session=session)
            structured = result.get("structuredContent")
            if result.get("isError") or not isinstance(structured, dict) or "evidence" not in structured:
                raise ResearchError("The research tool returned no structured evidence")
            return _EVIDENCE.validate_python(structured["evidence"])
        except (HTTPException, OSError, ValueError) as exc:
            raise ResearchError("The configured MCP request failed") from exc
