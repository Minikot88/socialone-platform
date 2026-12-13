"""In-memory recovery mail sink for the disposable buyer E2E container."""

import re
import socketserver
import threading
import time
from email import policy
from email.message import EmailMessage
from email.parser import BytesParser

_ADDRESS = ("127.0.0.1", 2525)
_MAX_MESSAGE_BYTES = 65536
_MAX_COMMANDS = 32
_SESSION_SECONDS = 5.0
_IDLE_SECONDS = 2.0
_SENDER = re.compile(rb"(?i:FROM):<socialone@localhost>(?:(?i: SIZE)=([0-9]+))?")


class Inbox:
    def __init__(self, email: str) -> None:
        if not re.fullmatch(r"qa-recovery-[0-9a-f]{32}@example\.test", email):
            raise ValueError("Expected a synthetic recovery recipient")
        self._recipient = f"<{email}>".encode("ascii")
        self._rejected = threading.Event()
        self._ready = threading.Event()
        self._lock = threading.Lock()
        self._message: EmailMessage | None = None
        self._server: _Server | None = None
        self._thread: threading.Thread | None = None
        self.attempts = 0
        self.accepted = 0

    def __enter__(self) -> "Inbox":
        if self._server is not None:
            raise RuntimeError("The recovery inbox is single use")
        server = _Server(self)
        thread = threading.Thread(target=server.serve_forever, args=(0.05,), daemon=True)
        try:
            thread.start()
        except BaseException:
            server.server_close()
            raise
        self._server = server
        self._thread = thread
        return self

    def __exit__(self, *_exc: object) -> None:
        if self._server is not None and self._thread is not None:
            self._server.shutdown()
            self._server.server_close()
            self._thread.join()
        with self._lock:
            self._message = None

    def wait_rejected(self, timeout: float = 10.0) -> bool:
        if not self._rejected.wait(timeout):
            raise TimeoutError("Timed out waiting for the rejected recovery email")
        return True

    def take(self, timeout: float = 10.0) -> EmailMessage:
        if not self._ready.wait(timeout):
            raise TimeoutError("Timed out waiting for the accepted recovery email")
        with self._lock:
            message = self._message
            if message is None:
                raise RuntimeError("The recovery email is no longer available")
            self._message = None
            return message

    def _record(self, data: bytearray) -> bytes:
        with self._lock:
            self.attempts += 1
            if self.attempts == 1:
                return b"451 Temporary QA delivery failure"
            if self.attempts == 2:
                self._message = BytesParser(policy=policy.default).parsebytes(bytes(data))
                self.accepted = 1
                return b"250 Accepted"
            return b"550 QA inbox already used"


class _Server(socketserver.TCPServer):
    def __init__(self, inbox: Inbox) -> None:
        self.inbox = inbox
        super().__init__(_ADDRESS, _Session)

    def handle_error(self, _request: object, _client_address: object) -> None:
        # Never send tracebacks or message data to test output.
        pass


class _Session(socketserver.BaseRequestHandler):
    def _set_timeout(self) -> None:
        remaining = self._deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError
        self.request.settimeout(min(remaining, _IDLE_SECONDS))

    def _send(self, response: bytes) -> None:
        self._set_timeout()
        self.request.sendall(response + b"\r\n")

    def _read_line(self, limit: int) -> bytes:
        while (end := self._buffer.find(b"\n")) == -1 and len(self._buffer) < limit:
            self._set_timeout()
            chunk = self.request.recv(min(4096, limit - len(self._buffer)))
            if not chunk:
                raise EOFError
            self._buffer.extend(chunk)
        if end == -1 or end >= limit:
            raise ValueError("SMTP line exceeds the QA limit")
        line = bytes(self._buffer[:end + 1])
        del self._buffer[:end + 1]
        if not line.endswith(b"\r\n"):
            raise ValueError("Expected an SMTP line terminator")
        return line

    def _receive_data(self) -> None:
        self._send(b"354 End with <CRLF>.<CRLF>")
        data = bytearray()
        while (line := self._read_line(1001)) != b".\r\n":
            data.extend(line[1:] if line.startswith(b".") else line)
            if len(data) > _MAX_MESSAGE_BYTES:
                self._send(b"552 QA message too large")
                raise EOFError
        response = self.server.inbox._record(data)
        self._send(response)
        if response.startswith(b"451"):
            self.server.inbox._rejected.set()
        elif response.startswith(b"250"):
            self.server.inbox._ready.set()

    def handle(self) -> None:
        self._deadline = time.monotonic() + _SESSION_SECONDS
        self._buffer = bytearray()
        try:
            self._exchange()
        except (EOFError, OSError, ValueError):
            return

    def _exchange(self) -> None:
        self._send(b"220 localhost QA SMTP")
        greeted = False
        sender = False
        recipient = False
        for _ in range(_MAX_COMMANDS):
            command, _, argument = self._read_line(512)[:-2].partition(b" ")
            command = command.upper()
            if command in {b"HELO", b"EHLO"} and argument:
                greeted = True
                sender = recipient = False
                if command == b"EHLO":
                    self._send(f"250-localhost\r\n250 SIZE {_MAX_MESSAGE_BYTES}".encode("ascii"))
                else:
                    self._send(b"250 localhost")
            elif command == b"MAIL":
                sender = recipient = False
                match = _SENDER.fullmatch(argument)
                if not greeted:
                    self._send(b"503 Send HELO or EHLO first")
                elif match is None:
                    self._send(b"550 Sender unavailable")
                elif match[1] and int(match[1]) > _MAX_MESSAGE_BYTES:
                    self._send(b"552 QA message too large")
                else:
                    sender = True
                    self._send(b"250 Sender allowed")
            elif command == b"RCPT":
                prefix, _, address = argument.partition(b":")
                if sender and not recipient and prefix.upper() == b"TO" and address == self.server.inbox._recipient:
                    recipient = True
                    self._send(b"250 Recipient allowed")
                else:
                    sender = recipient = False
                    self._send(b"550 Recipient unavailable")
            elif command == b"DATA" and not argument:
                if not recipient:
                    self._send(b"503 Valid envelope required")
                    continue
                sender = recipient = False
                self._receive_data()
            elif command == b"RSET" and not argument:
                sender = recipient = False
                self._send(b"250 Reset")
            elif command == b"QUIT" and not argument:
                self._send(b"221 Closing connection")
                return
            else:
                self._send(b"500 Unsupported command")
        self._send(b"421 QA command limit reached")
