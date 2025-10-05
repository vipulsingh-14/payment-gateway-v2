"""
Gateway API Routes - Clean, RESTful endpoints
"""
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.services.filter_service import FilterService
from app.models import Gateway, GatewayRegion, PaymentMethodType
from app.redis_client import redis_client
from datetime import datetime
import logging
import json

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/gateways", tags=["gateways"])


@router.get("/")
async def list_gateways(
    db: Session = Depends(get_db),
    regions: Optional[List[str]] = Query(None),
    payment_methods: Optional[List[str]] = Query(None),
    payment_method_types: Optional[List[str]] = Query(None),
    currencies: Optional[List[str]] = Query(None),
    search: Optional[str] = Query(None)
):
    """
    List and filter gateways
    
    Query Parameters:
    - regions: Filter by regions (multiple allowed)
    - payment_methods: Filter by payment methods
    - payment_method_types: Filter by PM types (CARD, UPI, etc.)
    - currencies: Filter by currencies
    - search: Search gateway name
    """
    # Check cache
    cache_key = f"gateways:filter:{regions}:{payment_methods}:{payment_method_types}:{currencies}:{search}"
    cached = redis_client.get(cache_key)
    if cached:
        logger.info("Returning cached gateway list")
        return cached
    
    # Filter gateways
    filter_service = FilterService(db)
    gateways = filter_service.filter_gateways(
        regions=regions,
        payment_methods=payment_methods,
        payment_method_types=payment_method_types,
        currencies=currencies,
        search=search
    )
    
    # Format response
    result = {
        "count": len(gateways),
        "gateways": gateways
    }
    
    # Cache the formatted result
    redis_client.set(cache_key, result, ttl=3600)
    
    return result


@router.get("/stats")
async def get_gateway_stats(db: Session = Depends(get_db)):
    """Get dashboard statistics"""
    from app.models import Gateway, GatewayRegion, PaymentMethodType
    from sqlalchemy import func
    
    # Check cache
    cache_key = "gateway:stats"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Total gateways
    total_gateways = db.query(func.count(Gateway.id.distinct())).scalar() or 0
    
    # Total regions
    total_regions = db.query(func.count(GatewayRegion.region.distinct())).scalar() or 0
    
    # Total payment method types  
    total_pm_types = db.query(func.count(PaymentMethodType.pm_type.distinct())).scalar() or 0
    
    # For currencies, we'll estimate based on sample data
    total_currencies = 174
    
    result = {
        "total_gateways": total_gateways,
        "total_regions": total_regions,
        "total_payment_method_types": total_pm_types,
        "total_currencies": total_currencies
    }
    
    # Cache result
    redis_client.set(cache_key, result, ttl=3600)
    
    return result


@router.get("/filters/options")
async def get_filter_options(db: Session = Depends(get_db)):
    """Get available filter options"""
    # Check cache
    cache_key = "filter:options"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    filter_service = FilterService(db)
    options = filter_service.get_filter_options()
    
    # Cache result
    redis_client.set(cache_key, options, ttl=3600)
    
    return options


@router.get("/{gateway_name}")
async def get_gateway_details(
    gateway_name: str,
    db: Session = Depends(get_db)
):
    """Get detailed information for a specific gateway"""
    # Check cache
    cache_key = f"gateway:{gateway_name}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Query gateway
    gateway = db.query(Gateway).filter(
        Gateway.gateway_name == gateway_name
    ).first()
    
    if not gateway:
        raise HTTPException(status_code=404, detail="Gateway not found")
    
    # Get regions
    regions = db.query(GatewayRegion).filter(
        GatewayRegion.gateway_name == gateway_name
    ).all()
    
    # Get payment method types
    pm_types = db.query(PaymentMethodType).filter(
        PaymentMethodType.gateway_name == gateway_name
    ).all()
    
    result = {
        "gateway": {
            "gateway_name": gateway.gateway_name,
            "supported_currencies": gateway.supported_currencies,
            "payment_methods": gateway.payment_methods,
            "gateway_currencies": gateway.supported_currencies,  # For compatibility with sample
            "last_updated": gateway.last_updated.isoformat(),
            "created_at": gateway.created_at.isoformat()
        },
        "regions": [
            {
                "region": r.region,
                "status": r.status,
                "reason": r.reason,
                "anchor_currencies": r.anchor_currencies,
                "all_currencies": r.all_currencies,
                "currency_count": r.currency_count
            }
            for r in regions
        ],
        "payment_method_types": [
            {
                "pm_type": pmt.pm_type,
                "pm_name": pmt.pm_name,
                "currencies": pmt.currencies
            }
            for pmt in pm_types
        ]
    }
    
    # Cache result
    redis_client.set(cache_key, result, ttl=3600)
    
    return result


@router.get("/{gateway_id}/payment-methods")
async def get_payment_methods_by_gateway(
    gateway_id: str,
    db: Session = Depends(get_db)
):
    """Get payment methods for a specific gateway"""
    # Check cache
    cache_key = f"payment_methods:{gateway_id}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Find gateway by name (gateway_id is actually gateway_name)
    gateway = db.query(Gateway).filter(
        Gateway.gateway_name == gateway_id
    ).first()
    
    if not gateway:
        raise HTTPException(status_code=404, detail="Gateway not found")
    
    # Get payment method types
    pm_types = db.query(PaymentMethodType).filter(
        PaymentMethodType.gateway_name == gateway_id
    ).all()
    
    # Transform payment methods from gateway.payment_methods JSON
    payment_methods = []
    if gateway.payment_methods:
        for pm in gateway.payment_methods:
            # Find corresponding PMT entry for additional info
            pmt_entry = next((pmt for pmt in pm_types if pmt.pm_name == pm.get('name')), None)
            
            # Parse supportedCurrencies from string format to array
            currencies = []
            supported_currencies_str = pm.get('supportedCurrencies', '[]')
            try:
                if isinstance(supported_currencies_str, str) and supported_currencies_str.startswith('['):
                    currencies = json.loads(supported_currencies_str)
                elif isinstance(supported_currencies_str, list):
                    currencies = supported_currencies_str
            except Exception as e:
                logger.error(f"Failed to parse currencies: {e}")

            payment_methods.append({
                "id": pm.get('name', ''),
                "name": pm.get('name', ''),
                "pmt": pmt_entry.pm_type if pmt_entry else 'OTHER',
                "currencies": currencies,
                "countries": pm.get('countries', []),
                "flows": pm.get('flows', [])
            })
    
    # Cache result
    redis_client.set(cache_key, payment_methods, ttl=3600)
    
    return payment_methods


@router.get("/{gateway_id}/payment-flows")
async def get_payment_flows_by_gateway(
    gateway_id: str,
    db: Session = Depends(get_db)
):
    """Get payment flows for a specific gateway"""
    # Check cache
    cache_key = f"payment_flows:{gateway_id}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Find gateway by name
    gateway = db.query(Gateway).filter(
        Gateway.gateway_name == gateway_id
    ).first()
    
    if not gateway:
        raise HTTPException(status_code=404, detail="Gateway not found")
    
    # Extract flows from two sources:
    # 1. The scheme data in raw_data (where scheme == "paymentFlow")
    # 2. The flows property in payment methods
    flows = []
    flow_id = 1
    
    # 1. First extract flows from scheme array in raw_data
    if gateway.raw_data and 'scheme' in gateway.raw_data:
        scheme_data = gateway.raw_data.get('scheme', [])
        for item in scheme_data:
            # Check if this is a payment flow scheme
            if item.get('scheme') == 'paymentFlow':
                try:
                    # Parse the supportedPMT field which is a JSON string
                    supported_pmt = []
                    pmt_str = item.get('supportedPMT', '[]')
                    if isinstance(pmt_str, str) and pmt_str.startswith('['):
                        supported_pmt = json.loads(pmt_str)
                    elif isinstance(pmt_str, list):
                        supported_pmt = pmt_str
                    
                    flows.append({
                        "id": flow_id,
                        "flow_name": item.get('name', ''),
                        "title": item.get('title', ''),
                        "payment_method": supported_pmt[0] if supported_pmt else 'ANY',
                        "description": item.get('description', ''),
                        "currencies": []  # No currencies specified at flow level in scheme
                    })
                    flow_id += 1
                except Exception as e:
                    logger.error(f"Failed to parse flow schema: {e}")
    
    # 2. Then also extract flows specified directly in payment methods
    if gateway.payment_methods:
        for pm in gateway.payment_methods:
            pm_flows = pm.get('flows', [])
            
            # Parse supportedCurrencies from string format to array
            currencies = []
            supported_currencies_str = pm.get('supportedCurrencies', '[]')
            try:
                if isinstance(supported_currencies_str, str) and supported_currencies_str.startswith('['):
                    currencies = json.loads(supported_currencies_str)
                elif isinstance(supported_currencies_str, list):
                    currencies = supported_currencies_str
            except Exception as e:
                logger.error(f"Failed to parse currencies for flow: {e}")
                
            for flow in pm_flows:
                # Check if this flow is already included from scheme data
                if not any(f['flow_name'] == flow for f in flows):
                    flows.append({
                        "id": flow_id,
                        "flow_name": flow,
                        "title": flow,  # Use flow name as title
                        "payment_method": pm.get('name', ''),
                        "countries": pm.get('countries', []),
                        "currencies": currencies
                    })
                    flow_id += 1
    
    # Cache result
    redis_client.set(cache_key, flows, ttl=3600)
    
    return flows


@router.get("/{gateway_id}/ai-regional-analysis")
async def get_ai_regional_analysis(
    gateway_id: str,
    force_refresh: bool = Query(False),
    db: Session = Depends(get_db)
):
    """
    Get AI-powered regional analysis for a gateway
    
    This endpoint retrieves AI-generated insights about the regional presence
    of a payment gateway based on its currency support and payment methods.
    
    Parameters:
    - gateway_id: The gateway name/identifier
    - force_refresh: If true, forces a fresh analysis even if cached data exists
    
    Returns regional presence data categorized by:
    - SEA (Southeast Asia)
    - MENA (Middle East & North Africa)
    - APAC (Asia-Pacific)
    - India
    - LATAM (Latin America)
    - Europe
    - Other regions
    """
    from app.services.ai_analysis_service import ai_analysis_service
    
    try:
        # Get analysis (from cache or generate new)
        analysis = ai_analysis_service.get_regional_analysis(
            gateway_name=gateway_id,
            db=db,
            force_refresh=force_refresh
        )
        return analysis
    except Exception as e:
        logger.exception(f"Error getting AI analysis for gateway {gateway_id}: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"AI analysis failed: {str(e)}"
        )


@router.post("/ai-regional/analyze/gateway")
async def trigger_ai_regional_analysis(
    request_data: dict,
    db: Session = Depends(get_db)
):
    """
    Trigger an AI analysis for a gateway's regional presence
    
    This endpoint manually triggers the AI analysis process for a gateway,
    bypassing any cached results. Useful for getting fresh analysis after
    gateway data has been updated.
    
    Request body:
    - gateway_name: The name of the gateway to analyze
    - force_refresh: Whether to force a fresh analysis (default: True)
    - triggered_by: User or system that triggered the analysis
    """
    from app.services.ai_analysis_service import ai_analysis_service
    
    gateway_name = request_data.get('gateway_name')
    force_refresh = request_data.get('force_refresh', True)
    triggered_by = request_data.get('triggered_by', 'admin')
    
    if not gateway_name:
        raise HTTPException(status_code=400, detail="gateway_name is required")
    
    try:
        # Always do a fresh analysis when explicitly triggered
        analysis = ai_analysis_service.analyze_gateway_regions(
            gateway_name=gateway_name,
            db=db,
            triggered_by=triggered_by
        )
        return analysis
    except Exception as e:
        logger.exception(f"Error triggering AI analysis for gateway {gateway_name}: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"AI analysis failed: {str(e)}"
        )


@router.post("/ai-regional/refresh-all")
async def refresh_all_ai_analyses(
    request_data: dict,
    db: Session = Depends(get_db)
):
    """
    Refresh AI analysis for all gateways
    
    This admin endpoint triggers the AI analysis process for all gateways
    in the system. It's intended for periodic refreshes or after major data updates.
    
    Request body:
    - triggered_by: User or system that triggered the refresh (default: 'admin')
    """
    from app.services.ai_analysis_service import ai_analysis_service
    
    triggered_by = request_data.get('triggered_by', 'admin')
    
    try:
        # Refresh all gateway analyses
        results = ai_analysis_service.refresh_all_gateway_analyses(
            db=db,
            triggered_by=triggered_by
        )
        return {
            "message": f"Refreshed AI analysis for {results['successful']} of {results['total']} gateways",
            "results": results
        }
    except Exception as e:
        logger.exception(f"Error refreshing all AI analyses: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"AI analysis refresh failed: {str(e)}"
        )


@router.get("/ai-regional/all-analyses")
async def get_all_gateway_analyses(
    limit: int = Query(20, description="Maximum number of gateways to return"),
    offset: int = Query(0, description="Number of gateways to skip"),
    search: Optional[str] = Query(None, description="Search gateway name"),
    db: Session = Depends(get_db)
):
    """
    Get AI regional analysis for all gateways
    
    This endpoint returns AI-generated regional analysis for all gateways.
    It's useful for displaying a comprehensive view of gateway regional presence.
    
    Query Parameters:
    - limit: Maximum number of gateways to return (default: 20)
    - offset: Number of gateways to skip for pagination (default: 0)
    - search: Search gateway name (optional)
    
    Returns:
    - List of gateways with their AI regional analysis
    - Total count of gateways matching the search criteria
    """
    from app.models import AIRegionalAnalysis, Gateway
    from sqlalchemy import func
    
    try:
        # Build the base query
        query = db.query(AIRegionalAnalysis, Gateway).join(
            Gateway, AIRegionalAnalysis.gateway_name == Gateway.gateway_name
        )
        
        # Apply search filter if provided
        if search:
            search_term = f"%{search}%"
            query = query.filter(Gateway.gateway_name.ilike(search_term))
        
        # Get total count for pagination
        total_count = query.count()
        
        # Apply pagination
        analyses = query.offset(offset).limit(limit).all()
        
        if not analyses:
            return {
                "count": 0,
                "analyses": []
            }
        
        # Transform the data for the frontend
        transformed_analyses = []
        for analysis, gateway in analyses:
            # Extract regions with presence
            regions_with_presence = []
            primary_region = "Global"
            
            # Check SEA countries
            if analysis.sea_countries and len(analysis.sea_countries) > 0:
                regions_with_presence.append("SEA")
                
            # Check MENA countries
            if analysis.mena_countries and len(analysis.mena_countries) > 0:
                regions_with_presence.append("MENA")
                
            # Check APAC countries
            if analysis.apac_countries and len(analysis.apac_countries) > 0:
                regions_with_presence.append("APAC")
                
            # Check India presence
            if analysis.india_presence and analysis.india_presence.get("present", False):
                regions_with_presence.append("India")
                
            # Check LATAM countries
            if analysis.latam_countries and len(analysis.latam_countries) > 0:
                regions_with_presence.append("LATAM")
                
            # Check Europe countries
            if analysis.europe_countries and len(analysis.europe_countries) > 0:
                regions_with_presence.append("Europe")
                
            # Determine primary region based on number of countries
            region_counts = {
                "SEA": len(analysis.sea_countries) if analysis.sea_countries else 0,
                "MENA": len(analysis.mena_countries) if analysis.mena_countries else 0,
                "APAC": len(analysis.apac_countries) if analysis.apac_countries else 0,
                "India": 1 if analysis.india_presence and analysis.india_presence.get("present", False) else 0,
                "LATAM": len(analysis.latam_countries) if analysis.latam_countries else 0,
                "Europe": len(analysis.europe_countries) if analysis.europe_countries else 0
            }
            
            if any(region_counts.values()):
                primary_region = max(region_counts.items(), key=lambda x: x[1])[0]
            
            transformed_analyses.append({
                "gateway_name": gateway.gateway_name,
                "regions": regions_with_presence,
                "primary_region": primary_region,
                "confidence_score": analysis.confidence_score or 85,
                "analysis_summary": analysis.analysis_summary or f"Analysis based on payment methods and currency support for {gateway.gateway_name}",
                "updated_at": analysis.updated_at.isoformat() if analysis.updated_at else None
            })
        
        return {
            "count": len(transformed_analyses),
            "total": total_count,
            "offset": offset,
            "limit": limit,
            "analyses": transformed_analyses
        }
        
    except Exception as e:
        logger.exception(f"Error getting all gateway analyses: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get gateway analyses: {str(e)}"
        )


@router.get("/export")
async def export_gateways(
    db: Session = Depends(get_db),
    regions: Optional[List[str]] = Query(None),
    payment_methods: Optional[List[str]] = Query(None),
    payment_method_types: Optional[List[str]] = Query(None),
    currencies: Optional[List[str]] = Query(None),
    search: Optional[str] = Query(None),
    format: str = Query("csv")
):
    """
    Export gateways data to CSV format
    
    Query Parameters:
    - regions: Filter by regions (multiple allowed)
    - payment_methods: Filter by payment methods
    - payment_method_types: Filter by PM types (CARD, UPI, etc.)
    - currencies: Filter by currencies
    - search: Search gateway name
    - format: Export format (only csv supported currently)
    """
    from fastapi.responses import StreamingResponse
    import io
    import csv
    
    # Filter gateways
    filter_service = FilterService(db)
    gateways = filter_service.filter_gateways(
        regions=regions,
        payment_methods=payment_methods,
        payment_method_types=payment_method_types,
        currencies=currencies,
        search=search
    )
    
    # Create CSV file in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        "Gateway Name", 
        "Payment Method Count", 
        "Currency Count", 
        "Regions Count", 
        "Payment Method Types", 
        "Last Updated"
    ])
    
    # Write data
    for gateway in gateways:
        writer.writerow([
            gateway.get("gateway_name", ""),
            gateway.get("payment_method_count", 0),
            gateway.get("currency_count", 0) or (len(gateway.get("supported_currencies", [])) if gateway.get("supported_currencies") else 0),
            len(gateway.get("regions", [])) if gateway.get("regions") else 0,
            ", ".join(gateway.get("payment_method_types", [])) if gateway.get("payment_method_types") else "",
            gateway.get("last_updated", "")
        ])
    
    # Reset pointer to start of file
    output.seek(0)
    
    # Return CSV file
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=juspay-gateways-filtered.csv"}
    )


@router.post("/compare")
async def compare_gateways(
    request_data: dict,
    db: Session = Depends(get_db)
):
    """
    Compare multiple payment gateways
    
    Request body:
    - gateway_names: List of gateway names to compare
    
    Returns comparison data for all specified gateways including:
    - Basic stats (payment methods, currencies, etc.)
    - Feature comparisons
    - Regional presence analysis
    - Payment method breakdowns
    """
    gateway_names = request_data.get('gateway_names', [])
    
    if not gateway_names or len(gateway_names) < 2:
        raise HTTPException(
            status_code=400,
            detail="At least 2 gateway names are required for comparison"
        )
    
    if len(gateway_names) > 5:
        raise HTTPException(
            status_code=400, 
            detail="Maximum 5 gateways can be compared at once"
        )
    
    # Check cache
    gateway_names_sorted = sorted(gateway_names)
    cache_key = f"gateways:compare:{'-'.join(gateway_names_sorted)}"
    cached = redis_client.get(cache_key)
    if cached:
        return cached
    
    # Get data for each gateway
    comparison_data = []
    
    for name in gateway_names:
        # Get basic gateway info
        gateway = db.query(Gateway).filter(
            Gateway.gateway_name == name
        ).first()
        
        if not gateway:
            raise HTTPException(
                status_code=404, 
                detail=f"Gateway '{name}' not found"
            )
        
        # Get payment methods
        pm_types = db.query(PaymentMethodType).filter(
            PaymentMethodType.gateway_name == name
        ).all()
        
        # Create PMT breakdown
        pmt_breakdown = {}
        for pmt in pm_types:
            pmt_breakdown[pmt.pm_type] = pmt_breakdown.get(pmt.pm_type, 0) + 1
        
        # Get regions
        regions = db.query(GatewayRegion).filter(
            GatewayRegion.gateway_name == name
        ).all()
        
        # Get AI regional analysis if available
        from app.services.ai_analysis_service import ai_analysis_service
        regional_analysis = None
        try:
            regional_analysis = ai_analysis_service.get_regional_analysis(
                gateway_name=name,
                db=db,
                force_refresh=False
            )
        except Exception as e:
            logger.warning(f"Could not get AI analysis for {name}: {str(e)}")
        
        # Extract payment method list for comparison
        payment_methods_list = []
        if gateway.payment_methods:
            for pm in gateway.payment_methods[:20]:  # Limit to 20 for display
                payment_methods_list.append({
                    "name": pm.get('name', ''),
                    "pmt": next((p.pm_type for p in pm_types if p.pm_name == pm.get('name')), 'OTHER'),
                })
        
        # Determine feature support
        features = {
            "no_cost_emi_supported": "EMI" in [p.pm_type for p in pm_types],
            "dotp_enable_flag": gateway.raw_data.get('dotp_enable_flag') if gateway.raw_data else False,
            "access_control_allowed": gateway.raw_data.get('access_control_allowed') if gateway.raw_data else False,
        }
        
        # Compile regional support data
        regional_support = {
            "total_regions": len(regions),
            "regions_list": [r.region for r in regions],
            "strongest_region": None,
            "overall_confidence": None
        }
        
        # Add regional confidence if AI analysis is available
        if regional_analysis:
            regional_support["overall_confidence"] = regional_analysis.get("confidence_score", 0)
            
            # Determine strongest region
            presence_regions = []
            if regional_analysis.get("analysis_data") and regional_analysis["analysis_data"].get("regional_presence"):
                regional_presence = regional_analysis["analysis_data"]["regional_presence"]
                for region, data in regional_presence.items():
                    if data.get("presence") and data.get("countries"):
                        presence_regions.append((region, len(data["countries"])))
                
                if presence_regions:
                    # Choose region with most countries as strongest
                    strongest = max(presence_regions, key=lambda x: x[1])
                    regional_support["strongest_region"] = strongest[0]
                    
            # If no AI analysis data, use the region with most currencies
            if not regional_support["strongest_region"] and regions:
                max_currencies_region = max(regions, key=lambda r: len(r.all_currencies or []))
                regional_support["strongest_region"] = max_currencies_region.region
        
        # Get payment flows for gateway
        flows = []
        try:
            # Reuse existing endpoint to get flows
            flows_endpoint = get_payment_flows_by_gateway.__wrapped__  # Get unwrapped function
            flows = await flows_endpoint(name, db)
        except Exception as e:
            logger.warning(f"Could not get flows for {name}: {str(e)}")
        
        # Create gateway comparison entry
        gateway_data = {
            "name": name,
            "total_payment_methods": len(gateway.payment_methods) if gateway.payment_methods else 0,
            "total_currencies": len(gateway.supported_currencies) if gateway.supported_currencies else 0,
            "total_flows": len(flows) if flows else 0,
            "payment_methods_list": payment_methods_list,
            "pmt_breakdown": pmt_breakdown,
            "features": features,
            "regional_support": regional_support,
            "last_updated": gateway.last_updated.isoformat() if gateway.last_updated else None
        }
        
        comparison_data.append(gateway_data)
    
    # Build result
    result = {
        "comparison": comparison_data,
        "compared_at": datetime.utcnow().isoformat(),
        "count": len(comparison_data)
    }
    
    # Cache the result
    redis_client.set(cache_key, result, ttl=3600)
    
    return result
