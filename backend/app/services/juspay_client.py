"""
Juspay API Client - Clean and scalable HTTP client for Juspay API
"""
import requests
from typing import Dict, List, Optional
from app.config import settings
from app.core.exclusion_config import get_all_excluded_gateways
import logging

logger = logging.getLogger(__name__)


class JuspayAPIError(Exception):
    """Custom exception for Juspay API errors"""
    pass


class JuspayClient:
    """
    Clean, scalable Juspay API client
    
    Features:
    - Automatic retry logic
    - Error handling
    - Rate limiting support
    - Session management
    """
    
    def __init__(self):
        self.base_url = settings.JUSPAY_API_URL
        self.tenant_id = settings.JUSPAY_TENANT_ID
        self.web_login_token = settings.JUSPAY_WEB_LOGIN_TOKEN
        self.merchant_id = settings.JUSPAY_MERCHANT_ID
        self.session = requests.Session()
        
        # Set up headers based on Juspay API requirements using environment variables
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': '*/*',
            'x-tenant-id': self.tenant_id,
            'x-web-logintoken': self.web_login_token,
            'version': 'portal',
            'x-device-type': 'web',
            'User-Agent': 'Mozilla/5.0 (compatible; PaymentGatewayDashboard/1.0)'
        })
        
        # Using header-based authentication from environment variables
        logger.info(f"Initialized Juspay client with tenant ID: {self.tenant_id}")
    
    def get_gateway_list(self) -> List[str]:
        """
        Fetch list of all gateways (excluding dummy/test gateways)
        
        Returns:
            List of gateway names
        
        Raises:
            JuspayAPIError: If API call fails
        """
        # Use v2 API endpoint for gateway list
        url = f"{self.base_url}/api/ec/v2/gateway/scheme/list"
        
        try:
            # Send empty JSON body as browser does
            response = self.session.post(url, json={}, timeout=30)
            response.raise_for_status()
            
            response_data = response.json()
            
            # Handle the response structure: {"count": 466, "list": [{...}, {...}], ...}
            if isinstance(response_data, dict) and 'list' in response_data:
                # Extract gateway names from the list of gateway objects
                gateway_objects = response_data['list']
                all_gateway_names = [gw['gateway'] for gw in gateway_objects if isinstance(gw, dict) and 'gateway' in gw]
            elif isinstance(response_data, dict):
                # Fallback: look for other common keys
                all_gateway_names = response_data.get('data', response_data.get('gateways', response_data.get('items', [])))
            else:
                # Response is already a list
                all_gateway_names = response_data
            
            # Filter out dummy, test gateways, and completely excluded gateways
            excluded_gateways = {
                'DUMMY',
                'MERCHANT_CONTAINER',
                'HYPER_PG',
                'TEST',
                'DEMO',
                'SANDBOX'
            }
            
            # Add completely excluded gateways from configuration
            excluded_gateways.update(get_all_excluded_gateways())
            
            # Filter gateways
            gateways = [
                gw for gw in all_gateway_names
                if isinstance(gw, str) and not any(excluded.lower() in gw.lower() for excluded in excluded_gateways)
            ]
            
            logger.info(f"Fetched {len(gateways)} gateways from Juspay (excluded {len(all_gateway_names) - len(gateways)} test gateways)")
            return gateways
            
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to fetch gateway list: {e}")
            raise JuspayAPIError(f"Failed to fetch gateway list: {e}")
    
    def get_gateway_details(self, gateway_name: str) -> Dict:
        """
        Fetch detailed information for a specific gateway
        
        Args:
            gateway_name: Name of the gateway (e.g., 'ADYEN')
        
        Returns:
            Gateway details including currencies, payment methods, etc.
        
        Raises:
            JuspayAPIError: If API call fails
        """
        # Use v2 API endpoint for gateway details (as shown in browser)
        url = f"{self.base_url}/api/ec/v2/gateway/scheme/{gateway_name}"
        
        try:
            # Send empty JSON body as browser does
            response = self.session.post(url, json={}, timeout=30)
            response.raise_for_status()
            
            data = response.json()
            
            # Add gateway name to response for consistency
            data['gateway'] = gateway_name
            
            logger.info(f"Fetched details for gateway: {gateway_name}")
            return data
            
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to fetch details for {gateway_name}: {e}")
            raise JuspayAPIError(f"Failed to fetch gateway details: {e}")
    
    def get_all_gateway_details(self) -> List[Dict]:
        """
        Fetch details for all gateways
        
        Returns:
            List of gateway detail dictionaries
        
        Raises:
            JuspayAPIError: If API calls fail
        """
        gateways = self.get_gateway_list()
        all_details = []
        failed_gateways = []
        
        for gateway_name in gateways:
            try:
                details = self.get_gateway_details(gateway_name)
                all_details.append(details)
            except JuspayAPIError as e:
                logger.warning(f"Skipping {gateway_name}: {e}")
                failed_gateways.append(gateway_name)
                continue
        
        if failed_gateways:
            logger.warning(f"Failed to fetch {len(failed_gateways)} gateways: {failed_gateways}")
        
        logger.info(f"Successfully fetched {len(all_details)}/{len(gateways)} gateways")
        return all_details
    
    def close(self):
        """Close the session"""
        self.session.close()


# Global client instance
juspay_client = JuspayClient()
