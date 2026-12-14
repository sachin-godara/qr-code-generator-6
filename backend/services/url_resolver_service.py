import http.client
import ipaddress
import socket
import ssl
import urllib.parse
from typing import Any, Dict, List, Optional, Tuple

MAX_REDIRECT_HOPS = 5
RESOLVE_TIMEOUT_SECONDS = 5.0
USER_AGENT = "GenerateCustomQR-LinkCheck/1.0"
_CGNAT_NET = ipaddress.ip_network("100.64.0.0/10")


def _is_public_ip(raw_ip: str) -> bool:
    """Returns True only if the parsed IP address is globally routable (excludes loopback, RFC1918, link-local, CGNAT, and mapped v4)."""
    cleaned = raw_ip.split("%", 1)[0]
    ip = ipaddress.ip_address(cleaned)
    mapped = getattr(ip, "ipv4_mapped", None)
    if mapped is not None and not _is_public_ip(str(mapped)):
        return False
    if isinstance(ip, ipaddress.IPv4Address) and ip in _CGNAT_NET:
        return False
    return not (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
        or not ip.is_global
    )


def resolve_and_validate_url(raw_url: str) -> Tuple[str, str, str, int]:
    """
    Validates scheme, credentials, and hostname against SSRF constraints, resolves DNS once,
    checks every returned IP is globally routable, and returns `(normalized_url, pinned_ip, orig_host, port)`.
    """
    parsed = urllib.parse.urlsplit(raw_url.strip())
    scheme = parsed.scheme.lower()
    if scheme not in ("http", "https"):
        raise ValueError("Only http and https URLs are supported.")

    if parsed.username or parsed.password:
        raise ValueError("URLs containing embedded credentials cannot be inspected.")

    hostname = parsed.hostname
    if not hostname:
        raise ValueError("Invalid destination hostname.")

    lower_host = hostname.lower().rstrip(".")
    if (
        lower_host in {"localhost", "localhost.localdomain", "metadata.google.internal"}
        or lower_host.endswith(".localhost")
        or lower_host.endswith(".internal")
    ):
        raise ValueError("Blocked non-public internal hostname.")

    port = parsed.port or (443 if scheme == "https" else 80)

    # Raw IP literal check
    try:
        ipaddress.ip_address(hostname.split("%", 1)[0])
        is_ip_literal = True
    except ValueError:
        is_ip_literal = False

    if is_ip_literal:
        if not _is_public_ip(hostname):
            raise ValueError("Blocked non-public IP address.")
        return parsed.geturl(), hostname, hostname, port

    try:
        addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as dns_err:
        raise ValueError(f"Could not resolve destination host: {hostname}") from dns_err

    if not addr_info:
        raise ValueError(f"No network addresses resolved for host: {hostname}")

    pinned_ip: Optional[str] = None
    for entry in addr_info:
        ip_str = entry[4][0]
        if not _is_public_ip(ip_str):
            raise ValueError("Blocked destination resolving to private or restricted IP.")
        if pinned_ip is None:
            pinned_ip = ip_str

    assert pinned_ip is not None
    return parsed.geturl(), pinned_ip, hostname, port


def validate_public_url(raw_url: str) -> str:
    """Backward-compatible wrapper returning normalized public URL or raising ValueError."""
    normalized, _pinned_ip, _orig_host, _port = resolve_and_validate_url(raw_url)
    return normalized


class _PinnedHTTPConnection(http.client.HTTPConnection):
    """HTTPConnection opening its TCP socket directly to a pre-validated pinned IP."""

    def __init__(self, pinned_ip: str, orig_host: str, port: int, timeout: float):
        super().__init__(orig_host, port=port, timeout=timeout)
        self._pinned_ip = pinned_ip

    def connect(self) -> None:
        self.sock = socket.create_connection((self._pinned_ip, self.port), self.timeout, self.source_address)


class _PinnedHTTPSConnection(http.client.HTTPSConnection):
    """HTTPSConnection connecting to a pinned IP while preserving TLS SNI & cert verification against orig_host."""

    def __init__(
        self,
        pinned_ip: str,
        orig_host: str,
        port: int,
        timeout: float,
        context: Optional[ssl.SSLContext] = None,
    ):
        ctx = context or ssl.create_default_context()
        super().__init__(orig_host, port=port, timeout=timeout, context=ctx)
        self._pinned_ip = pinned_ip
        self._orig_host = orig_host

    def connect(self) -> None:
        raw_sock = socket.create_connection((self._pinned_ip, self.port), self.timeout, self.source_address)
        try:
            self.sock = self._context.wrap_socket(raw_sock, server_hostname=self._orig_host)
        except Exception:
            raw_sock.close()
            raise


def _format_host_header(orig_host: str, port: int, scheme: str) -> str:
    formatted_host = f"[{orig_host}]" if ":" in orig_host else orig_host
    default_port = 443 if scheme == "https" else 80
    return formatted_host if port == default_port else f"{formatted_host}:{port}"


def _fetch_single_hop(
    target_url: str,
    pinned_ip: str,
    orig_host: str,
    port: int,
    method: str,
) -> Tuple[int, Optional[str]]:
    parsed = urllib.parse.urlsplit(target_url)
    scheme = parsed.scheme.lower()
    path = parsed.path or "/"
    if parsed.query:
        path = f"{path}?{parsed.query}"

    headers = {
        "Host": _format_host_header(orig_host, port, scheme),
        "User-Agent": USER_AGENT,
        "Connection": "close",
    }
    if method == "GET":
        headers["Range"] = "bytes=0-0"

    conn = (
        _PinnedHTTPSConnection(pinned_ip, orig_host, port, RESOLVE_TIMEOUT_SECONDS)
        if scheme == "https"
        else _PinnedHTTPConnection(pinned_ip, orig_host, port, RESOLVE_TIMEOUT_SECONDS)
    )
    try:
        conn.request(method, path, headers=headers)
        resp = conn.getresponse()
        location = resp.getheader("Location")
        return resp.status, location
    finally:
        conn.close()


def resolve_short_url(raw_url: str) -> Dict[str, Any]:
    """
    Follows HTTP redirects manually hop-by-hop without auto-redirects, validating and pinning
    the destination IP before every TCP/TLS socket connection (SSRF + DNS rebinding safe).
    """
    current_url, pinned_ip, orig_host, port = resolve_and_validate_url(raw_url)
    hops: List[str] = [current_url]
    redirect_count = 0

    while True:
        status, location = _fetch_single_hop(current_url, pinned_ip, orig_host, port, "HEAD")
        if status in (405, 501):
            status, location = _fetch_single_hop(current_url, pinned_ip, orig_host, port, "GET")

        if 300 <= status < 400 and location:
            if redirect_count >= MAX_REDIRECT_HOPS:
                raise ValueError(f"Too many redirects (exceeded {MAX_REDIRECT_HOPS} hops).")
            next_abs = urllib.parse.urljoin(current_url, location)
            next_url, next_ip, next_host, next_port = resolve_and_validate_url(next_abs)
            if not hops or hops[-1] != next_url:
                hops.append(next_url)
            current_url, pinned_ip, orig_host, port = next_url, next_ip, next_host, next_port
            redirect_count += 1
            continue

        break

    return {
        "final_url": current_url,
        "hops": hops,
        "hop_count": max(0, len(hops) - 1),
    }
