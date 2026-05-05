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
        policies_list = get_policies()
        context = []
        
        # Convert list to dict for compatibility if needed, or iterate
        for p in policies_list:
            dim = p["dimension"]
            rule = p["rule"]
            if "Dimension_Price" in dim and "Pricing" in incident_type:
                context.append(rule)
            elif "Dimension_Inventory" in dim and "Inventory" in incident_type:
                context.append(rule)
            elif "Dimension_Competitor" in dim:
                context.append(rule)
            elif "Dimension_Trend" in dim:
                context.append(rule)
            
        # Add all policies as general context for the LLM
        if not context:
            context = [p["rule"] for p in policies_list]
            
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
