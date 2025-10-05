"""
Region Mapping Service - Smart gateway-to-region mapping algorithm
"""
import json
from typing import Dict, List, Set, Optional
from app.core.region_config import (
    ANCHOR_CURRENCIES,
    ALL_REGIONAL_CURRENCIES,
    GLOBAL_PAYMENT_METHODS,
    get_all_regions,
    is_anchor_currency,
    is_global_payment_method
)
from app.core.exclusion_config import (
    is_gateway_excluded_for_region,
    is_gateway_completely_excluded
)


class RegionMapper:
    """
    Smart region mapping service implementing the algorithm:
    
    RULE 1: Single Currency Gateway
      IF total currencies = 1
      THEN map to that currency's region
    
    RULE 2: Anchor Currency
      IF has anchor currency for a region
      THEN confirm that region
    
    RULE 3: Multi-Currency Threshold
      IF has 2+ currencies from a region
      THEN confirm that region
    
    RULE 4: Single Non-Anchor Currency
      IF has only 1 currency from region (not anchor)
      AND has multiple currencies total
      THEN don't confirm
    """
    
    def __init__(self):
        self.regions = get_all_regions()
    
    def collect_gateway_currencies(self, gateway_data: Dict) -> List[str]:
        """
        Collect all relevant currencies from:
        1. Gateway-level supported currencies
        2. Regional payment method currencies (excluding global PMs)
        """
        all_currencies = set()
        
        # 1. Add gateway-level currencies
        gateway_currencies = self._parse_currencies(
            gateway_data.get('supportedCurrencies', '[]')
        )
        all_currencies.update(gateway_currencies)
        
        # 2. Add regional PM currencies (skip global PMs)
        payment_methods = gateway_data.get('paymentMethods', [])
        for pm in payment_methods:
            pm_name = pm.get('name', '')
            
            # Skip global payment methods
            if is_global_payment_method(pm_name):
                continue
            
            # Add this PM's currencies
            pm_currencies_str = pm.get('supportedCurrencies', '[]')
            pm_currencies = self._parse_currencies(pm_currencies_str)
            all_currencies.update(pm_currencies)
        
        return list(all_currencies)
    
    def map_gateway_to_regions(self, gateway_data: Dict) -> Dict:
        """
        Map gateway to regions using smart algorithm
        
        Returns:
        {
            'gateway': 'GATEWAY_NAME',
            'regions': {
                'India': {
                    'status': 'CONFIRMED',
                    'reason': 'ANCHOR_CURRENCY',
                    'anchor_currencies': ['INR'],
                    'all_currencies': ['INR'],
                    'currency_count': 1
                },
                ...
            },
            'total_currencies': 5
        }
        """
        gateway_name = gateway_data.get('gateway', 'UNKNOWN')
        
        # Step 1: Collect all currencies
        all_currencies = self.collect_gateway_currencies(gateway_data)
        
        if not all_currencies:
            return {
                'gateway': gateway_name,
                'regions': {},
                'total_currencies': 0
            }
        
        # Step 2: SPECIAL CASE - Only 1 currency total (RULE 1)
        if len(all_currencies) == 1:
            single_currency = all_currencies[0]
            region = self._find_region_for_currency(single_currency)
            
            if region:
                return {
                    'gateway': gateway_name,
                    'regions': {
                        region: {
                            'status': 'CONFIRMED',
                            'reason': 'SINGLE_CURRENCY_GATEWAY',
                            'anchor_currencies': [],
                            'all_currencies': [single_currency],
                            'currency_count': 1
                        }
                    },
                    'total_currencies': 1
                }
        
        # Step 3: Multiple currencies - apply normal rules
        confirmed_regions = {}
        
        # Check if gateway is completely excluded
        if is_gateway_completely_excluded(gateway_name):
            # Skip all region mapping for completely excluded gateways
            return {
                'gateway': gateway_name,
                'regions': {},
                'total_currencies': len(all_currencies)
            }
        
        for region in self.regions:
            # Check if gateway is excluded for this region
            if is_gateway_excluded_for_region(gateway_name, region):
                # Skip this region for excluded gateway
                continue
                
            # Get currencies from this region
            region_currencies = [
                c for c in all_currencies
                if c in ALL_REGIONAL_CURRENCIES.get(region, [])
            ]
            
            if not region_currencies:
                continue
            
            # Check for anchor currencies (RULE 2)
            anchor_currencies = [
                c for c in region_currencies
                if c in ANCHOR_CURRENCIES.get(region, [])
            ]
            
            if anchor_currencies:
                # ✅ RULE 2: Anchor currency present
                confirmed_regions[region] = {
                    'status': 'CONFIRMED',
                    'reason': 'ANCHOR_CURRENCY',
                    'anchor_currencies': anchor_currencies,
                    'all_currencies': region_currencies,
                    'currency_count': len(region_currencies)
                }
            
            elif len(region_currencies) >= 2:
                # ✅ RULE 3: 2+ currencies from region
                confirmed_regions[region] = {
                    'status': 'CONFIRMED',
                    'reason': 'MULTI_CURRENCY',
                    'anchor_currencies': [],
                    'all_currencies': region_currencies,
                    'currency_count': len(region_currencies)
                }
            
            # else: RULE 4 - Single non-anchor currency with multiple total
            # Not confirmed - skip
        
        return {
            'gateway': gateway_name,
            'regions': confirmed_regions,
            'total_currencies': len(all_currencies)
        }
    
    def _parse_currencies(self, currencies_str: str) -> List[str]:
        """Parse currency string (JSON array) into list"""
        try:
            if isinstance(currencies_str, list):
                return currencies_str
            if isinstance(currencies_str, str):
                # Handle JSON string
                if currencies_str.startswith('['):
                    return json.loads(currencies_str)
                # Handle comma-separated
                return [c.strip() for c in currencies_str.split(',') if c.strip()]
            return []
        except Exception as e:
            print(f"Error parsing currencies: {e}")
            return []
    
    def _find_region_for_currency(self, currency: str) -> Optional[str]:
        """Find which region a currency belongs to"""
        for region, currencies in ALL_REGIONAL_CURRENCIES.items():
            if currency in currencies:
                return region
        return None
    
    def get_region_summary(self, gateways_with_regions: List[Dict]) -> Dict:
        """
        Generate region summary with gateway counts
        
        Returns:
        {
            'India': {
                'gateway_count': 85,
                'display_name': 'India',
                'description': '...'
            },
            ...
        }
        """
        from app.core.region_config import REGION_NAMES, REGION_DESCRIPTIONS
        
        region_counts = {region: 0 for region in self.regions}
        
        for gateway_data in gateways_with_regions:
            regions = gateway_data.get('regions', {})
            for region in regions.keys():
                if region in region_counts:
                    region_counts[region] += 1
        
        summary = {}
        for region in self.regions:
            summary[region] = {
                'gateway_count': region_counts[region],
                'display_name': REGION_NAMES.get(region, region),
                'description': REGION_DESCRIPTIONS.get(region, '')
            }
        
        return summary


# Global instance
region_mapper = RegionMapper()
