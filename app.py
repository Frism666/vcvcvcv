from flask import Flask, request, jsonify, send_from_directory
from playwright.sync_api import sync_playwright
import os
import re
from urllib.parse import urlparse

app = Flask(__name__, static_folder='static')

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    # Security: Prevent directory traversal and serving source files
    safe_path = os.path.normpath(path)
    if safe_path.startswith('..') or safe_path.startswith('/'):
        return "Access denied", 403
        
    if os.path.exists(os.path.join('static', path)):
        return send_from_directory('static', path)
    return "File not found", 404

def is_valid_url(url):
    try:
        parsed = urlparse(url)
        # Allow SheerID domains and example.com for testing
        allowed_domains = ['sheerid.com', 'services.sheerid.com', 'www.sheerid.com', 'example.com']
        return parsed.scheme in ['http', 'https'] and any(parsed.netloc.endswith(d) for d in allowed_domains)
    except:
        return False

@app.route('/api/check_status', methods=['POST'])
def check_status():
    data = request.json
    url = data.get('url')
    
    if not url:
        return jsonify({"status": "error", "message": "No URL provided"}), 400
        
    if not is_valid_url(url):
        return jsonify({
            "status": "error", 
            "message": "Security Error: Only SheerID domains are allowed."
        }), 400
        
    try:
        with sync_playwright() as p:
            # Launch browser
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36")
            page = context.new_page()
            
            # Go to URL
            print(f"Checking URL: {url}")
            page.goto(url, timeout=30000, wait_until="domcontentloaded")
            
            # Wait a bit for dynamic content
            page.wait_for_timeout(5000)
            
            text_content = page.inner_text("body").lower()
            title = page.title().lower()
            
            browser.close()
            
            if "you've been verified" in text_content or "verified" in title:
                return jsonify({
                    "status": "success", 
                    "message": "VERIFIED: Student status confirmed.",
                    "details": "You have been verified. You can now access the benefits."
                })
            elif "upload proof" in text_content or "document" in text_content:
                return jsonify({
                    "status": "pending_docs", 
                    "message": "PENDING: Documents required.",
                    "details": "Please upload proof of enrollment."
                })
            elif "confirm that you're enrolled" in text_content or "verify your student status" in text_content:
                return jsonify({
                    "status": "initial", 
                    "message": "INITIAL: Verification not started or session expired.",
                    "details": "Please complete the form on the SheerID page."
                })
            else:
                return jsonify({
                    "status": "unknown", 
                    "message": "UNKNOWN: Could not determine status.",
                    "details": "Page loaded but status text not found."
                })
                
    except Exception as e:
        print(f"Error checking URL: {e}")
        return jsonify({"status": "error", "message": f"Failed to connect: {str(e)}"}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    app.run(host='0.0.0.0', port=port)
