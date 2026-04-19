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
            # Click the alert entry to load it into the sidebar
            await page.wait_for_selector('.alert-entry', state='visible', timeout=10000)

            print("Clicking on alert...")
            await page.evaluate("document.querySelector('.alert-entry').click()")
            await asyncio.sleep(4) # Wait for AI analysis (which should be pre-loaded now)

            print("Checking suggestions...")
            await page.screenshot(path="verification10_suggestions.png")

            # Since the button is in the sidebar, let's look for "Execute" or similar
            # If we don't know the exact class, let's grab by text
            print("Looking for execute button...")
            execute_button = await page.wait_for_selector('button:has-text("Execute")', state='visible', timeout=10000)

            if execute_button:
                print("Clicking execute...")
                await execute_button.click()
                await asyncio.sleep(4) # Wait for execution and state refresh
                print("Taking final screenshot...")
                await page.screenshot(path="verification10_final.png")
            else:
                print("Execute button not found.")
        except Exception as e:
            print(f"Error during playwright flow: {e}")
            await page.screenshot(path="verification10_error.png")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(run())
