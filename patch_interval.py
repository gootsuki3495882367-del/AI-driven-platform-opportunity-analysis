with open("src/App.jsx", "r") as f:
    content = f.read()

search = """    const interval = setInterval(() => {
      fetchHistory();
    }, 5000); // Poll history every 5 seconds"""

replace = """    const interval = setInterval(() => {
      fetchHistory();
      fetchStats();
    }, 5000); // Poll history and stats every 5 seconds"""

content = content.replace(search, replace)

with open("src/App.jsx", "w") as f:
    f.write(content)
