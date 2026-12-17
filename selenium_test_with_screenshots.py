from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
import os
import time

# Create screenshots directory if it doesn't exist
if not os.path.exists('screenshots'):
    os.makedirs('screenshots')

def test_authentication():
    # Setup Chrome options
    chrome_options = Options()
    chrome_options.add_argument("--headless")  # Run in headless mode
    chrome_options.add_argument("--window-size=1920,1080")
    
    driver = webdriver.Chrome(options=chrome_options)
    wait = WebDriverWait(driver, 10)
    
    try:
        # Test 1: Should display login form
        print("Testing login form display...")
        driver.get("http://localhost:3000/login")
        
        # Take screenshot of login page
        driver.save_screenshot('screenshots/login_page.png')
        print("Saved screenshot: screenshots/login_page.png")
        
        # Check for heading
        heading = wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(),'Welcome Back')]")))
        assert heading is not None
        
        # Check for email and password fields
        email_field = driver.find_element(By.NAME, "email")
        password_field = driver.find_element(By.NAME, "password")
        assert email_field is not None
        assert password_field is not None
        
        print("Login form display test passed")
        
        # Test 2: Should display validation errors for invalid login
        print("\nTesting validation errors...")
        driver.get("http://localhost:3000/login")
        
        # Input invalid email and short password to trigger React validation errors
        email_field = driver.find_element(By.NAME, "email")
        email_field.send_keys("abc")
        
        password_field = driver.find_element(By.NAME, "password")
        password_field.send_keys("123")
        
        login_button = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, ".login-button")))
        print("Clicking Login button with invalid data...")
        login_button.click()
        
        # Take screenshot after clicking
        time.sleep(1)
        driver.save_screenshot('screenshots/after_click.png')
        print("Saved screenshot: screenshots/after_click.png")
        
        # Wait for error message
        # Based on Login.js, the error message for invalid email is "Enter a valid email address"
        error_message = wait.until(EC.presence_of_element_located((By.XPATH, "//*[contains(text(),'Enter a valid email address')]")))
        assert error_message is not None
        
        # Take screenshot of validation errors
        driver.save_screenshot('screenshots/validation_errors.png')
        print("Saved screenshot: screenshots/validation_errors.png")
        
        print("Validation error test passed")
        
        # Test 3: Should show registration page
        print("\nTesting registration page...")
        driver.get("http://localhost:3000/register")
        
        # Take screenshot of registration page
        driver.save_screenshot('screenshots/register_page.png')
        print("Saved screenshot: screenshots/register_page.png")
        
        # Check for registration button with text "Create Account"
        register_button = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(text(),'Create Account')]")))
        assert register_button is not None
        
        print("Registration page test passed")
        
    except Exception as e:
        print(f"Test failed: {e}")
        driver.save_screenshot('screenshots/error.png')
        print("Saved screenshot of error: screenshots/error.png")
    finally:
        driver.quit()

if __name__ == "__main__":
    print("🚀 Starting test script...")
    test_authentication()
    print("✅ Test script finished.")
