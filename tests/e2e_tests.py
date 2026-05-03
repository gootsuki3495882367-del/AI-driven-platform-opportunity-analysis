import asyncio
from playwright.async_api import async_playwright
import time

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        print("Opening App...")

        # Give frontend a moment to settle
        await page.goto("http://localhost:5173", wait_until="load")
        await asyncio.sleep(2)

        try:
            print("Verifying Dashboard loads...")
            await page.wait_for_selector("text=OMNI-CHANNEL OPPORTUNITY MONITORING")
            print("Dashboard loaded.")

            print("Verifying Intelligence Radar view toggle...")
            # Click the map icon (Radar view)
            await page.click('button:has(.lucide-map)')
            await asyncio.sleep(1)
            await page.wait_for_selector('.radar-view-container')
            print("Radar view verified.")

            # Switch back to feed view
            await page.click('button:has(.lucide-list)')
            await asyncio.sleep(1)

            print("Verifying What-If Simulator...")
            await page.wait_for_selector('text=WHAT-IF SIMULATOR')
            # Adjust price
            await page.fill('input[type="range"]:first-of-type', '-10')
            await page.click('button:has-text("Run Simulation")')
            await asyncio.sleep(1)
            await page.wait_for_selector('text=Predicted Share')
            print("What-If Simulator verified.")

            print("Verifying Auto-Pilot Controls in Settings...")
            # Open Settings from Sidebar
            await page.click('text=Settings')
            await asyncio.sleep(1)
            # Toggle Auto-Pilot in modal by clicking the checkbox
            await page.check('input[type="checkbox"]:first-of-type')
            await asyncio.sleep(1)
            # Find threshold input
            await page.wait_for_selector('text=Trust Threshold (%)')
            # Close Modal
            await page.click('button:has-text("Close")')
            print("Auto-Pilot toggles verified.")

            print("Verifying Strategy Review Modal...")
            await page.click('button:has-text("Strategy Review")')
            await asyncio.sleep(1)
            await page.wait_for_selector('text=STRATEGY REVIEW & ATTRIBUTION')
            # Close Modal
            await page.click('button:has(.lucide-x)')
            print("Strategy Review Modal verified.")

            print("All e2e tests passed successfully.")

        except Exception as e:
            print(f"Test failed: {e}")
            raise e
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
