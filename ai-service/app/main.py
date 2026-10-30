"""
AI Academic Warning & Pathway Service
FastAPI Application Entrypoint (app/main.py)
"""
import sys
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from src.api import app

# Export app instance for Uvicorn
__all__ = ["app"]
