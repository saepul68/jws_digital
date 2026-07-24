import http.server
import socketserver
import os
import sys
import webbrowser
import threading
import time

PORT = 8000

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Add CORS headers if necessary, and prevent caching during development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        super().end_headers()

def open_browser():
    # Wait for the server to spin up
    time.sleep(1.5)
    url = f"http://localhost:{PORT}"
    print(f"Membuka browser otomatis ke: {url}")
    webbrowser.open(url)

if __name__ == "__main__":
    # Ensure working directory is the folder of this script or PyInstaller extraction dir
    if getattr(sys, 'frozen', False):
        script_dir = sys._MEIPASS
    else:
        script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    # Configure handler and MIME types explicitly
    handler = CustomHTTPRequestHandler
    handler.extensions_map.update({
        '.html': 'text/html',
        '.js': 'application/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.webp': 'image/webp',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.mp3': 'audio/mpeg'
    })
    
    # Run the server
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), handler) as httpd:
        print(f"==================================================")
        print(f" KIOSK JADWAL SHALAT - PYTHON SERVER")
        print(f"==================================================")
        print(f" Server berjalan di: http://localhost:{PORT}")
        print(f" Server berjalan di: http://127.0.0.1:{PORT}")
        print(f" Tekan Ctrl+C untuk menghentikan server.")
        print(f"==================================================")
        
        # Start browser thread
        browser_thread = threading.Thread(target=open_browser)
        browser_thread.daemon = True
        browser_thread.start()
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer dihentikan.")
