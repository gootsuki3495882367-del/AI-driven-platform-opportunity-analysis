with open("backend/data_watcher.py", "r") as f:
    content = f.read()

content = content.replace("with open(file_path, 'r') as f:\n                data = json.load(f)", "time.sleep(0.1)\n            with open(file_path, 'r') as f:\n                data = json.load(f)")

with open("backend/data_watcher.py", "w") as f:
    f.write(content)
