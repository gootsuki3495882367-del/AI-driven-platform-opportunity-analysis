from playwright.sync_api import sync_playwright

def verify_sse():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto('http://localhost:5173')

        # Wait a bit for SSE to connect and load initial data
        page.wait_for_timeout(3000)

        # Take screenshot of dashboard
        page.screenshot(path='scratch/dashboard_sse.png')

        # Open strategy review
        page.click('text=Strategy Review')
        page.wait_for_timeout(3000)
        page.screenshot(path='scratch/strategy_review_sse.png')

        browser.close()

if __name__ == "__main__":
    verify_sse()
