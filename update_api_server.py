import sys

def modify_api_server():
    with open("backend/api_server.py", "r") as f:
        content = f.read()

    # Modify /stats endpoint
    stats_search = """    comp_price = state.get("competitor_price", state.get("price", 0))
    comp_gap = round(((state["price"] - comp_price) / comp_price) * 100, 1) if comp_price else 0
    return {
        "sales": round(state["price"] * state["inventory"] * 100, 2),
        "marketShare": state.get("market_share", 18.5),"""

    stats_replace = """    comp_price = state.get("competitor_price", state.get("price", 0))
    comp_gap = round(((state["price"] - comp_price) / comp_price) * 100, 1) if comp_price else 0
    base_share = state.get("market_share", 18.5)
    simulated_share = max(0, min(100, base_share - (comp_gap * 0.5)))

    return {
        "sales": round(state["price"] * state["inventory"] * 100, 2),
        "marketShare": round(simulated_share, 2),"""

    content = content.replace(stats_search, stats_replace)

    # Modify ZH prompt
    zh_prompt_search = """请以 JSON 格式输出：
{
    "text": "简短摘要（引用策略约束）",
    "details": [{"label": "指标名称", "value": "数值"}],
    "solutions": [{"id": "S1", "title": "方案名称", "desc": "方案描述", "pros": "优势", "cons": "风险"}]
}"""
    zh_prompt_replace = """请以 JSON 格式输出（必须提供恰好3个策略建议）：
{
    "text": "简短摘要（引用策略约束）",
    "details": [{"label": "指标名称", "value": "数值"}],
    "solutions": [{"id": "S1", "title": "方案名称", "desc": "方案描述", "pros": "优势", "cons": "风险", "new_price": 0.0, "new_inventory": 0}]
}"""
    content = content.replace(zh_prompt_search, zh_prompt_replace)

    # Modify EN prompt
    en_prompt_search = """Output JSON format:
{
    "text": "Brief summary citing constraints",
    "details": [{"label": "Label", "value": "Value"}],
    "solutions": [{"id": "S1", "title": "Title", "desc": "Description citing rules", "pros": "Pros", "cons": "Cons"}]
}"""
    en_prompt_replace = """Output JSON format (must provide exactly 3 strategic recommendations):
{
    "text": "Brief summary citing constraints",
    "details": [{"label": "Label", "value": "Value"}],
    "solutions": [{"id": "S1", "title": "Title", "desc": "Description citing rules", "pros": "Pros", "cons": "Cons", "new_price": 0.0, "new_inventory": 0}]
}"""
    content = content.replace(en_prompt_search, en_prompt_replace)

    with open("backend/api_server.py", "w") as f:
        f.write(content)

modify_api_server()
