import sys
import os
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

from db_manager import get_policies

class MarketMatrixRAG:
    """
    CP Group Strategic RAG Engine.
    Maps market anomalies to high-fidelity retail constraints from the database.
    """
    def __init__(self):
        # Professional Retail Strategy Knowledge Base (Mocked for Demo)
        # Replaced with dynamic fetch
        pass

    def get_relevant_context(self, incident_type: str, platform: str):
        """
        Retrieves strategic context based on incident type and platform.
        """
        policies = get_policies()
        context = []
        
        # We try to apply database policies first
        if "Dimension_Price" in policies and "Pricing" in incident_type:
            context.append(policies["Dimension_Price"])
        if "Dimension_Inventory" in policies and "Inventory" in incident_type:
            context.append(policies["Dimension_Inventory"])
        if "Dimension_Competitor" in policies:
            context.append(policies["Dimension_Competitor"])
        if "Dimension_Trend" in policies:
            context.append(policies["Dimension_Trend"])
            
        # Add all policies as general context for the LLM
        if not context:
            context = list(policies.values())
            
        return "\n".join([f"- {c}" for c in context])

    def analyze(self, alert_data):
        # Traditional analysis logic (Internal fallback)
        ptype = alert_data.get("type", "General")
        platform = alert_data.get("platform", "All")
        
        ctx = self.get_relevant_context(ptype, platform)
        
        return {
            "grounding_context": ctx,
            "fidelity_score": "1.0 (Direct Mapping)"
        }
