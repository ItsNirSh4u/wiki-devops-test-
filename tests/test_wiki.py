from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import uuid

URL = "http://localhost:3000"

chrome_options = Options()
options = [
    "--headless",
    "--disable-gpu",
    "--window-size=1920,1200",
    "--ignore-certificate-errors",
    "--disable-extensions",
    "--no-sandbox",
    "--disable-dev-shm-usage"
]
for option in options:
    chrome_options.add_argument(option)

def new_driver():
    driver = webdriver.Chrome(options=chrome_options)
    driver.implicitly_wait(10)
    return driver

def find(driver, testid):
    return driver.find_element(By.CSS_SELECTOR, f'[data-testid="{testid}"]')

def login(driver):
    driver.get(URL + "/login")
    find(driver, "login-username-input").send_keys("admin")
    find(driver, "login-password-input").send_keys("admin")
    find(driver, "login-submit-btn").click()
    find(driver, "layout-logout-btn")

def test_homepage():
    driver = new_driver()
    driver.get(URL)
    brand = find(driver, "layout-brand-link").text
    driver.quit()
    assert "Wiki" in brand, "Brand not found on homepage"

def test_login_wrong_password():
    driver = new_driver()
    driver.get(URL + "/login")
    find(driver, "login-username-input").send_keys("admin")
    find(driver, "login-password-input").send_keys("wrong-password")
    find(driver, "login-submit-btn").click()
    error = find(driver, "login-error").text
    print("Error message received:", error)
    driver.quit()
    assert "Invalid" in error, "No error shown for wrong password"

def test_login_success():
    driver = new_driver()
    login(driver)
    shown = find(driver, "layout-logout-btn").is_displayed()
    driver.quit()
    assert shown, "Logout button not shown after login"

def test_create_and_find_page():
    driver = new_driver()
    login(driver)
    title = "QA Page " + uuid.uuid4().hex[:6]
    print("Creating page:", title)

    find(driver, "layout-new-page-link").click()
    find(driver, "editor-title-input").send_keys(title)
    find(driver, "editor-textarea").send_keys("Created by QA test")
    find(driver, "editor-save-btn").click()

    WebDriverWait(driver, 15).until(EC.url_contains("/wiki/"))

    driver.get(URL)
    find(driver, "pagelist-search-input").send_keys(title)
    links = driver.find_elements(By.CSS_SELECTOR, '[data-testid^="pagelist-page-link-"]')
    titles = [link.text for link in links]
    driver.quit()
    assert title in titles, "Created page not found in the list"

