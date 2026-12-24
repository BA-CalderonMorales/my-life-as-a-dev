"""Architecture documentation and mobile notebook regression e2e tests."""

from urllib.parse import urlparse

import pytest
from axe_playwright_python.sync_playwright import Axe
from playwright.sync_api import Page, expect

from ..quality.test_console import is_our_error
from ..shared import has_emoji, has_raw_markdown

ARCH_PAGES = [
    "/architecture/",
    "/architecture/zensical-pipeline/",
    "/architecture/interactive-scenes/",
    "/architecture/quality-and-delivery/",
]


@pytest.mark.parametrize("url_path", ARCH_PAGES)
def test_architecture_pages_render_in_native_zensical_layout(page: Page, base_url: str, url_path: str):
    """Architecture pages load cleanly with native Zensical chrome and zero third-party requests."""
    errors = []
    external_requests = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if is_our_error(msg) else None)
    page.on(
        "request",
        lambda req: external_requests.append(req.url)
        if urlparse(req.url).hostname not in {"127.0.0.1", "localhost", "api.github.com", None}
        else None,
    )

    page.set_viewport_size({"width": 1440, "height": 900})
    page.goto(f"{base_url}{url_path}", wait_until="networkidle")

    expect(page.locator(".md-sidebar--primary")).to_be_visible()
    expect(page.locator(".md-sidebar--primary a.md-nav__link--active").first).to_be_visible()
    expect(page.locator("article h1").first).to_be_visible()
    if page.locator("svg.arch-diagram").count():
        assert page.locator("svg.arch-diagram rect").count() >= 4, f"Inline SVG diagram malformed on {url_path}"
    body_text = page.locator("article").text_content() or ""
    assert not has_emoji(body_text), f"Emoji found in {url_path}"
    assert not has_raw_markdown(body_text), f"Raw markdown found in {url_path}"
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    assert not external_requests, f"Third-party requests on {url_path}: {external_requests}"
    assert not errors, f"Runtime errors on {url_path}: {errors}"


@pytest.mark.parametrize("scheme", ["default", "slate"])
@pytest.mark.parametrize("width,height", [(390, 844), (1440, 900)])
def test_architecture_overview_is_accessible_and_overflow_free(browser, base_url: str, scheme: str, width: int, height: int):
    """Architecture docs meet axe contrast/focus checks in light and dark schemes."""
    context = browser.new_context(viewport={"width": width, "height": height})
    if scheme == "slate":
        context.add_init_script("document.addEventListener('DOMContentLoaded', () => document.body.dataset.mdColorScheme = 'slate')")
    page = context.new_page()
    page.goto(f"{base_url}/architecture/", wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(200)
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")

    page.evaluate("""() => {
        for (const el of document.querySelectorAll('*')) {
            if (el.shadowRoot) el.setAttribute('data-axe-ignore', '');
        }
    }""")
    results = Axe().run(page, context={"exclude": [["[data-axe-ignore]"]]})
    ignored = {"aria-progressbar-name", "region"}
    violations = [v for v in results.response.get("violations", []) if v["id"] not in ignored]
    assert not violations, [(v["id"], [n["html"] for n in v["nodes"]]) for v in violations]
    context.close()


def test_subtle_home_link_reaches_architecture_docs(page: Page, base_url: str):
    """Visitors can navigate subtly from the studio signoff to the architecture overview."""
    page.add_init_script("try { sessionStorage.setItem('studio-entered', '1'); } catch {}")
    page.goto(f"{base_url}/index.html", wait_until="networkidle")
    link = page.locator(".studio-signoff a.studio-docs-link")
    expect(link).to_be_visible()
    link.click()
    expect(page).to_have_url(f"{base_url}/architecture/")
    expect(page.locator("article h1")).to_contain_text("How This Site Is Built")


@pytest.mark.fresh_visit
@pytest.mark.parametrize("width,height", [(320, 568), (390, 844)])
def test_mobile_welcome_and_immersive_notebook_stay_usable(browser, base_url: str, width: int, height: int):
    """Mobile welcome CTA clears the elastic band and immersive canvas never collapses."""
    context = browser.new_context(
        viewport={"width": width, "height": height},
        has_touch=True,
        is_mobile=True,
    )
    page = context.new_page()
    page.goto(f"{base_url}/", wait_until="networkidle")
    enter = page.locator(".arrival-enter")
    expect(enter).to_be_visible(timeout=20000)
    page.wait_for_function("!document.querySelector('.arrival-enter')?.disabled", timeout=20000)

    card_box = page.locator(".arrival-card").bounding_box()
    enter_box = enter.bounding_box()
    assert card_box and enter_box
    band_left = card_box["x"] + card_box["width"] - 29
    assert enter_box["x"] + enter_box["width"] < band_left, "Welcome CTA overlaps elastic band"

    enter.click()
    page.locator(".studio-arrival").wait_for(state="hidden", timeout=15000)
    expect(page.locator(".paper-world.paper-world-immersive")).to_be_visible()
    expect(page.locator(".world-immersive-label")).to_be_visible()

    page.locator('.paper-world-marker[data-place="jarvis"]').tap()
    expect(page.locator(".paper-world-note")).to_be_visible()
    canvas_box = page.locator(".paper-world-viewport canvas").bounding_box()
    assert canvas_box and canvas_box["height"] >= 180, f"Immersive canvas collapsed: {canvas_box}"
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    context.close()
