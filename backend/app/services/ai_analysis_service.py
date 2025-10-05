"""
AI Regional Analysis Service

Provides functionality to analyze gateway regional presence using Juspay Grid API with Gemini Pro.
"""
import json
import logging
import requests
from datetime import datetime
from typing import Dict, List, Optional, Tuple, Any, Union
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AIRegionalAnalysis, AIAnalysisRefreshHistory, Gateway
from app.services.juspay_client import JuspayClient
from app import config

# Configure logging
logger = logging.getLogger(__name__)

class AIAnalysisService:
    """Service for AI-based regional analysis of payment gateways"""
    
    def __init__(self):
        """Initialize the AI Analysis Service with API credentials"""
        self.api_key = config.JUSPAY_GRID_API_KEY
        self.api_url = config.JUSPAY_GRID_URL
        self.model = config.JUSPAY_GRID_MODEL
        self.juspay_client = JuspayClient()
        
        # Regional definitions for analysis
        self.regions = {
            "SEA": ["Singapore", "Malaysia", "Indonesia", "Thailand", "Vietnam", 
                   "Philippines", "Myanmar", "Cambodia", "Laos", "Brunei", "Timor-Leste"],
            "MENA": ["United Arab Emirates", "Saudi Arabia", "Qatar", "Kuwait", "Bahrain", 
                    "Oman", "Egypt", "Morocco", "Tunisia", "Algeria", "Libya", "Jordan", 
                    "Lebanon", "Iraq", "Iran", "Israel", "Palestine", "Yemen", "Syria"],
            "APAC": ["Australia", "New Zealand", "Japan", "South Korea", "China", "Hong Kong", 
                    "Taiwan", "Macau", "Mongolia", "Papua New Guinea", "Fiji", 
                    "Solomon Islands", "Vanuatu", "Samoa", "Tonga"],
            "India": ["India"],
            "LATAM": ["Brazil", "Mexico", "Argentina", "Colombia", "Chile", "Peru", 
                     "Venezuela", "Ecuador", "Guatemala", "Cuba", "Dominican Republic", 
                     "Bolivia", "Haiti", "Honduras", "Paraguay", "Costa Rica", "Panama", 
                     "Uruguay", "El Salvador", "Nicaragua"],
            "Europe": ["United Kingdom", "Germany", "France", "Italy", "Spain", "Netherlands", 
                      "Belgium", "Poland", "Sweden", "Austria", "Denmark", "Finland", "Norway", 
                      "Ireland", "Switzerland", "Portugal", "Greece", "Czech Republic", 
                      "Romania", "Hungary", "Ukraine", "Slovakia", "Croatia", "Bulgaria", 
                      "Serbia", "Lithuania", "Latvia", "Estonia", "Luxembourg", "Malta", 
                      "Cyprus", "Iceland"]
        }
        
        # Currency to country/region mapping
        self.currency_regions = {
            # SEA currencies
            "SGD": "Singapore",
            "MYR": "Malaysia",
            "IDR": "Indonesia",
            "THB": "Thailand", 
            "VND": "Vietnam",
            "PHP": "Philippines",
            "MMK": "Myanmar",
            "KHR": "Cambodia",
            "LAK": "Laos",
            "BND": "Brunei",
            
            # MENA currencies
            "AED": "United Arab Emirates",
            "SAR": "Saudi Arabia", 
            "QAR": "Qatar",
            "KWD": "Kuwait",
            "BHD": "Bahrain",
            "OMR": "Oman",
            "EGP": "Egypt",
            "MAD": "Morocco",
            "TND": "Tunisia",
            "DZD": "Algeria",
            "LYD": "Libya",
            "JOD": "Jordan",
            "LBP": "Lebanon",
            "IQD": "Iraq",
            "IRR": "Iran",
            "ILS": "Israel",
            "YER": "Yemen",
            "SYP": "Syria",
            
            # APAC currencies
            "AUD": "Australia",
            "NZD": "New Zealand",
            "JPY": "Japan",
            "KRW": "South Korea",
            "CNY": "China",
            "HKD": "Hong Kong",
            "TWD": "Taiwan",
            "MOP": "Macau",
            "MNT": "Mongolia",
            "PGK": "Papua New Guinea",
            "FJD": "Fiji",
            "SBD": "Solomon Islands",
            "VUV": "Vanuatu",
            "WST": "Samoa",
            "TOP": "Tonga",
            
            # India currency
            "INR": "India",
            
            # LATAM currencies
            "BRL": "Brazil",
            "MXN": "Mexico",
            "ARS": "Argentina",
            "COP": "Colombia",
            "CLP": "Chile",
            "PEN": "Peru",
            "VES": "Venezuela",
            "GTQ": "Guatemala",
            "CUP": "Cuba",
            "DOP": "Dominican Republic",
            "BOB": "Bolivia",
            "HTG": "Haiti",
            "HNL": "Honduras",
            "PYG": "Paraguay",
            "CRC": "Costa Rica",
            "PAB": "Panama",
            "UYU": "Uruguay",
            "SVC": "El Salvador",
            "NIO": "Nicaragua",
            
            # European currencies
            "GBP": "United Kingdom",
            "EUR": ["Germany", "France", "Italy", "Spain", "Netherlands", 
                   "Belgium", "Austria", "Finland", "Ireland", "Portugal", 
                   "Greece", "Slovakia", "Latvia", "Lithuania", "Estonia", 
                   "Slovenia", "Luxembourg", "Malta", "Cyprus"],
            "PLN": "Poland",
            "SEK": "Sweden",
            "DKK": "Denmark",
            "NOK": "Norway",
            "CHF": "Switzerland",
            "CZK": "Czech Republic",
            "RON": "Romania",
            "HUF": "Hungary",
            "UAH": "Ukraine",
            "HRK": "Croatia",
            "BGN": "Bulgaria",
            "RSD": "Serbia",
            "ISK": "Iceland"
        }
        
    def _call_gemini_api(self, prompt: str) -> Dict[str, Any]:
        """
        Call the Juspay Grid API with Gemini Pro model
        
        Args:
            prompt: The text prompt to send to the model
            
        Returns:
            Dictionary containing the API response
            
        Raises:
            Exception: If the API call fails
        """
        try:
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
                "Accept": "application/json"
            }
            
            # Updated payload format for Juspay Grid API with Gemini Pro
            data = {
                "model": self.model,
                "messages": [
                    {
                        "role": "user", 
                        "content": prompt
                    }
                ],
                "max_tokens": 10000,  # Increased to 10,000 to handle detailed regional analysis
                "temperature": 0.1,
                "stream": False
            }
            
            response = requests.post(
                f"{self.api_url}/v1/chat/completions", 
                headers=headers,
                json=data,
                timeout=60
            )
            
            if response.status_code != 200:
                logger.error(f"Gemini API error: {response.status_code} {response.text}")
                return {"error": f"API error: {response.status_code}", "detail": response.text}
                
            return response.json()
            
        except Exception as e:
            logger.exception(f"Error calling Gemini API: {str(e)}")
            return {"error": f"Exception: {str(e)}"}

    def _extract_structured_data(self, text: str) -> Dict[str, Any]:
        """
        Extract structured data from the model response
        
        Args:
            text: The text response from the model
            
        Returns:
            Dictionary containing the structured data
        """
        try:
            # First try to extract JSON directly if the model provided it
            start_idx = text.find('{')
            end_idx = text.rfind('}')
            
            if start_idx != -1 and end_idx != -1:
                json_str = text[start_idx:end_idx+1]
                try:
                    data = json.loads(json_str)
                    # If we have a properly formatted response with the expected fields
                    if "summary" in data and "regional_presence" in data:
                        # Extract regional data in the expected format
                        result = {
                            "analysis_data": data,  # Store the entire parsed JSON
                            "sea_countries": self._extract_countries(data, "SEA"),
                            "mena_countries": self._extract_countries(data, "MENA"),
                            "apac_countries": self._extract_countries(data, "APAC"),
                            "india_presence": {"present": self._region_present(data, "India"), 
                                              "details": self._get_region_note(data, "India")},
                            "latam_countries": self._extract_countries(data, "LATAM"),
                            "europe_countries": self._extract_countries(data, "Europe"),
                            "other_regions": [],
                            "confidence_score": data.get("confidence_score", 0),
                            "analysis_summary": data.get("summary", "")
                        }
                        return result
                    
                    # Otherwise, return the raw JSON data
                    return {
                        "analysis_data": data,
                        "confidence_score": data.get("confidence_score", 0),
                        "analysis_summary": data.get("summary", "")
                    }
                except json.JSONDecodeError:
                    # If direct extraction fails, continue with fallback parsing
                    logger.warning(f"Failed to parse JSON from model response, using fallback parsing")
                    pass
            
            # Fallback: Parse region sections from text
            result = {
                "sea_countries": [],
                "mena_countries": [],
                "apac_countries": [],
                "india_presence": {"present": False, "details": None},
                "latam_countries": [],
                "europe_countries": [],
                "other_regions": [],
                "confidence_score": 0,
                "analysis_summary": ""
            }
            
            # Extract regional information
            regions = ["SEA", "MENA", "APAC", "India", "LATAM", "Europe"]
            current_region = None
            
            for line in text.split('\n'):
                line = line.strip()
                if not line:
                    continue
                    
                # Check if line starts with a region header
                for region in regions:
                    if line.startswith(f"{region}:") or line.startswith(f"# {region}") or line.startswith(f"## {region}"):
                        current_region = region.lower()
                        break
                        
                if current_region and ":" in line and not line.startswith(f"{current_region}:"):
                    parts = line.split(":", 1)
                    country = parts[0].strip()
                    details = parts[1].strip() if len(parts) > 1 else ""
                    
                    if current_region == "sea":
                        result["sea_countries"].append({"country": country, "details": details})
                    elif current_region == "mena":
                        result["mena_countries"].append({"country": country, "details": details})
                    elif current_region == "apac":
                        result["apac_countries"].append({"country": country, "details": details})
                    elif current_region == "india":
                        result["india_presence"] = {"present": True, "details": details}
                    elif current_region == "latam":
                        result["latam_countries"].append({"country": country, "details": details})
                    elif current_region == "europe":
                        result["europe_countries"].append({"country": country, "details": details})
            
            # Extract confidence score if available
            if "confidence" in text.lower():
                confidence_lines = [line for line in text.split('\n') if "confidence" in line.lower()]
                if confidence_lines:
                    for line in confidence_lines:
                        if ":" in line:
                            try:
                                score_text = line.split(":", 1)[1].strip()
                                # Extract numbers from text
                                score = ''.join(c for c in score_text if c.isdigit())
                                if score:
                                    result["confidence_score"] = int(score)
                                    break
                            except:
                                continue
            
            # Extract or generate summary
            summary_section = text.lower().find("summary")
            if summary_section != -1:
                # Extract the summary paragraph
                summary_text = text[summary_section:]
                end_of_summary = summary_text.find('\n\n')
                if end_of_summary != -1:
                    result["analysis_summary"] = summary_text[:end_of_summary].strip()
                else:
                    result["analysis_summary"] = summary_text.strip()
            else:
                # Use the first paragraph as summary
                paragraphs = [p for p in text.split('\n\n') if p.strip()]
                if paragraphs:
                    result["analysis_summary"] = paragraphs[0].strip()
            
            return result
            
        except Exception as e:
            logger.exception(f"Error extracting structured data: {str(e)}")
            return {
                "error": f"Failed to extract structured data: {str(e)}",
                "raw_text": text
            }
    
    def _extract_countries(self, data: Dict, region_key: str) -> List[Dict]:
        """Extract countries from the regional_presence data structure"""
        countries = []
        if "regional_presence" in data and region_key in data["regional_presence"]:
            region_data = data["regional_presence"][region_key]
            if region_data.get("presence", False) and "countries" in region_data:
                for country in region_data["countries"]:
                    countries.append({
                        "country": country.get("country", ""),
                        "details": country.get("evidence", "")
                    })
        return countries
    
    def _region_present(self, data: Dict, region_key: str) -> bool:
        """Check if a region is present in the data"""
        if "regional_presence" in data and region_key in data["regional_presence"]:
            return data["regional_presence"][region_key].get("presence", False)
        return False
    
    def _get_region_note(self, data: Dict, region_key: str) -> str:
        """Get the note for a region from the data"""
        if "regional_presence" in data and region_key in data["regional_presence"]:
            return data["regional_presence"][region_key].get("note", "")
        return ""

    def _build_analysis_prompt(self, gateway: Dict[str, Any]) -> str:
        """
        Build a detailed prompt for the Gemini Pro model
        
        Args:
            gateway: Gateway data including name only
            
        Returns:
            Formatted prompt string
        """
        gateway_name = gateway.get("gateway_name", "Unknown Gateway")
        
        json_template = """
{
  "summary": "Overall analysis of the gateway's regional presence",
  "confidence_score": 70,
  "regional_presence": {
    "SEA": {
      "presence": true,
      "countries": [
        {"country": "Singapore", "evidence": "Reason for inclusion"},
        {"country": "Malaysia", "evidence": "Reason for inclusion"}
      ],
      "note": "Overall assessment of presence in this region"
    },
    "MENA": {"presence": true, "countries": [], "note": ""},
    "APAC": {"presence": true, "countries": [], "note": ""},
    "India": {"presence": true, "countries": [], "note": ""},
    "LATAM": {"presence": true, "countries": [], "note": ""},
    "Europe": {"presence": true, "countries": [], "note": ""}
  }
}
"""
        
        prompt = f"""
        You are an expert payment gateway analyst. Analyze the regional presence of the payment gateway named {gateway_name}.
        
        Based on your knowledge of payment gateways, analyze the gateway's presence in these specific regions:
        1. SEA (Southeast Asia): Singapore, Malaysia, Indonesia, Thailand, Vietnam, Philippines, etc.
        2. MENA (Middle East & North Africa): UAE, Saudi Arabia, Egypt, etc.
        3. APAC (Asia-Pacific): Australia, Japan, South Korea, etc.
        4. India: Specifically analyze if the gateway operates in India
        5. LATAM (Latin America): Brazil, Mexico, Argentina, etc.
        6. Europe: UK, Germany, France, etc.
        
        For each region where the gateway has presence, list the specific countries it operates in.
        
        Format your response with clear sections for each region. For each region, list the countries and provide a brief note about the evidence for inclusion.
        
        For your response, use this JSON format:
        
{json_template}
        
        Focus on accuracy in your analysis. If you don't have sufficient information about a gateway's presence in a region, indicate lower confidence and explain your reasoning.
        """
        
        return prompt
    
    def get_regional_analysis(
        self, 
        gateway_name: str, 
        db: Session,
        force_refresh: bool = False,
        triggered_by: str = "system"
    ) -> Dict[str, Any]:
        """
        Get regional analysis for a gateway, either from database or by generating a new analysis
        
        Args:
            gateway_name: Name of the gateway to analyze
            db: Database session
            force_refresh: Whether to force refresh the analysis
            triggered_by: User or system that triggered the analysis
            
        Returns:
            Analysis results
        """
        # Check if analysis exists and is not forced to refresh
        if not force_refresh:
            existing_analysis = db.query(AIRegionalAnalysis).filter(
                AIRegionalAnalysis.gateway_name == gateway_name
            ).first()
            
            if existing_analysis:
                return {
                    "gateway_name": gateway_name,
                    "sea_countries": existing_analysis.sea_countries,
                    "mena_countries": existing_analysis.mena_countries,
                    "apac_countries": existing_analysis.apac_countries,
                    "india_presence": existing_analysis.india_presence,
                    "latam_countries": existing_analysis.latam_countries,
                    "europe_countries": existing_analysis.europe_countries,
                    "other_regions": existing_analysis.other_regions,
                    "confidence_score": existing_analysis.confidence_score,
                    "analysis_summary": existing_analysis.analysis_summary,
                    "updated_at": existing_analysis.updated_at,
                    "is_cached": True
                }
        
        # If no analysis exists or refresh is forced, generate a new one
        return self.analyze_gateway_regions(gateway_name, db, triggered_by)
    
    def analyze_gateway_regions(
        self, 
        gateway_name: str, 
        db: Session,
        triggered_by: str = "system"
    ) -> Dict[str, Any]:
        """
        Perform AI analysis on a gateway's regional presence
        
        Args:
            gateway_name: Name of the gateway to analyze
            db: Database session
            triggered_by: User or system that triggered the analysis
            
        Returns:
            Analysis results
        """
        # Create refresh history entry
        refresh_history = AIAnalysisRefreshHistory(
            gateway_name=gateway_name,
            refresh_type="MANUAL" if triggered_by != "system" else "SCHEDULED",
            triggered_by=triggered_by,
            started_at=datetime.utcnow(),
            status="IN_PROGRESS"
        )
        db.add(refresh_history)
        db.commit()
        
        try:
            # Get gateway data from database
            gateway = db.query(Gateway).filter(Gateway.gateway_name == gateway_name).first()
            if not gateway:
                refresh_history.status = "FAILED"
                refresh_history.error_message = f"Gateway {gateway_name} not found"
                refresh_history.completed_at = datetime.utcnow()
                db.commit()
                return {"error": f"Gateway {gateway_name} not found"}
            
            # Convert SQLAlchemy model to dict
            gateway_data = {
                "gateway_name": gateway.gateway_name,
                "supported_currencies": gateway.supported_currencies,
                "payment_methods": gateway.payment_methods
            }
            
            # Build prompt and call API
            prompt = self._build_analysis_prompt(gateway_data)
            api_response = self._call_gemini_api(prompt)
            
            if "error" in api_response:
                refresh_history.status = "FAILED"
                refresh_history.error_message = api_response["error"]
                refresh_history.completed_at = datetime.utcnow()
                db.commit()
                return api_response
            
            # Extract response text and usage from the updated API response structure
            try:
                # New response format for chat completions API
                response_text = api_response.get("choices", [{}])[0].get("message", {}).get("content", "")
                tokens_used = api_response.get("usage", {}).get("total_tokens", 0)
            except (IndexError, KeyError) as e:
                logger.error(f"Error parsing API response: {str(e)}")
                response_text = "Failed to parse API response"
                tokens_used = 0
            
            # Process the response
            analysis_data = self._extract_structured_data(response_text)
            
            # If there was an error in extraction, log it but continue with raw text
            if "error" in analysis_data:
                logger.error(f"Error extracting structured data: {analysis_data['error']}")
                # Create a basic analysis from the raw text
                analysis_data = {
                    "sea_countries": [],
                    "mena_countries": [],
                    "apac_countries": [],
                    "india_presence": {"present": False, "details": None},
                    "latam_countries": [],
                    "europe_countries": [],
                    "other_regions": [],
                    "confidence_score": 0,
                    "analysis_summary": "Analysis extraction failed, please see raw text.",
                    "raw_text": response_text
                }
            
            # Update existing analysis or create new one
            existing_analysis = db.query(AIRegionalAnalysis).filter(
                AIRegionalAnalysis.gateway_name == gateway_name
            ).first()
            
            if existing_analysis:
                existing_analysis.sea_countries = analysis_data.get("sea_countries", [])
                existing_analysis.mena_countries = analysis_data.get("mena_countries", [])
                existing_analysis.apac_countries = analysis_data.get("apac_countries", [])
                existing_analysis.india_presence = analysis_data.get("india_presence", {})
                existing_analysis.latam_countries = analysis_data.get("latam_countries", [])
                existing_analysis.europe_countries = analysis_data.get("europe_countries", [])
                existing_analysis.other_regions = analysis_data.get("other_regions", [])
                existing_analysis.confidence_score = analysis_data.get("confidence_score", 0)
                existing_analysis.analysis_summary = analysis_data.get("analysis_summary", "")
                existing_analysis.analysis_data = {"raw_text": response_text, **analysis_data}
                existing_analysis.updated_at = datetime.utcnow()
                existing_analysis.last_refreshed_by = triggered_by
            else:
                new_analysis = AIRegionalAnalysis(
                    gateway_name=gateway_name,
                    sea_countries=analysis_data.get("sea_countries", []),
                    mena_countries=analysis_data.get("mena_countries", []),
                    apac_countries=analysis_data.get("apac_countries", []),
                    india_presence=analysis_data.get("india_presence", {}),
                    latam_countries=analysis_data.get("latam_countries", []),
                    europe_countries=analysis_data.get("europe_countries", []),
                    other_regions=analysis_data.get("other_regions", []),
                    confidence_score=analysis_data.get("confidence_score", 0),
                    analysis_summary=analysis_data.get("analysis_summary", ""),
                    analysis_data={"raw_text": response_text, **analysis_data},
                    last_refreshed_by=triggered_by
                )
                db.add(new_analysis)
            
            # Update refresh history
            refresh_history.status = "SUCCESS"
            refresh_history.completed_at = datetime.utcnow()
            refresh_history.tokens_used = tokens_used
            db.commit()
            
            # Return results
            return {
                "gateway_name": gateway_name,
                "sea_countries": analysis_data.get("sea_countries", []),
                "mena_countries": analysis_data.get("mena_countries", []),
                "apac_countries": analysis_data.get("apac_countries", []),
                "india_presence": analysis_data.get("india_presence", {}),
                "latam_countries": analysis_data.get("latam_countries", []),
                "europe_countries": analysis_data.get("europe_countries", []),
                "other_regions": analysis_data.get("other_regions", []),
                "confidence_score": analysis_data.get("confidence_score", 0),
                "analysis_summary": analysis_data.get("analysis_summary", ""),
                "updated_at": datetime.utcnow(),
                "is_cached": False
            }
            
        except Exception as e:
            logger.exception(f"Error analyzing gateway regions: {str(e)}")
            
            # Update refresh history with error
            refresh_history.status = "FAILED"
            refresh_history.error_message = str(e)
            refresh_history.completed_at = datetime.utcnow()
            db.commit()
            
            return {"error": f"Analysis failed: {str(e)}"}
    
    def refresh_all_gateway_analyses(self, db: Session, triggered_by: str = "system") -> Dict[str, Any]:
        """
        Refresh analysis for all gateways
        
        Args:
            db: Database session
            triggered_by: User or system that triggered the refresh
            
        Returns:
            Results summary
        """
        gateways = db.query(Gateway).all()
        results = {
            "total": len(gateways),
            "successful": 0,
            "failed": 0,
            "details": []
        }
        
        for gateway in gateways:
            try:
                result = self.analyze_gateway_regions(gateway.gateway_name, db, triggered_by)
                if "error" not in result:
                    results["successful"] += 1
                else:
                    results["failed"] += 1
                    
                results["details"].append({
                    "gateway_name": gateway.gateway_name,
                    "status": "SUCCESS" if "error" not in result else "FAILED",
                    "error": result.get("error")
                })
                
            except Exception as e:
                results["failed"] += 1
                results["details"].append({
                    "gateway_name": gateway.gateway_name,
                    "status": "FAILED",
                    "error": str(e)
                })
        
        return results

# Create singleton instance
ai_analysis_service = AIAnalysisService()
