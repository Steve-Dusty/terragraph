import requests
import time

BASE_URL = "http://localhost:3000"
HEADERS = {"Content-Type": "application/json"}
TIMEOUT = 30

def test_post_api_generate_posters_empty_body():
    url_posters = f"{BASE_URL}/api/generate-posters"
    url_observability = f"{BASE_URL}/api/observability"

    try:
        # POST /api/generate-posters with empty body
        response = requests.post(url_posters, json={}, headers=HEADERS, timeout=TIMEOUT)
        assert response.status_code == 400, f"Expected status 400 but got {response.status_code}"
        json_response = response.json()
        assert "error" in json_response and isinstance(json_response["error"], str) and json_response["error"], "Error message missing in 400 response"

        # Wait briefly to ensure observability data updates
        time.sleep(1)

        # GET /api/observability to verify failed request recorded
        obs_response = requests.get(url_observability, timeout=TIMEOUT)
        assert obs_response.status_code == 200, f"Expected status 200 but got {obs_response.status_code}"
        obs_json = obs_response.json()
        assert isinstance(obs_json, dict), "Observability response is not a JSON object"
        recent_calls = obs_json.get("recentCalls", [])
        assert isinstance(recent_calls, list), "recentCalls should be a list"

        # Check recentCalls contains a failed call to /api/generate-posters
        poster_fail_found = False
        for call in recent_calls:
            if (
                isinstance(call, dict)
                and (
                    (call.get("path", "") and call.get("path", "").startswith("/api/generate-posters"))
                    or (call.get("endpoint", "") and call.get("endpoint", "").startswith("/api/generate-posters"))
                )
                and call.get("status") in (400, 500)
            ):
                poster_fail_found = True
                break
        assert poster_fail_found, "Failed /api/generate-posters call not found in observability recentCalls"

    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_post_api_generate_posters_empty_body()
