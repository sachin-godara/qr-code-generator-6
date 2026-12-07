import ipaddress
import socket
import urllib.error
import urllib.parse
import urllib.request
from typing import List, Dict, Any


MAX_REDIRECT_HOPS = 5
RESOLVE_TIMEOUT_SECONDS = 5.0
USER_AGENT = "GenerateCustomQR-LinkCheck/1.0"


def _is_public_ip(raw_ip: str) -> bool:
    """Returns True only if the parsed IP address is globally routable."""
    cleaned = raw_ip.split("%", 1)[0]
    ip = ipaddress.ip_address(cleaned)
    mapped = getattr(ip, "ipv4_mapped", None)
    if mapped is not None and not _is_public_ip(str(mapped)):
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


def validate_public_url(raw_url: str) -> str:
    """
    Validates that a URL uses HTTP/HTTPS, contains no embedded credentials,
    and resolves exclusively to public globally routable IP addresses (SSRF guard).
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

    # Block raw IP strings directly before DNS resolution if non-public
    try:
        if not _is_public_ip(hostname):
            raise ValueError("Blocked non-public IP address.")
    except ValueError as exc:
        if "Blocked non-public" in str(exc):
            raise
        # Hostname is a domain name; resolve via DNS
        port = parsed.port or (443 if scheme == "https" else 80)
        try:
            addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
        except socket.gaierror as dns_err:
            raise ValueError(f"Could not resolve destination host: {hostname}") from dns_err

        if not addr_info:
            raise ValueError(f"No network addresses resolved for host: {hostname}")

        for entry in addr_info:
            ip_str = entry[4][0]
            if not _is_public_ip(ip_str):
                raise ValueError("Blocked destination resolving to private or restricted IP.")

    return parsed.geturl()


class _SSRFGuardedRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Validates every redirect target against SSRF constraints and caps hop count."""

    def __init__(self, hops: List[str], max_hops: int = MAX_REDIRECT_HOPS):
        super().__init__()
        self.hops = hops
        self.max_hops = max_hops

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if len(self.hops) >= self.max_hops:
            raise ValueError(f"Too many redirects (exceeded {self.max_hops} hops).")

        absolute_next = urllib.parse.urljoin(req.full_url, newurl)
        validated_next = validate_public_url(absolute_next)
        if not self.hops or self.hops[-1] != validated_next:
            self.hops.append(validated_next)
        return super().redirect_request(req, fp, code, msg, headers, validated_next)


def resolve_short_url(raw_url: str) -> Dict[str, Any]:
    """
    Safely follows HTTP redirects via HEAD (falling back to header-only GET on 405/501)
    with strict SSRF checks on the initial host and every redirect hop.
    """
    initial_url = validate_public_url(raw_url)
    hops: List[str] = [initial_url]
    opener = urllib.request.build_opener(_SSRFGuardedRedirectHandler(hops))

    def _perform(method: str) -> str:
        headers = {"User-Agent": USER_AGENT}
        if method == "GET":
            headers["Range"] = "bytes=0-0"
        request = urllib.request.Request(initial_url, method=method, headers=headers)
        with opener.open(request, timeout=RESOLVE_TIMEOUT_SECONDS) as resp:
            final_url = resp.geturl()
            return validate_public_url(final_url)

    try:
        final_url = _perform("HEAD")
    except urllib.error.HTTPError as http_err:
        if http_err.code in (405, 501):
            hops.clear()
            hops.append(initial_url)
            try:
                final_url = _perform("GET")
            except urllib.error.HTTPError as get_err:
                landed = validate_public_url(get_err.geturl())
                final_url = landed
        else:
            final_url = validate_public_url(http_err.geturl())

    if not hops or hops[-1] != final_url:
        hops.append(final_url)

    return {
        "final_url": final_url,
        "hops": hops,
        "hop_count": max(0, len(hops) - 1),
    }
