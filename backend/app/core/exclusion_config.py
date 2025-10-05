"""
Gateway Exclusion Configuration - Defines gateways to exclude from specific regions
"""
from typing import Dict, List, Set

# Gateways to exclude from specific regions
# Format: {region_name: set(gateway_names)}
REGION_GATEWAY_EXCLUSIONS: Dict[str, Set[str]] = {
    "MENA": {
        "PAYU",
        "PAYTM_V2",
        "PHONEPE",
        "HDFC",
        "HDFCBANK_SMARTGATEWAY",
        "RAZORPAY",
    },
    
    "North America": {
        "TWOC_TWOP",
        "TELR",
        "RAZORPAY",
        "PAYU",
        "PAYTM_V2",
        "PAYGLOCAL",
        "IFG",
        "HDFC",
        "HDFCBANK_SMARTGATEWAY"
    },
    
    "LATAM": {
        "TWOC_TWOP",
        "RAZORPAY",
        "PAYTM_V2",
        "PAYGLOCAL",
        "FLUTTERWAVE",
        "CCAVENUE_V2"
    },
    
    "APAC": {
        "TELR",
        "TATA_PA",
        "PAYTM_V2",
        "HDFC",
        "FLUTTERWAVE",
        "CCAVENUE_V2",
        "AUTHORIZEDOTNET"
    },
    
    "India": {
        "TRUSTPAY",
        "PAYFORT"
    }
}

# Gateways to completely remove from the database
GATEWAYS_TO_REMOVE: Set[str] = {""
    "CASH",
    "EXPRESSPG",
    "ZESTMONEY",
    "VIJAYA_UPI"
}

def is_gateway_excluded_for_region(gateway_name: str, region: str) -> bool:
    """
    Check if a gateway is excluded for a specific region
    
    Args:
        gateway_name: Name of the gateway
        region: Region name
    
    Returns:
        True if the gateway should be excluded from the region, False otherwise
    """
    # Normalize gateway name for case-insensitive comparison
    gateway_upper = gateway_name.upper()
    
    # Check if gateway is in the exclusion list for this region
    return gateway_upper in REGION_GATEWAY_EXCLUSIONS.get(region, set())

def is_gateway_completely_excluded(gateway_name: str) -> bool:
    """
    Check if a gateway should be completely removed from the database
    
    Args:
        gateway_name: Name of the gateway
    
    Returns:
        True if the gateway should be completely removed, False otherwise
    """
    # Normalize gateway name for case-insensitive comparison
    gateway_upper = gateway_name.upper()
    
    # Check if gateway is in the complete exclusion list
    return gateway_upper in GATEWAYS_TO_REMOVE

def get_excluded_gateways_for_region(region: str) -> Set[str]:
    """
    Get all gateways excluded for a specific region
    
    Args:
        region: Region name
    
    Returns:
        Set of gateway names excluded for the region
    """
    return REGION_GATEWAY_EXCLUSIONS.get(region, set())

def get_all_excluded_gateways() -> Set[str]:
    """
    Get all gateways that are completely excluded
    
    Returns:
        Set of gateway names that are completely excluded
    """
    return GATEWAYS_TO_REMOVE
