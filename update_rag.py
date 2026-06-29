import sys

def modify_rag_engine():
    with open("backend/rag_engine.py", "r") as f:
        content = f.read()

    # Add time import if not present
    if "import time" not in content:
        content = content.replace("import os", "import os\nimport time")

    # Add cache variables to init
    init_search = "def __init__(self):\n        self._sync_policies_to_vector()"
    init_replace = "def __init__(self):\n        self._sync_policies_to_vector()\n        self._portfolio_cache = None\n        self._portfolio_cache_time = 0"
    content = content.replace(init_search, init_replace)

    # Invalidate cache in refresh
    refresh_search = "def refresh(self):\n        \"\"\"Call after policies change to re-sync the vector store.\"\"\"\n        self._sync_policies_to_vector()"
    refresh_replace = "def refresh(self):\n        \"\"\"Call after policies change to re-sync the vector store.\"\"\"\n        self._sync_policies_to_vector()\n        self._portfolio_cache = None"
    content = content.replace(refresh_search, refresh_replace)

    # Implement cache in get_portfolio_brief
    brief_search = """    def get_portfolio_brief(self):
        \"\"\"Returns a brief overview of the full product portfolio for strategic context.\"\"\"
        skus = get_all_skus()"""

    brief_replace = """    def get_portfolio_brief(self):
        \"\"\"Returns a brief overview of the full product portfolio for strategic context.\"\"\"
        if self._portfolio_cache and (time.time() - self._portfolio_cache_time < 10):
            return self._portfolio_cache

        skus = get_all_skus()"""

    content = content.replace(brief_search, brief_replace)

    # Save cache at the end of get_portfolio_brief
    end_brief_search = "        return \"\\n\".join(lines)"
    end_brief_replace = "        result = \"\\n\".join(lines)\n        self._portfolio_cache = result\n        self._portfolio_cache_time = time.time()\n        return result"
    content = content.replace(end_brief_search, end_brief_replace)

    with open("backend/rag_engine.py", "w") as f:
        f.write(content)

modify_rag_engine()
