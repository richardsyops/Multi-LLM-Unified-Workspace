import asyncio

import main


def test_demo_mode_returns_a_local_placeholder_and_persists_it(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATABASE_FILE", str(tmp_path / "demo.db"))
    main.init_db()
    session_id, _ = main.create_session("Demo test")
    monkeypatch.setattr(main, "DEMO_MODE", True)

    async def fail_if_called(*_args, **_kwargs):
        raise AssertionError("External search must not run in demo mode")

    async def run_test():
        monkeypatch.setattr(main, "search_web", fail_if_called)
        answer, provider = await main.send_chat_with_fallback(
            "Explain recursion",
            session_id,
            use_web_search=True,
            file_context="sample notes",
        )
        assert provider == "demo/local-stub"
        assert "DEMO MODE" in answer
        assert "no external AI provider was contacted" in answer
        assert "Live web search is disabled" in answer
        assert "text attachment was received" in answer

    asyncio.run(run_test())

    history = main.load_history()
    assert history[0]["messages"][0]["model_used"] == "demo/local-stub"


def test_demo_config_reports_provider_state(monkeypatch):
    from fastapi.testclient import TestClient

    monkeypatch.setattr(main, "DEMO_MODE", True)
    with TestClient(main.app) as client:
        response = client.get("/config")

    assert response.status_code == 200
    assert response.json() == {
        "demo_mode": True,
        "provider": "local-demo",
        "web_search_available": False,
    }


def test_demo_title_generation_does_not_call_remote_provider(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATABASE_FILE", str(tmp_path / "title.db"))
    main.init_db()
    session_id, _ = main.create_session()
    monkeypatch.setattr(main, "DEMO_MODE", True)

    main.auto_generate_title(session_id, "Build a secure demo workspace now")

    assert main.get_session(session_id)["chat_title"] == "Build A Secure Demo"
