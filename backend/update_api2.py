import re

with open('backend/api_server.py', 'r') as f:
    content = f.read()

content = content.replace(
    'from rag_engine import MarketMatrixRAG',
    'import sys\nimport os\ncurrent_dir = os.path.dirname(os.path.abspath(__file__))\nif current_dir not in sys.path:\n    sys.path.append(current_dir)\n\nfrom rag_engine import MarketMatrixRAG'
)

with open('backend/api_server.py', 'w') as f:
    f.write(content)
