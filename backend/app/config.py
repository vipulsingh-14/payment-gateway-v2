"""
Application configuration
"""

import os
import logging
from typing import List
from pydantic_settings import BaseSettings
from pydantic import AnyHttpUrl
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Settings(BaseSettings):
    # App info
    APP_NAME: str = "Payment Gateway Dashboard API"
    VERSION: str = "0.2.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEBUG: bool = ENVIRONMENT == "development"
    
    # API settings
    API_VERSION: str = "v1"
    API_PREFIX: str = "/api"
    
    # We're removing the LOG_LEVEL setting as it's causing validation issues
    
    # Database pool settings
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    
    # Database connection
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./app.db")
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    
    # Juspay API credentials
    JUSPAY_TENANT_ID: str = os.getenv("JUSPAY_TENANT_ID", "")
    JUSPAY_WEB_LOGIN_TOKEN: str = os.getenv("JUSPAY_WEB_LOGIN_TOKEN", "")
    JUSPAY_API_URL: str = os.getenv("JUSPAY_API_URL", "")
    JUSPAY_MERCHANT_ID: str = os.getenv("JUSPAY_MERCHANT_ID", "")
    
    # Juspay Grid API (for Gemini Pro)
    JUSPAY_GRID_API_KEY: str = os.getenv("JUSPAY_GRID_API_KEY", "sk-ciw_Y3m7x1XB96wTMfykEQ")
    JUSPAY_GRID_URL: str = os.getenv("JUSPAY_GRID_URL", "https://grid.ai.juspay.net")
    JUSPAY_GRID_MODEL: str = os.getenv("JUSPAY_GRID_MODEL", "gemini-2.5-pro")
    
    # CORS settings
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173,http://localhost:3003,http://localhost:3002"
    )
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Return the CORS origins as a list of strings."""
        return self.CORS_ORIGINS.split(",")
    
    # Sync settings
    REFRESH_INTERVAL_HOURS: int = int(os.getenv("REFRESH_INTERVAL_HOURS", "12"))
    
    # Cache settings
    CACHE_TTL: int = 3600  # 1 hour in seconds

# Create the settings object to be imported in other modules
settings = Settings()

# Re-export individual variables for backward compatibility
API_VERSION = settings.API_VERSION
API_PREFIX = settings.API_PREFIX
DATABASE_URL = settings.DATABASE_URL
REDIS_URL = settings.REDIS_URL
JUSPAY_TENANT_ID = settings.JUSPAY_TENANT_ID
JUSPAY_WEB_LOGIN_TOKEN = settings.JUSPAY_WEB_LOGIN_TOKEN
JUSPAY_API_URL = settings.JUSPAY_API_URL
JUSPAY_MERCHANT_ID = settings.JUSPAY_MERCHANT_ID
JUSPAY_GRID_API_KEY = settings.JUSPAY_GRID_API_KEY
JUSPAY_GRID_URL = settings.JUSPAY_GRID_URL
JUSPAY_GRID_MODEL = settings.JUSPAY_GRID_MODEL
CORS_ORIGINS = settings.CORS_ORIGINS
REFRESH_INTERVAL_HOURS = settings.REFRESH_INTERVAL_HOURS
CACHE_TTL = settings.CACHE_TTL
