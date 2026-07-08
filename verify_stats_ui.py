import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        await page.set_viewport_size({"width": 1920, "height": 1080})

        print("Navigating to app...")
        await page.goto("http://localhost:5173", wait_until="load")

        # Give it a second to load the initial stats from the API
        await page.wait_for_timeout(3000)

        print("Taking screenshot of initial UI...")
        await page.screenshot(path="stats_ui.png", full_page=True)

        print("Done!")
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
