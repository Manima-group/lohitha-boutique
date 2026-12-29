"""Start the website and the editor on this computer:  python run.py"""
import os

import uvicorn

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"\n  Website:  http://localhost:{port}\n  Editor:   http://localhost:{port}/admin\n")
    uvicorn.run("cms.app:app", host=os.environ.get("HOST", "127.0.0.1"), port=port, log_level="warning")
