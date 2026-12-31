"""Optional browser smoke test. Start the app separately, install playwright; run:
python tests/browser_flow.py
Set BROWSER_EXECUTABLE for an existing Chromium, BASE_URL for deployed testing.
"""
import os
from playwright.sync_api import sync_playwright
base=os.getenv("BASE_URL","http://127.0.0.1:8000")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.getenv("BROWSER_EXECUTABLE") or None,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":900})
    errors=[];page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(base)
    page.get_by_role("button",name="Use demo request").click()
    page.get_by_role("button",name="Create honest brief").click()
    page.get_by_text("Editable brief",exact=True).wait_for()
    page.get_by_role("button",name="Honest preview",exact=True).click()
    page.get_by_role("button",name="Simulate last plate sold").click()
    assert page.get_by_text("Unknown",exact=True).is_visible()
    page.get_by_role("button",name="Record client answer").click()
    page.locator("#reply-text").fill("The shift lead will mark it sold out on a phone.")
    page.get_by_role("button",name="Record reply",exact=True).click()
    page.get_by_text("An update source is confirmed.",exact=False).wait_for()
    page.get_by_role("button",name="Share for review").click()
    page.get_by_role("button",name="Create review link").click()
    page.get_by_role("heading",name="Client review link").wait_for()
    client=browser.new_page()
    client.goto(page.locator(".copybox input").input_value())
    client.locator("#ans-availability_source").fill("Automatically sync with the till / POS")
    client.locator('button[data-action="client-answer"][data-id="availability_source"]').click()
    client.get_by_text("The replies conflict.",exact=False).wait_for()
    page.get_by_role("button",name="Close",exact=True).click()
    page.get_by_role("button",name="Refresh",exact=True).click()
    page.get_by_text("1 conflicting decision(s).",exact=False).wait_for()
    assert not errors,errors
    print("Browser workflow passed.")
    browser.close()
