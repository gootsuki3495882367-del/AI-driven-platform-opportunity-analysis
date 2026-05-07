import asyncio
from playwright.async_api import async_playwright
import time

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page()
        print("Opening App...")

        await page.goto("http://localhost:5173", wait_until="load")
        await asyncio.sleep(2)

        try:
            print("Taking screenshot to verify page loads after frontend modifications...")
            await page.screenshot(path="scratch/app_screenshot.png")
            print("Screenshot saved to scratch/app_screenshot.png")
        except Exception as e:
            print(f"Failed: {e}")
        finally:
            await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
