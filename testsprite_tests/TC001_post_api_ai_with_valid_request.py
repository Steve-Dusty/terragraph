import requests

def test_post_api_ai_with_valid_request():
    base_url = "http://localhost:3000"
    url = f"{base_url}/api/ai"
    headers = {
        "Content-Type": "application/json"
    }
    payload = {
        "systemPrompt": "You are an environmental analyst",
        "userMessage": "Summarize pollution trends for Beijing",
        "maxTokens": 512,
        "temperature": 0.2,
        "tools": [],
        "action": "analyze"
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=30)
    except requests.RequestException as e:
        assert False, f"RequestException occurred: {e}"

    assert response.status_code == 200, f"Expected status code 200 but got {response.status_code}"

    try:
        json_data = response.json()
    except Exception as e:
        assert False, f"Response is not valid JSON: {e}"

    # Validate presence and types of expected keys
    assert "content" in json_data and isinstance(json_data["content"], str) and len(json_data["content"]) > 0, "Missing or invalid 'content'"
    assert "toolCalls" in json_data and isinstance(json_data["toolCalls"], list), "Missing or invalid 'toolCalls'"
    assert "usage" in json_data and isinstance(json_data["usage"], dict), "Missing or invalid 'usage'"
    assert "latencyMs" in json_data and isinstance(json_data["latencyMs"], (int, float)), "Missing or invalid 'latencyMs'"
    assert "model" in json_data and isinstance(json_data["model"], str) and len(json_data["model"]) > 0, "Missing or invalid 'model'"

test_post_api_ai_with_valid_request()
