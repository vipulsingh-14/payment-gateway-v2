"""
Data Sync Service - Clean, scalable service for syncing gateway data
"""
from typing import Dict, List, Tuple
from datetime import datetime
from sqlalchemy.orm import Session
from app.models import Gateway, GatewayRegion, PaymentMethodType, RefreshHistory
from app.services.juspay_client import juspay_client, JuspayAPIError
from app.services.region_mapper import region_mapper
from app.core.exclusion_config import is_gateway_completely_excluded, get_all_excluded_gateways
from app.redis_client import redis_client
import logging

logger = logging.getLogger(__name__)


class SyncService:
    """
    Clean, scalable data synchronization service
    
    Features:
    - Atomic transactions
    - Error tracking
    - Cache invalidation
    - Progress logging
    """
    
    def __init__(self, db: Session):
        self.db = db
    
    def sync_all_gateways(self, refresh_type: str = "MANUAL") -> Dict:
        """
        Sync all gateways from Juspay API
        
        Args:
            refresh_type: Type of refresh (MANUAL, CRON, AUTO)
        
        Returns:
            Summary of sync operation
        """
        # Create refresh history record
        refresh_record = RefreshHistory(
            refresh_type=refresh_type,
            started_at=datetime.utcnow()
        )
        self.db.add(refresh_record)
        self.db.commit()
        
        try:
            # Fetch all gateway data from Juspay
            logger.info("Fetching gateway data from Juspay API...")
            gateway_data_list = juspay_client.get_all_gateway_details()
            
            processed = 0
            updated = 0
            failed = 0
            errors = []
            
            # First, remove any gateways that should be completely excluded
            self._remove_completely_excluded_gateways()
            
            for gateway_data in gateway_data_list:
                gateway_name = gateway_data.get('gateway', 'UNKNOWN')
                
                # Skip completely excluded gateways
                if is_gateway_completely_excluded(gateway_name):
                    logger.info(f"Skipping completely excluded gateway: {gateway_name}")
                    processed += 1
                    continue
                
                try:
                    self._sync_single_gateway(gateway_data)
                    processed += 1
                    updated += 1
                except Exception as e:
                    failed += 1
                    error_msg = f"{gateway_name}: {str(e)}"
                    errors.append(error_msg)
                    logger.error(f"Failed to sync {gateway_name}: {e}")
            
            # Update refresh record
            refresh_record.gateways_processed = processed
            refresh_record.gateways_updated = updated
            refresh_record.gateways_failed = failed
            refresh_record.completed_at = datetime.utcnow()
            refresh_record.status = "SUCCESS" if failed == 0 else "PARTIAL"
            refresh_record.error_log = errors if errors else None
            
            self.db.commit()
            
            # Clear cache
            redis_client.delete_pattern("gateway:*")
            redis_client.delete_pattern("region:*")
            redis_client.delete_pattern("filter:*")  # Clear filter options cache!
            
            logger.info(f"Sync complete: {updated} updated, {failed} failed")
            
            return {
                "status": refresh_record.status,
                "processed": processed,
                "updated": updated,
                "failed": failed,
                "errors": errors,
                "excluded": len(get_all_excluded_gateways())
            }
            
        except Exception as e:
            refresh_record.status = "FAILED"
            refresh_record.completed_at = datetime.utcnow()
            refresh_record.error_log = [str(e)]
            self.db.commit()
            
            logger.error(f"Sync failed: {e}")
            raise
    
    def _remove_completely_excluded_gateways(self):
        """
        Remove gateways that should be completely excluded from the database
        """
        excluded_gateways = get_all_excluded_gateways()
        
        if not excluded_gateways:
            return
            
        logger.info(f"Removing {len(excluded_gateways)} completely excluded gateways from database")
        
        for gateway_name in excluded_gateways:
            try:
                # Check if gateway exists
                gateway = self.db.query(Gateway).filter(
                    Gateway.gateway_name == gateway_name
                ).first()
                
                if gateway:
                    # Delete gateway (cascade will delete related records)
                    self.db.delete(gateway)
                    logger.info(f"Removed excluded gateway: {gateway_name}")
            except Exception as e:
                logger.error(f"Failed to remove excluded gateway {gateway_name}: {e}")
        
        # Commit changes
        self.db.commit()
    
    def _sync_single_gateway(self, gateway_data: Dict):
        """
        Sync a single gateway with region mapping
        
        Args:
            gateway_data: Gateway data from Juspay API
        """
        gateway_name = gateway_data.get('gateway', 'UNKNOWN')
        
        # Map gateway to regions
        region_mapping = region_mapper.map_gateway_to_regions(gateway_data)
        
        # Parse currencies
        currencies = region_mapper.collect_gateway_currencies(gateway_data)
        
        # Parse payment methods
        payment_methods = gateway_data.get('paymentMethods', [])
        
        # Upsert gateway
        gateway = self.db.query(Gateway).filter(
            Gateway.gateway_name == gateway_name
        ).first()
        
        if gateway:
            # Update existing
            gateway.supported_currencies = currencies
            gateway.payment_methods = payment_methods
            gateway.raw_data = gateway_data
            gateway.last_updated = datetime.utcnow()
        else:
            # Create new
            gateway = Gateway(
                gateway_name=gateway_name,
                supported_currencies=currencies,
                payment_methods=payment_methods,
                raw_data=gateway_data
            )
            self.db.add(gateway)
        
        self.db.flush()
        
        # Delete old regions
        self.db.query(GatewayRegion).filter(
            GatewayRegion.gateway_name == gateway_name
        ).delete()
        
        # Insert new regions
        for region, region_data in region_mapping['regions'].items():
            gateway_region = GatewayRegion(
                gateway_name=gateway_name,
                region=region,
                status=region_data['status'],
                reason=region_data['reason'],
                anchor_currencies=region_data['anchor_currencies'],
                all_currencies=region_data['all_currencies'],
                currency_count=region_data['currency_count']
            )
            self.db.add(gateway_region)
        
        # Delete old payment method types
        self.db.query(PaymentMethodType).filter(
            PaymentMethodType.gateway_name == gateway_name
        ).delete()
        
        # Insert payment method types
        for pm in payment_methods:
            pm_name = pm.get('name', '')
            pm_currencies_str = pm.get('supportedCurrencies', '[]')
            pm_currencies = region_mapper._parse_currencies(pm_currencies_str)
            
            # Use Juspay's actual type field (not manual guessing!)
            pm_type = pm.get('type', 'OTHER')
            
            # Convert Juspay types to our standard types
            pm_type = self._normalize_pm_type(pm_type)
            
            pm_type_record = PaymentMethodType(
                gateway_name=gateway_name,
                pm_type=pm_type,
                pm_name=pm_name,
                currencies=pm_currencies
            )
            self.db.add(pm_type_record)
        
        self.db.flush()
        logger.info(f"Synced gateway: {gateway_name}")
    
    def _normalize_pm_type(self, juspay_type: str) -> str:
        """
        Convert Juspay's payment method type to our standard types
        EXACT MAPPING of Juspay's actual types - NO HALLUCINATION!
        
        Args:
            juspay_type: Payment method type from Juspay API
        
        Returns:
            Normalized payment method type
        """
        if not juspay_type:
            return 'OTHER'
            
        juspay_upper = juspay_type.upper()
        
        # EXACT mappings based on Juspay's actual types
        type_mappings = {
            # Core payment types
            'CARD': 'CARD',
            'ATM_CARD': 'CARD',
            'CARD_QR': 'CARD',
            'WALLET': 'WALLET', 
            'UPI': 'UPI',
            'NB': 'NETBANKING',  # Juspay uses "NB" for netbanking!
            
            # Alternative payment methods
            'CONSUMER_FINANCE': 'BNPL',
            'CASH': 'CASH',
            'CRYPTO': 'CRYPTO',
            'OTC': 'OTC',
            'RTP': 'RTP',
            'VIRTUAL_ACCOUNT': 'VIRTUAL_ACCOUNT',
            'REWARD': 'REWARD',
            'MERCHANT_CONTAINER': 'MERCHANT_CONTAINER'
        }
        
        return type_mappings.get(juspay_upper, juspay_upper)  # Keep original if not mapped
    
    def _determine_pm_type(self, pm_name: str) -> str:
        """
        Determine payment method type from name
        
        Args:
            pm_name: Payment method name
        
        Returns:
            Payment method type category
        """
        pm_upper = pm_name.upper()
        
        # Net Banking (check first - most specific patterns)
        if any(nb in pm_upper for nb in ['NB_', 'NETBANKING', 'NET_BANKING', 'NETBANK']):
            return 'NETBANKING'
        
        # More netbanking patterns
        if any(bank in pm_upper for bank in ['_BANK', 'BANK_', 'BANKING']):
            return 'NETBANKING'
        
        # Card types
        if any(card in pm_upper for card in ['VISA', 'MASTERCARD', 'AMEX', 'CARD', 'DINERS', 'DISCOVER']):
            return 'CARD'
        
        # Wallets (expanded list)
        if any(wallet in pm_upper for wallet in [
            'WALLET', 'PAYTM', 'PHONEPE', 'GPAY', 'GOOGLEPAY', 'APPLE_PAY', 'GOOGLE_PAY',
            'AIRTELMONEY', 'AMAZONPAY', 'FREECHARGE', 'MOBIKWIK', 'OXIGEN', 'PAYUMONEY',
            'JIOPAY', 'YESBANK', 'JIOMONEY', 'OLAMONEY', 'CITRUSWALLET'
        ]):
            return 'WALLET'
        
        # UPI
        if 'UPI' in pm_upper:
            return 'UPI'
        
        # BNPL (expanded list)
        if any(bnpl in pm_upper for bnpl in [
            'BNPL', 'KLARNA', 'AFFIRM', 'AFTERPAY', 'CLEARPAY', 'PAYLATER', 'PAY_LATER',
            'EPAYLATER', 'LAZYPAY', 'SIMPL', 'ZESTMONEY', 'CREDITMUTUEL', 'FLEXMONEY',
            'EARLYSALARY', 'CAPITALFLOAT', 'BAJAJ', '_CLEMI', 'FLEXIPAY'
        ]):
            return 'BNPL'
        
        # Default
        return 'OTHER'
    
    def get_sync_status(self) -> Dict:
        """
        Get status of last sync operation
        
        Returns:
            Last sync status and statistics
        """
        last_refresh = self.db.query(RefreshHistory).order_by(
            RefreshHistory.started_at.desc()
        ).first()
        
        if not last_refresh:
            return {"status": "NO_SYNC_YET"}
        
        return {
            "status": last_refresh.status,
            "refresh_type": last_refresh.refresh_type,
            "started_at": last_refresh.started_at.isoformat(),
            "completed_at": last_refresh.completed_at.isoformat() if last_refresh.completed_at else None,
            "gateways_processed": last_refresh.gateways_processed,
            "gateways_updated": last_refresh.gateways_updated,
            "gateways_failed": last_refresh.gateways_failed,
            "errors": last_refresh.error_log
        }
