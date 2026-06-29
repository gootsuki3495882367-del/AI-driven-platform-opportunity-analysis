import sys
import re

def patch_agent():
    with open("src/components/IntelligenceAgent.jsx", "r") as f:
        content = f.read()

    # Bypass analysis if activeAlert.suggestions exists
    analyze_alert_search = """  // Auto-respond to alerts with real AI analysis
  useEffect(() => {
    const analyzeAlert = async () => {
      if (activeAlert) {
        setIsAnalyzing(true);
        try {
          const response = await fetch('http://localhost:8000/analyze_incident', {"""

    analyze_alert_replace = """  // Auto-respond to alerts with real AI analysis
  useEffect(() => {
    const analyzeAlert = async () => {
      if (activeAlert) {
        if (activeAlert.suggestions) {
            const data = activeAlert.suggestions;
            const newMsg = {
                id: Date.now(),
                role: 'assistant',
                text: data.text,
                details: data.details,
                solutions: data.solutions
            };
            setMessages(prev => [...prev, newMsg]);

            if (data.auto_pilot_executed) {
                 setMessages(prev => [...prev, {
                    id: Date.now() + 1,
                    role: 'assistant',
                    text: lang === 'en'
                      ? `[AUTO-PILOT] Secure execution successfully triggered. Incident matched trust criteria.`
                      : `[自动驾驶模式] 安全执行已触发。该事件符合信任阈值设定。`,
                    type: 'confirmation',
                    status: 'SUCCESS'
                 }]);
            }
            return;
        }

        setIsAnalyzing(true);
        try {
          const response = await fetch('http://localhost:8000/analyze_incident', {"""

    content = content.replace(analyze_alert_search, analyze_alert_replace)

    # Pass new_price and new_inventory in execute_action
    execute_action_search = """        body: JSON.stringify({
          strategy_id: solution.id || 'MANUAL',
          strategy_details: { title: solution.title },
          lang: lang
        })"""

    execute_action_replace = """        body: JSON.stringify({
          strategy_id: solution.id || 'MANUAL',
          strategy_details: {
              title: solution.title,
              new_price: solution.new_price,
              new_inventory: solution.new_inventory
          },
          lang: lang
        })"""

    content = content.replace(execute_action_search, execute_action_replace)

    with open("src/components/IntelligenceAgent.jsx", "w") as f:
        f.write(content)

patch_agent()
