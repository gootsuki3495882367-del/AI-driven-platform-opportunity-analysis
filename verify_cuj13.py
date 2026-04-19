import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 1280, 'height': 720})
        page = await context.new_page()

        print("Navigating to app...")
        await page.goto("http://localhost:5173", wait_until="networkidle")
        await asyncio.sleep(5) # Wait for initial data load

        await page.screenshot(path="verification13_start.png")
        await browser.close()

if __name__ == "__main__":
    asyncio.run(run())
