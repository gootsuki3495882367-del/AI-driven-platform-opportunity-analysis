from playwright.sync_api import Page, expect, sync_playwright

def verify_all_features(page: Page):
    # 1. Arrange: Go to the app.
    page.goto("http://localhost:5173")
    page.wait_for_selector("text=OMNI-CHANNEL OPPORTUNITY MONITORING")

    # 2. Intelligence Radar: Open the map view
    page.click('button:has(.lucide-map)')
    page.wait_for_selector('.radar-view-container')
    page.screenshot(path="scratch/verification/radar_screenshot.png")

    # 3. What-If Simulator: Adjust price
    page.fill('input[type="range"]:first-of-type', '-10')
    page.click('button:has-text("Run Simulation")')
    page.wait_for_selector('text=Predicted Share')
    page.screenshot(path="scratch/verification/simulator_screenshot.png")

    # 4. Settings/AutoPilot: Open Settings modal
    page.click('text=Settings')
    page.wait_for_selector('text=Auto-Pilot Execution')

    # Take a screenshot showing settings with Auto-pilot checked
    page.check('input[type="checkbox"]:first-of-type')
    page.wait_for_selector('text=Trust Threshold (%)')
    page.screenshot(path="scratch/verification/settings_screenshot.png")

if __name__ == "__main__":
  with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    try:
      verify_all_features(page)
    finally:
      browser.close()
