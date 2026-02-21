import requests

BASE_URL = "http://localhost:3000"
TIMEOUT = 30

def test_post_api_generate_pdf_with_unknown_location():
    session = requests.Session()
    headers = {"Content-Type": "application/json"}
    payload = {
        "type": "knowledge-graph",
        "locationId": "unknown"
    }

    # POST /api/generate-pdf with unknown locationId, expect 404 and error message
    response = session.post(
        f"{BASE_URL}/api/generate-pdf",
        json=payload,
        headers=headers,
        timeout=TIMEOUT,
    )
    assert response.status_code == 404, "Expected status code 404 for unknown locationId"
    json_data = None
    try:
        json_data = response.json()
    except Exception:
        assert False, "Response is not valid JSON"

    assert "error" in json_data, "Response JSON must contain 'error' key"
    # Check error message indicates missing locationGraphs data
    error_msg = json_data["error"].lower()
    assert "missing" in error_msg and "location" in error_msg, \
        "Error message should mention missing locationGraphs data"

    # GET /api/observability to verify the 404 error is recorded in recentCalls
    obs_response = session.get(
        f"{BASE_URL}/api/observability",
        timeout=TIMEOUT,
    )
    assert obs_response.status_code == 200, "Expected status code 200 from /api/observability"
    obs_json = None
    try:
        obs_json = obs_response.json()
    except Exception:
        assert False, "Observability response is not valid JSON"

    recent_calls = obs_json.get("recentCalls", [])
    assert isinstance(recent_calls, list), "recentCalls must be a list in observability data"

    # Check recentCalls includes an entry with /api/generate-pdf and status 404
    found_404_call = False
    for call in recent_calls:
        try:
            if call.get("endpoint") == "/api/generate-pdf" and call.get("status") == 404:
                found_404_call = True
                break
        except Exception:
            continue
    assert found_404_call, "Observability recentCalls must include 404 error from /api/generate-pdf"

test_post_api_generate_pdf_with_unknown_location()
