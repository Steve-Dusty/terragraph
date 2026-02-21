import requests
import time

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_ai_with_malformed_request():
    malformed_body = {
        "user": "no message"
    }
    headers = {
        "Content-Type": "application/json"
    }

    # POST /api/ai with malformed body expecting 500
    try:
        response = requests.post(f"{BASE_URL}/api/ai", json=malformed_body, headers=headers, timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to /api/ai failed: {e}"

    assert response.status_code == 500, f"Expected status 500, got {response.status_code}"
    resp_json = {}
    try:
        resp_json = response.json()
    except Exception:
        assert False, "Response is not valid JSON"

    assert "error" in resp_json, "Response JSON missing 'error' key"
    assert isinstance(resp_json["error"], str) and resp_json["error"], "'error' should be a non-empty string"

    # Small delay to allow observability data to be recorded
    time.sleep(1)

    # GET /api/observability to verify recentCalls includes the failed /api/ai call
    try:
        obs_response = requests.get(f"{BASE_URL}/api/observability", timeout=TIMEOUT)
    except requests.RequestException as e:
        assert False, f"Request to /api/observability failed: {e}"

    assert obs_response.status_code == 200, f"Expected status 200 from /api/observability, got {obs_response.status_code}"

    obs_json = {}
    try:
        obs_json = obs_response.json()
    except Exception:
        assert False, "Observability response is not valid JSON"

    assert "recentCalls" in obs_json, "Observability JSON missing 'recentCalls' key"
    assert isinstance(obs_json["recentCalls"], list), "'recentCalls' should be a list"

    # Check for a recent call entry of /api/ai that indicates a failure
    ai_call_found = False
    for call in obs_json["recentCalls"]:
        if (isinstance(call, dict)):
            endpoint = call.get("endpoint") or call.get("path") or call.get("url") or ""
            status = call.get("status") or call.get("code") or call.get("statusCode")
            if (endpoint == "/api/ai") and (status == 500 or status == "500"):
                ai_call_found = True
                break

    assert ai_call_found, "Failed /api/ai call with status 500 not found in observability recentCalls"

test_post_api_ai_with_malformed_request()
