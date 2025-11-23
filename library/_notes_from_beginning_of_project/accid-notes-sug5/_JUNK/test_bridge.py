from http.server import HTTPServer, BaseHTTPRequestHandler

class TestHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.end_headers()
        self.wfile.write(b'<h1>Bridge Test Works!</h1>')

print("Test server on http://localhost:9848")
HTTPServer(('localhost', 9848), TestHandler).serve_forever()