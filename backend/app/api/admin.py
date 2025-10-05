"""
Admin API Routes - Clean endpoints for admin operations
"""
from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.sync_service import SyncService
from app.models import RefreshHistory
from app.config import settings
import logging
import os
from typing import Optional

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/admin", tags=["admin"])
security = HTTPBearer()

def verify_admin_password(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verify admin password from Authorization header"""
    admin_password = os.getenv("ADMIN_PASSWORD", "admin")
    
    if credentials.credentials != admin_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return True

from pydantic import BaseModel

class LoginRequest(BaseModel):
    password: str

@router.post("/login")
async def admin_login(request: LoginRequest):
    """Admin login endpoint"""
    admin_password = os.getenv("ADMIN_PASSWORD", "admin")
    
    if request.password != admin_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin password"
        )
    
    return {
        "message": "Login successful",
        "token": request.password,  # Simple token approach for this use case
        "status": "success"
    }


@router.post("/refresh")
async def trigger_refresh(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: bool = Depends(verify_admin_password)
):
    """
    Trigger manual data refresh from Juspay API
    
    This will:
    1. Fetch all gateway data from Juspay
    2. Map gateways to regions
    3. Update database
    4. Clear cache
    """
    # Run sync in background
    def run_sync():
        sync_service = SyncService(db)
        try:
            result = sync_service.sync_all_gateways(refresh_type="MANUAL")
            logger.info(f"Manual refresh completed: {result}")
        except Exception as e:
            logger.error(f"Manual refresh failed: {e}")
    
    background_tasks.add_task(run_sync)
    
    return {
        "message": "Database refresh started in background",
        "status": "PROCESSING",
        "operation": "DB_REFRESH"
    }


@router.post("/ai-analysis/refresh")
async def trigger_ai_analysis_refresh(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: bool = Depends(verify_admin_password)
):
    """
    Trigger AI analysis refresh for all gateways
    
    This will:
    1. Re-analyze all gateways using AI
    2. Update regional analysis data
    3. Clear AI analysis cache
    """
    def run_ai_refresh():
        try:
            from app.services.ai_analysis_service import ai_analysis_service
            result = ai_analysis_service.refresh_all_gateway_analyses(
                db=db,
                triggered_by="admin"
            )
            logger.info(f"AI analysis refresh completed: {result}")
        except Exception as e:
            logger.error(f"AI analysis refresh failed: {e}")
    
    background_tasks.add_task(run_ai_refresh)
    
    return {
        "message": "AI analysis refresh started in background",
        "status": "PROCESSING",
        "operation": "AI_REFRESH"
    }


@router.post("/cache/clear")
async def clear_cache(
    _: bool = Depends(verify_admin_password)
):
    """Clear all Redis cache"""
    try:
        from app.redis_client import redis_client
        redis_client.flushall()
        return {
            "message": "Cache cleared successfully",
            "status": "SUCCESS"
        }
    except Exception as e:
        logger.error(f"Cache clear failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to clear cache: {str(e)}"
        )


@router.get("/refresh/status")
async def get_refresh_status(db: Session = Depends(get_db)):
    """Get status of last refresh operation"""
    sync_service = SyncService(db)
    status = sync_service.get_sync_status()
    return status


@router.get("/refresh/history")
async def get_refresh_history(
    limit: int = 10,
    db: Session = Depends(get_db)
):
    """
    Get refresh history
    
    Args:
        limit: Number of records to return (default: 10)
    """
    history = db.query(RefreshHistory).order_by(
        RefreshHistory.started_at.desc()
    ).limit(limit).all()
    
    return {
        "count": len(history),
        "history": [
            {
                "id": h.id,
                "refresh_type": h.refresh_type,
                "status": h.status,
                "started_at": h.started_at.isoformat(),
                "completed_at": h.completed_at.isoformat() if h.completed_at else None,
                "gateways_processed": h.gateways_processed,
                "gateways_updated": h.gateways_updated,
                "gateways_failed": h.gateways_failed,
                "errors": h.error_log
            }
            for h in history
        ]
    }


@router.get("/stats")
async def get_stats(db: Session = Depends(get_db)):
    """Get dashboard statistics"""
    from app.models import Gateway, GatewayRegion, PaymentMethodType
    from sqlalchemy import func
    
    # Total gateways
    total_gateways = db.query(func.count(Gateway.id)).scalar()
    
    # Total regions
    total_regions = db.query(func.count(GatewayRegion.region.distinct())).scalar()
    
    # Total payment method types
    total_pm_types = db.query(func.count(PaymentMethodType.pm_type.distinct())).scalar()
    
    # Last refresh
    last_refresh = db.query(RefreshHistory).order_by(
        RefreshHistory.started_at.desc()
    ).first()
    
    return {
        "total_gateways": total_gateways,
        "total_regions": total_regions,
        "total_payment_method_types": total_pm_types,
        "last_refresh": {
            "status": last_refresh.status if last_refresh else None,
            "completed_at": last_refresh.completed_at.isoformat() if last_refresh and last_refresh.completed_at else None
        } if last_refresh else None
    }
