import requests
import time

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_narrate_with_invalid_type():
    url_narrate = f"{BASE_URL}/api/narrate"
    url_observability = f"{BASE_URL}/api/observability"
    headers = {"Content-Type": "application/json"}

    # Payload with invalid "type" value but other required fields included
    payload = {
        "type": "invalid",
        "pin": {"id": "pin-1", "name": "Amazon"},
        "choiceLabel": "Protect",
        "choiceType": "policy"
    }

    try:
        # Send POST request to /api/narrate with invalid type
        response = requests.post(url_narrate, json=payload, headers=headers, timeout=TIMEOUT)
        assert response.status_code == 400, f"Expected status 400, got {response.status_code}"
        
        json_resp = response.json()
        assert "error" in json_resp, "Response JSON should contain 'error' field"
        assert isinstance(json_resp["error"], str) and len(json_resp["error"]) > 0, "Error message should be a non-empty string"

        # Small delay to allow error recording in observability
        time.sleep(1)

        # Check observability for the error record
        obs_resp = requests.get(url_observability, timeout=TIMEOUT)
        assert obs_resp.status_code == 200, f"Expected 200 from observability, got {obs_resp.status_code}"
        
        obs_json = obs_resp.json()
        assert "recentCalls" in obs_json and isinstance(obs_json["recentCalls"], list), "Observability response missing recentCalls list"

        # Look for a recent call entry for /api/narrate with a 400 status
        matching_calls = [
            call for call in obs_json["recentCalls"]
            if isinstance(call, dict)
            and call.get("path") == "/api/narrate"
            and call.get("status") == 400
            and "error" in call and isinstance(call["error"], str) and len(call["error"].strip()) > 0
        ]
        assert len(matching_calls) > 0, "No observability recentCalls entry found for /api/narrate with 400 error"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"


test_post_api_narrate_with_invalid_type()