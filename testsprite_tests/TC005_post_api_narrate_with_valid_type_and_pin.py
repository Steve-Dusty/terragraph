import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_narrate_with_valid_type_and_pin():
    url = f"{BASE_URL}/api/narrate"
    headers = {"Content-Type": "application/json"}
    # choose one valid type for the test, e.g., "opening"
    payload = {
        "type": "opening",
        "pin": {
            "id": "pin-1",
            "name": "Amazon"
        },
        "choiceLabel": "Protect",
        "choiceType": "policy"
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to {url} failed: {e}"

    assert response.status_code == 200, f"Expected status 200 but got {response.status_code}"
    try:
        data = response.json()
    except ValueError:
        assert False, "Response is not valid JSON"

    assert "text" in data, "Response JSON does not contain 'text'"
    assert isinstance(data["text"], str) and len(data["text"].strip()) > 0, "'text' is empty or not a string"

test_post_api_narrate_with_valid_type_and_pin()
