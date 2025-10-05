"""
Cron Job Script - Automated 3-day refresh
"""
import sys
sys.path.insert(0, '..')

from app.database import SessionLocal
from app.services.sync_service import SyncService
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def run_cron_refresh():
    """Run automated refresh from cron job"""
    logger.info("Starting cron refresh...")
    
    db = SessionLocal()
    try:
        sync_service = SyncService(db)
        result = sync_service.sync_all_gateways(refresh_type="CRON")
        
        logger.info(f"Cron refresh completed:")
        logger.info(f"  Status: {result['status']}")
        logger.info(f"  Processed: {result['processed']}")
        logger.info(f"  Updated: {result['updated']}")
        logger.info(f"  Failed: {result['failed']}")
        
        if result['errors']:
            logger.warning(f"  Errors: {result['errors']}")
        
        return result['status'] in ['SUCCESS', 'PARTIAL']
        
    except Exception as e:
        logger.error(f"Cron refresh failed: {e}")
        return False
    finally:
        db.close()


if __name__ == "__main__":
    success = run_cron_refresh()
    sys.exit(0 if success else 1)
