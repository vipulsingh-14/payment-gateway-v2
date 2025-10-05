"""
Database Models
"""
from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey, Index, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base


class Gateway(Base):
    """Gateway model - stores gateway information"""
    __tablename__ = "gateways"
    
    id = Column(Integer, primary_key=True, index=True)
    gateway_name = Column(String(100), unique=True, nullable=False, index=True)
    supported_currencies = Column(JSON, nullable=False)  # List of currency codes
    payment_methods = Column(JSON, nullable=False)  # List of payment method objects
    raw_data = Column(JSON)  # Full API response for reference
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    regions = relationship("GatewayRegion", back_populates="gateway", cascade="all, delete-orphan")
    payment_method_types = relationship("PaymentMethodType", back_populates="gateway", cascade="all, delete-orphan")
    ai_analysis = relationship("AIRegionalAnalysis", back_populates="gateway", cascade="all, delete-orphan", uselist=False)
    
    def __repr__(self):
        return f"<Gateway {self.gateway_name}>"


class GatewayRegion(Base):
    """Gateway-Region mapping - computed from currencies"""
    __tablename__ = "gateway_regions"
    
    id = Column(Integer, primary_key=True, index=True)
    gateway_name = Column(String(100), ForeignKey("gateways.gateway_name", ondelete="CASCADE"), nullable=False)
    region = Column(String(50), nullable=False, index=True)
    status = Column(String(20), nullable=False)  # 'CONFIRMED'
    reason = Column(String(50), nullable=False)  # 'ANCHOR_CURRENCY', 'MULTI_CURRENCY', 'SINGLE_CURRENCY_GATEWAY'
    anchor_currencies = Column(JSON)  # List of anchor currencies found
    all_currencies = Column(JSON)  # All currencies from this region
    currency_count = Column(Integer)
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    gateway = relationship("Gateway", back_populates="regions")
    
    # Composite unique constraint
    __table_args__ = (
        Index('idx_gateway_region', 'gateway_name', 'region', unique=True),
        Index('idx_region_lookup', 'region'),
    )
    
    def __repr__(self):
        return f"<GatewayRegion {self.gateway_name} - {self.region}>"


class PaymentMethodType(Base):
    """Payment Method Types - for filtering"""
    __tablename__ = "payment_method_types"
    
    id = Column(Integer, primary_key=True, index=True)
    gateway_name = Column(String(100), ForeignKey("gateways.gateway_name", ondelete="CASCADE"), nullable=False)
    pm_type = Column(String(50), nullable=False, index=True)  # 'CARD', 'UPI', 'WALLET', etc.
    pm_name = Column(String(100), nullable=False)  # Actual payment method name
    currencies = Column(JSON)  # Currencies supported by this PM
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    gateway = relationship("Gateway", back_populates="payment_method_types")
    
    # Indexes
    __table_args__ = (
        Index('idx_pm_type_gateway', 'pm_type', 'gateway_name'),
        Index('idx_gateway_pm', 'gateway_name'),
    )
    
    def __repr__(self):
        return f"<PaymentMethodType {self.gateway_name} - {self.pm_type}>"


class RefreshHistory(Base):
    """Refresh history - audit trail for data syncs"""
    __tablename__ = "refresh_history"
    
    id = Column(Integer, primary_key=True, index=True)
    refresh_type = Column(String(20), nullable=False)  # 'MANUAL', 'CRON', 'AUTO'
    gateways_processed = Column(Integer, default=0)
    gateways_updated = Column(Integer, default=0)
    gateways_failed = Column(Integer, default=0)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
    status = Column(String(20))  # 'SUCCESS', 'FAILED', 'PARTIAL'
    error_log = Column(JSON)  # List of errors if any
    
    def __repr__(self):
        return f"<RefreshHistory {self.refresh_type} - {self.status}>"


class AIRegionalAnalysis(Base):
    """AI Regional Analysis model - stores analysis results from Gemini Pro"""
    __tablename__ = "ai_regional_analysis"
    
    id = Column(Integer, primary_key=True, index=True)
    gateway_name = Column(String(100), ForeignKey("gateways.gateway_name", ondelete="CASCADE"), nullable=False, unique=True)
    
    # Regional presence data
    sea_countries = Column(JSON)  # Southeast Asia countries
    mena_countries = Column(JSON)  # Middle East & North Africa countries
    apac_countries = Column(JSON)  # Asia-Pacific countries
    india_presence = Column(JSON)  # India presence details
    latam_countries = Column(JSON)  # Latin America countries
    europe_countries = Column(JSON)  # European countries
    other_regions = Column(JSON)  # Other identified regions
    
    # Metadata
    confidence_score = Column(Integer)  # AI confidence (0-100)
    analysis_summary = Column(Text)  # Summary text
    analysis_data = Column(JSON)  # Full analysis data
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_refreshed_by = Column(String(100))  # User who triggered refresh
    
    # Relationships
    gateway = relationship("Gateway", back_populates="ai_analysis")
    
    def __repr__(self):
        return f"<AIRegionalAnalysis {self.gateway_name}>"


class AIAnalysisRefreshHistory(Base):
    """AI Analysis Refresh history - audit trail for AI analysis refreshes"""
    __tablename__ = "ai_analysis_refresh_history"
    
    id = Column(Integer, primary_key=True, index=True)
    gateway_name = Column(String(100), ForeignKey("gateways.gateway_name", ondelete="CASCADE"), nullable=False)
    refresh_type = Column(String(20), nullable=False)  # 'MANUAL', 'SCHEDULED'
    triggered_by = Column(String(100))  # User who triggered the refresh
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
    status = Column(String(20))  # 'SUCCESS', 'FAILED'
    tokens_used = Column(Integer)  # Tokens consumed by LLM
    error_message = Column(Text)  # Error message if failed
    
    def __repr__(self):
        return f"<AIAnalysisRefreshHistory {self.gateway_name} - {self.refresh_type}>"
