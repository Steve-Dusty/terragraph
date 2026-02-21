import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_generate_pdf_with_valid_location_report():
    url = f"{BASE_URL}/api/generate-pdf"
    headers = {"Content-Type": "application/json"}
    payload = {
        "type": "location-report",
        "locationId": "location-123"
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
        # Check status code
        assert response.status_code == 200, f"Expected status code 200 but got {response.status_code}"
        # Check Content-Type header for PDF mime type
        content_type = response.headers.get("Content-Type", "")
        assert content_type == "application/pdf", f"Expected Content-Type 'application/pdf' but got '{content_type}'"
        # Check that response content is not empty and is binary (basic sanity)
        assert response.content and isinstance(response.content, bytes), "Response content is empty or not bytes"
    except requests.exceptions.RequestException as e:
        assert False, f"Request to /api/generate-pdf failed: {e}"

test_post_api_generate_pdf_with_valid_location_report()
