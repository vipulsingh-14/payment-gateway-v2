"""
Region API Routes - Clean, RESTful endpoints for regions
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import GatewayRegion, Gateway
from app.core.region_config import REGION_NAMES, REGION_DESCRIPTIONS
from app.redis_client import redis_client
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/regions", tags=["regions"])


@router.get("/")
async def list_regions(db: Session = Depends(get_db)):
    """
    List all regions with gateway counts
    
    Returns:
        List of regions with metadata and gateway counts
    """
    # Check cache
    cache_key = "regions:list"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Get gateway counts per region
    region_counts = db.query(
        GatewayRegion.region,
        func.count(GatewayRegion.gateway_name.distinct()).label('gateway_count')
    ).group_by(GatewayRegion.region).all()
    
    # Format results
    regions = []
    for region, count in region_counts:
        regions.append({
            "region": region,
            "display_name": REGION_NAMES.get(region, region),
            "description": REGION_DESCRIPTIONS.get(region, ""),
            "gateway_count": count
        })
    
    result = {
        "count": len(regions),
        "regions": sorted(regions, key=lambda x: x['gateway_count'], reverse=True)
    }
    
    # Cache result
    redis_client.set(cache_key, result, ttl=3600)
    
    return result


@router.get("/{region}")
async def get_region_gateways(
    region: str,
    db: Session = Depends(get_db)
):
    """
    Get all gateways for a specific region
    
    Args:
        region: Region name (e.g., 'India', 'APAC', 'MENA', 'LATAM', 'North America')
    
    Returns:
        Region details with list of gateways
    """
    # Check cache
    cache_key = f"region:{region}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Get gateways for this region
    gateway_regions = db.query(GatewayRegion).filter(
        GatewayRegion.region == region
    ).all()
    
    if not gateway_regions:
        raise HTTPException(status_code=404, detail="Region not found")
    
    # Get full gateway details
    gateways = []
    for gr in gateway_regions:
        gateway = db.query(Gateway).filter(
            Gateway.gateway_name == gr.gateway_name
        ).first()
        
        if gateway:
            gateways.append({
                "gateway_name": gateway.gateway_name,
                "status": gr.status,
                "reason": gr.reason,
                "anchor_currencies": gr.anchor_currencies,
                "all_currencies": gr.all_currencies,
                "currency_count": gr.currency_count,
                "total_currencies": len(gateway.supported_currencies),
                "payment_method_count": len(gateway.payment_methods),
                "last_updated": gateway.last_updated.isoformat()
            })
    
    result = {
        "region": region,
        "display_name": REGION_NAMES.get(region, region),
        "description": REGION_DESCRIPTIONS.get(region, ""),
        "gateway_count": len(gateways),
        "gateways": sorted(gateways, key=lambda x: x['currency_count'], reverse=True)
    }
    
    # Cache result
    redis_client.set(cache_key, result, ttl=3600)
    
    return result
