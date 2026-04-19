import re

with open('src/App.jsx', 'r') as f:
    content = f.read()

content = content.replace(
    "const [stats, setStats] = useState({",
    """const fetchStats = async () => {
    try {
      const res = await fetch('http://localhost:8000/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error("Failed to fetch stats", e);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:8000/history');
      if (res.ok) {
        const data = await res.json();
        setAlerts(data);
      }
    } catch (e) {
      console.error("Failed to fetch history", e);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchHistory();
    const interval = setInterval(() => {
      fetchStats();
      fetchHistory();
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const [stats, setStats] = useState({"""
)

content = content.replace(
    'onTriggerAnomaly={triggerAnomaly}',
    'onTriggerAnomaly={triggerAnomaly}\n              onExecuteSuccess={fetchStats}'
)

content = content.replace(
    'setActiveAlert={setActiveAlert}',
    'setActiveAlert={setActiveAlert}\n            onExecuteSuccess={fetchStats}'
)

with open('src/App.jsx', 'w') as f:
    f.write(content)


with open('src/components/IntelligenceAgent.jsx', 'r') as f:
    agent_content = f.read()

# Make handleExecuteSolution call the backend and trigger update
agent_content = agent_content.replace(
    'const handleExecuteSolution = (solution) => {',
    '''const handleExecuteSolution = async (solution) => {
    setIsAnalyzing(true);
    try {
      const res = await fetch('http://localhost:8000/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategy_id: solution.id || 'Custom',
          strategy_details: { new_price: 20.0 } // simplified detail for demo
        })
      });
      if (res.ok) {
        if (typeof onExecuteSuccess === 'function') onExecuteSuccess();
      }
    } catch (e) {
      console.error(e);
    }
'''
)

# Replace activeAlert logic to include suggestions
agent_content = agent_content.replace(
    '''  useEffect(() => {
    if (activeAlert) {
      setMessages([{
        role: 'user',
        text: `Incident selected: ${activeAlert.platform} - ${activeAlert.type}. ${activeAlert.message}`
      }]);
      handleAnalyzeIncident(activeAlert);
    } else {
      setMessages([{
        role: 'assistant',
        text: lang === 'en' ? "System idle. Awaiting omni-channel incidents..." : "系统就绪。等待全渠道市场异常...",
        type: 'status'
      }]);
    }
  }, [activeAlert, lang]);''',
    '''  useEffect(() => {
    if (activeAlert) {
      let initialMessages = [{
        role: 'user',
        text: `Incident selected: ${activeAlert.platform} - ${activeAlert.type}. ${activeAlert.message}`
      }];

      let suggestions = null;
      try {
        if (activeAlert.suggestions) {
            suggestions = JSON.parse(activeAlert.suggestions);
        }
      } catch(e) {}

      if (suggestions && suggestions.length > 0) {
        initialMessages.push({
          role: 'assistant',
          text: lang === 'en' ? "Pre-analysis complete. Proposed solutions:" : "预分析完成。建议方案如下：",
          solutions: suggestions
        });
        setMessages(initialMessages);
      } else {
        setMessages(initialMessages);
        handleAnalyzeIncident(activeAlert);
      }
    } else {
      setMessages([{
        role: 'assistant',
        text: lang === 'en' ? "System idle. Awaiting omni-channel incidents..." : "系统就绪。等待全渠道市场异常...",
        type: 'status'
      }]);
    }
  }, [activeAlert, lang]);'''
)

# Add prop onExecuteSuccess
agent_content = agent_content.replace(
    'const IntelligenceAgent = ({ activeAlert, setActiveAlert, lang }) => {',
    'const IntelligenceAgent = ({ activeAlert, setActiveAlert, lang, onExecuteSuccess }) => {'
)

with open('src/components/IntelligenceAgent.jsx', 'w') as f:
    f.write(agent_content)
