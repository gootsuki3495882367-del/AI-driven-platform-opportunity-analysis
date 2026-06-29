import sys
import os
import time
import json
import hashlib

current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

from db_manager import get_policies, get_store_state, get_all_skus

# ---------------------------------------------------------------------------
# Lightweight vector search using built-in Python
# Falls back gracefully if chromadb is not installed
# ---------------------------------------------------------------------------
_USE_VECTOR = False
_collection = None

try:
    import chromadb
    _chroma_client = chromadb.Client()
    _collection = _chroma_client.get_or_create_collection(
        name="cp_policies",
        metadata={"hnsw:space": "cosine"}
    )
    _USE_VECTOR = True
except ImportError:
    pass
except Exception:
    pass


class MarketMatrixRAG:
    """
    CP Group Strategic RAG Engine v2.
    Supports:
      - Keyword-based context retrieval (original)
      - Vector-based semantic search via ChromaDB (when available)
      - Multi-SKU scoped policy filtering
      - Automatic context enrichment with live store state
    """
    def __init__(self):
        self._sync_policies_to_vector()
        self._portfolio_cache = None
        self._portfolio_cache_time = 0

    def _sync_policies_to_vector(self):
        """Syncs DB policies into the vector store for semantic search."""
        if not _USE_VECTOR or not _collection:
            return
        policies = get_policies()
        if not policies:
            return
        try:
            # Clear and re-add (simple sync strategy)
            existing = _collection.count()
            ids = [f"policy_{p['id']}" for p in policies]
            documents = [f"{p['dimension']}: {p['rule']}" for p in policies]
            metadatas = [{"dimension": p["dimension"], "sku_scope": p.get("sku_scope", "ALL")} for p in policies]
            if existing > 0:
                try:
                    _collection.delete(ids=_collection.get()["ids"])
                except Exception:
                    pass
            _collection.add(ids=ids, documents=documents, metadatas=metadatas)
        except Exception as e:
            print(f"[RAG] Vector sync warning: {e}")

    def refresh(self):
        """Call after policies change to re-sync the vector store."""
        self._sync_policies_to_vector()
        self._portfolio_cache = None

    def get_relevant_context(self, incident_type: str, platform: str, sku_id: str = None):
        """
        Retrieves strategic context based on incident type and platform.
        Uses vector search when available, otherwise falls back to keyword matching.
        """
        # --- Vector Search Path ---
        if _USE_VECTOR and _collection and _collection.count() > 0:
            query_text = f"{incident_type} on {platform}"
            if sku_id:
                query_text += f" for product {sku_id}"
            try:
                results = _collection.query(query_texts=[query_text], n_results=4)
                documents = results.get("documents", [[]])[0]
                if documents:
                    # Also add SKU-specific context
                    context_lines = [f"- {doc}" for doc in documents]
                    return "\n".join(context_lines)
            except Exception as e:
                print(f"[RAG] Vector search fallback: {e}")

        # --- Keyword Fallback Path ---
        policies_list = get_policies(sku_id=sku_id)
        context = []

        for p in policies_list:
            dim = p["dimension"]
            rule = p["rule"]
            if "Dimension_Price" in dim and "Pricing" in incident_type:
                context.append(rule)
            elif "Dimension_Inventory" in dim and ("Inventory" in incident_type or "Stock" in incident_type):
                context.append(rule)
            elif "Dimension_Competitor" in dim and "Competitor" in incident_type:
                context.append(rule)
            elif "Dimension_Trend" in dim:
                context.append(rule)

        # Add all policies as general context for the LLM if no specific match
        if not context:
            context = [p["rule"] for p in policies_list]

        return "\n".join([f"- {c}" for c in context])

    def _get_store_context(self, sku_id: str):
        """Enriches context with live store state data."""
        state = get_store_state(sku_id) if sku_id else None
        if not state:
            return ""
        lines = [
            f"\n--- LIVE STORE STATE for {state.get('name', sku_id)} ---",
            f"  Current Price: ¥{state.get('price', 'N/A')}",
            f"  Inventory: {state.get('inventory', 'N/A')} units",
            f"  Market Share: {state.get('market_share', 'N/A')}%",
        ]
        comp_price = state.get("competitor_price")
        if comp_price:
            gap = round(((state["price"] - comp_price) / comp_price) * 100, 1)
            lines.append(f"  Competitor Price: ¥{comp_price} (Gap: {gap:+.1f}%)")
        result = "\n".join(lines)
        self._portfolio_cache = result
        self._portfolio_cache_time = time.time()
        return result

    def analyze(self, alert_data):
        """Full analysis pipeline: retrieves policy context + live state."""
        ptype = alert_data.get("type", "General")
        platform = alert_data.get("platform", "All")
        sku_id = alert_data.get("sku_id", "SKU_001")

        policy_ctx = self.get_relevant_context(ptype, platform, sku_id)
        store_ctx = self._get_store_context(sku_id)

        full_context = policy_ctx
        if store_ctx:
            full_context += "\n" + store_ctx

        # Compute a simple relevance/fidelity score
        policy_count = len(policy_ctx.strip().split("\n")) if policy_ctx.strip() else 0
        fidelity = min(1.0, policy_count / 4)

        return {
            "grounding_context": full_context,
            "fidelity_score": f"{fidelity:.1f}",
            "sku_id": sku_id,
            "search_mode": "vector" if (_USE_VECTOR and _collection and _collection.count() > 0) else "keyword"
        }

    def get_portfolio_brief(self):
        """Returns a brief overview of the full product portfolio for strategic context."""
        if self._portfolio_cache and (time.time() - self._portfolio_cache_time < 10):
            return self._portfolio_cache

        skus = get_all_skus()
        if not skus:
            return "No SKU data available."
        lines = ["--- CP PRODUCT PORTFOLIO ---"]
        for s in skus:
            comp_price = s.get("competitor_price", 0)
            gap = ""
            if comp_price and comp_price > 0:
                gap_pct = round(((s["price"] - comp_price) / comp_price) * 100, 1)
                gap = f" | Comp Gap: {gap_pct:+.1f}%"
            lines.append(f"  [{s['sku_id']}] {s['name']} — ¥{s['price']} | {s['inventory']}u | {s['market_share']}% share{gap}")
        result = "\n".join(lines)
        self._portfolio_cache = result
        self._portfolio_cache_time = time.time()
        return result
