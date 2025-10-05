"""
Filter Service - Clean, scalable filtering for gateways
"""
from typing import Dict, List, Optional, Set
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.models import Gateway, GatewayRegion, PaymentMethodType
import logging

logger = logging.getLogger(__name__)


class FilterService:
    """
    Clean, scalable gateway filtering service
    
    Features:
    - Multi-criteria filtering
    - Efficient SQL queries
    - Flexible filter combinations
    - Cache-friendly results
    """
    
    def __init__(self, db: Session):
        self.db = db
    
    def filter_gateways(
        self,
        regions: Optional[List[str]] = None,
        payment_methods: Optional[List[str]] = None,
        payment_method_types: Optional[List[str]] = None,
        currencies: Optional[List[str]] = None,
        search: Optional[str] = None
    ) -> List[Dict]:
        """
        Filter gateways by multiple criteria
        
        Args:
            regions: List of regions (OR within, AND across)
            payment_methods: List of payment method names
            payment_method_types: List of PM types (CARD, UPI, WALLET, etc.)
            currencies: List of currency codes
            search: Search term for gateway name
        
        Returns:
            List of filtered gateway dictionaries
        """
        # Start with base query
        query = self.db.query(Gateway)
        
        # Apply filters
        gateway_names = None
        
        # Filter by regions
        if regions:
            region_gateways = self._filter_by_regions(regions)
            gateway_names = self._intersect_sets(gateway_names, region_gateways)
        
        # Filter by payment methods
        if payment_methods:
            pm_gateways = self._filter_by_payment_methods(payment_methods)
            gateway_names = self._intersect_sets(gateway_names, pm_gateways)
        
        # Filter by payment method types
        if payment_method_types:
            pmt_gateways = self._filter_by_payment_method_types(payment_method_types)
            gateway_names = self._intersect_sets(gateway_names, pmt_gateways)
        
        # Filter by currencies
        if currencies:
            currency_gateways = self._filter_by_currencies(currencies)
            gateway_names = self._intersect_sets(gateway_names, currency_gateways)
        
        # Apply gateway name filter
        if gateway_names is not None:
            query = query.filter(Gateway.gateway_name.in_(gateway_names))
        
        # Apply search
        if search:
            query = query.filter(Gateway.gateway_name.ilike(f"%{search}%"))
        
        # Execute query
        gateways = query.all()
        
        # If no gateways found and no filters were applied, this might be a data issue
        if not gateways and gateway_names is None and not search:
            logger.warning("No gateways found even without filters - checking database")
        
        # Format results efficiently with bulk queries
        results = []
        if gateways:
            # Get all gateway names for bulk queries
            gateway_names = [gw.gateway_name for gw in gateways]
            
            # Bulk query for all regions
            all_regions = self.db.query(GatewayRegion).filter(
                GatewayRegion.gateway_name.in_(gateway_names)
            ).all()
            
            # Bulk query for all payment method types
            all_pm_types = self.db.query(PaymentMethodType.gateway_name, PaymentMethodType.pm_type).filter(
                PaymentMethodType.gateway_name.in_(gateway_names)
            ).distinct().all()
            
            # Group data by gateway name
            regions_by_gateway = {}
            for region in all_regions:
                if region.gateway_name not in regions_by_gateway:
                    regions_by_gateway[region.gateway_name] = []
                regions_by_gateway[region.gateway_name].append(region)
            
            pm_types_by_gateway = {}
            for gw_name, pm_type in all_pm_types:
                if gw_name not in pm_types_by_gateway:
                    pm_types_by_gateway[gw_name] = []
                pm_types_by_gateway[gw_name].append(pm_type)
            
            # Build results
            for gateway in gateways:
                regions_data = regions_by_gateway.get(gateway.gateway_name, [])
                pm_types = pm_types_by_gateway.get(gateway.gateway_name, [])
                
                results.append({
                    'gateway_name': gateway.gateway_name,
                    'supported_currencies': gateway.supported_currencies,
                    'currency_count': len(gateway.supported_currencies),
                    'regions': [
                        {
                            'region': r.region,
                            'status': r.status,
                            'reason': r.reason,
                            'currency_count': r.currency_count
                        }
                        for r in regions_data
                    ],
                    'payment_method_types': pm_types,
                    'payment_method_count': len(gateway.payment_methods) if gateway.payment_methods else 0,
                    'last_updated': gateway.last_updated.isoformat() if gateway.last_updated else None
                })
        
        # Sort results alphabetically by gateway name
        results.sort(key=lambda x: x['gateway_name'])
        
        logger.info(f"Filtered {len(results)} gateways")
        return results
    
    def _filter_by_regions(self, regions: List[str]) -> Set[str]:
        """Get gateway names that support any of the specified regions"""
        gateway_regions = self.db.query(GatewayRegion.gateway_name).filter(
            GatewayRegion.region.in_(regions)
        ).distinct().all()
        
        return {gr[0] for gr in gateway_regions}
    
    def _filter_by_payment_methods(self, payment_methods: List[str]) -> Set[str]:
        """Get gateway names that support any of the specified payment methods"""
        pm_records = self.db.query(PaymentMethodType.gateway_name).filter(
            PaymentMethodType.pm_name.in_(payment_methods)
        ).distinct().all()
        
        return {pm[0] for pm in pm_records}
    
    def _filter_by_payment_method_types(self, pm_types: List[str]) -> Set[str]:
        """Get gateway names that support any of the specified PM types"""
        pmt_records = self.db.query(PaymentMethodType.gateway_name).filter(
            PaymentMethodType.pm_type.in_(pm_types)
        ).distinct().all()
        
        return {pmt[0] for pmt in pmt_records}
    
    def _filter_by_currencies(self, currencies: List[str]) -> Set[str]:
        """Get gateway names that support any of the specified currencies"""
        # Query gateways where supported_currencies contains any of the currencies
        gateways = self.db.query(Gateway).all()
        
        matching_gateways = set()
        for gateway in gateways:
            gateway_currencies = set(gateway.supported_currencies)
            if gateway_currencies.intersection(currencies):
                matching_gateways.add(gateway.gateway_name)
        
        return matching_gateways
    
    def _intersect_sets(
        self,
        set1: Optional[Set[str]],
        set2: Set[str]
    ) -> Set[str]:
        """Intersect two sets, handling None case"""
        if set1 is None:
            return set2
        return set1.intersection(set2)
    
    def get_filter_options(self) -> Dict:
        """
        Get available filter options
        
        Returns:
            Dictionary of available filters
        """
        # Get all regions
        regions = self.db.query(GatewayRegion.region).distinct().all()
        
        # Get all payment method types
        pm_types = self.db.query(PaymentMethodType.pm_type).distinct().all()
        
        # Get all payment methods
        payment_methods = self.db.query(PaymentMethodType.pm_name).distinct().all()
        
        # Get all currencies
        gateways = self.db.query(Gateway).all()
        all_currencies = set()
        for gateway in gateways:
            all_currencies.update(gateway.supported_currencies)
        
        return {
            'regions': sorted([r[0] for r in regions]),
            'payment_method_types': sorted([pmt[0] for pmt in pm_types]),
            'payment_methods': sorted([pm[0] for pm in payment_methods]),
            'currencies': sorted(list(all_currencies))
        }
