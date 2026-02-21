import requests

def test_post_api_tts_with_valid_text():
    url = "http://localhost:3000/api/tts"
    headers = {
        "Content-Type": "application/json"
    }
    payload = {
        "text": "This is a valid text string for TTS testing."
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=30)
        assert response.status_code == 200, f"Expected status 200, got {response.status_code}"
        content_type = response.headers.get("Content-Type", "")
        assert content_type.startswith("audio/mpeg"), f"Expected content type audio/mpeg, got {content_type}"
        assert response.content is not None and len(response.content) > 0, "Response audio content is empty"
    except requests.RequestException as e:
        assert False, f"Request failed: {e}"

test_post_api_tts_with_valid_text()
