class MarketMatrixRAG:
    """
    CP Group Strategic RAG Engine.
    Maps market anomalies to high-fidelity retail constraints.
    """
    def __init__(self):
        # Professional Retail Strategy Knowledge Base (Mocked for Demo)
        self.rules = {
            "Poultry_Pricing": {
                "rule": "Maintain 8% premium over generic brands due to food safety certification.",
                "threshold": 0.08,
                "strategy": "Value-based Pricing"
            },
            "Egg_Promotion": {
                "rule": "Enable 'Daily Fresh' bundles only if inventory age < 48 hours.",
                "constraint": "Inventory Age < 48h",
                "action": "Flash Bundle"
            },
            "Competitor_Aldi": {
                "intel": "Aldi focus is low-SKU efficiency. Pivot to 'Convenience' (Ready-to-eat) if they drop raw meat prices.",
                "response": "Shift to RTE (Ready-to-eat) segment."
            },
            "Competitor_Metro": {
                "intel": "Metro targets bulk buyers. Match price only for packs > 1kg.",
                "constraint": "Quantity > 1kg"
            },
            "Global_Safety": {
                "constraint": "Never automate price drops below Gross Margin Floor (Current: 12%) without manual HQ approval."
            }
        }

    def get_relevant_context(self, incident_type: str, platform: str):
        """
        Retrieves strategic context based on incident type and platform.
        """
        context = []
        # General Saftey context
        context.append(self.rules["Global_Safety"]["constraint"])
        
        # Platform specific intel
        if platform in ["Aldi", "Metro"]:
            context.append(self.rules[f"Competitor_{platform}"]["intel"])
            
        # Incident specific rules
        if "Pricing" in incident_type:
            context.append(self.rules["Poultry_Pricing"]["rule"])
        elif "Inventory" in incident_type:
            context.append(self.rules["Egg_Promotion"]["rule"])
            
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
