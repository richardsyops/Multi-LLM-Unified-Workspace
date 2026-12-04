from fastapi.testclient import TestClient
import pytest

import main


@pytest.fixture
def client(tmp_path, monkeypatch):
    database_path = tmp_path / "api-contracts.db"
    monkeypatch.setattr(main, "DATABASE_FILE", str(database_path))

    with TestClient(main.app) as test_client:
        yield test_client


def test_root_serves_the_workspace(client):
    response = client.get("/")

    assert response.status_code == 200
    assert "Multi-LLM Unified Workspace" in response.text


def test_history_and_sessions_start_empty(client):
    history_response = client.get("/history")
    sessions_response = client.get("/sessions")

    assert history_response.status_code == 200
    assert history_response.json() == {"sessions": []}
    assert sessions_response.status_code == 200
    assert sessions_response.json() == {"sessions": []}


def test_chat_rejects_a_blank_prompt(client):
    response = client.post("/chat", data={"prompt": "   "})

    assert response.status_code == 422
    assert response.json()["detail"] == "Prompt must not be empty."


def test_chat_rejects_an_unknown_session(client):
    response = client.post(
        "/chat",
        data={"prompt": "Hello", "session_id": "99999"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Session not found."


def test_chat_rejects_unsupported_upload_extensions(client):
    response = client.post(
        "/chat",
        data={"prompt": "Summarize this file"},
        files={"file": ("payload.exe", b"not executable", "application/octet-stream")},
    )

    assert response.status_code == 400
    assert "Unsupported file type: .exe" in response.json()["detail"]


def test_session_listing_and_deletion_contract(client):
    session_id, title = main.create_session("API contract test")
    main.save_chat(session_id, "Hello", "Test response", "test-model")

    listed = client.get("/sessions")
    assert listed.status_code == 200
    assert listed.json()["sessions"][0]["session_id"] == session_id
    assert listed.json()["sessions"][0]["chat_title"] == title
    assert listed.json()["sessions"][0]["message_count"] == 1

    history = client.get("/history")
    assert history.status_code == 200
    assert history.json()["sessions"][0]["messages"][0]["user_prompt"] == "Hello"

    deleted = client.delete(f"/session/{session_id}")
    assert deleted.status_code == 200
    assert deleted.json()["status"] == "success"
    assert main.get_session(session_id) is None


def test_delete_returns_not_found_for_unknown_session(client):
    response = client.delete("/session/99999")

    assert response.status_code == 404
    assert response.json()["detail"] == "Session 99999 not found."
