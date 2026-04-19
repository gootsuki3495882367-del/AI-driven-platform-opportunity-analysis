import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 1280, 'height': 720})
        page = await context.new_page()

        print("Navigating to app...")
        await page.goto("http://localhost:5173", wait_until="networkidle")
        await asyncio.sleep(3) # Wait for initial data load

        print("Looking for alert...")
        try:
            # Wait for alerts to be fetched and rendered
            await page.wait_for_selector('.alert-entry', state='visible', timeout=15000)

            print("Clicking on alert...")
            # Click the first alert entry
            await page.evaluate("document.querySelector('.alert-entry').click()")
            await asyncio.sleep(4) # Wait for UI to update

            print("Checking suggestions...")
            await page.screenshot(path="verification11_suggestions.png")

            print("Looking for execute button...")
            execute_button = await page.wait_for_selector('.execute-btn', state='visible', timeout=10000)

            if execute_button:
                print("Clicking execute...")
                await page.evaluate("document.querySelector('.execute-btn').click()")
                await asyncio.sleep(4) # Wait for execution and state refresh
                print("Taking final screenshot...")
                await page.screenshot(path="verification11_final.png")
            else:
                print("Execute button not found.")
        except Exception as e:
            print(f"Error during playwright flow: {e}")
            await page.screenshot(path="verification11_error.png")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(run())
