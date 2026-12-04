import os
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import main


class HardeningTests(unittest.IsolatedAsyncioTestCase):
    async def test_send_chat_with_fallback_moves_to_next_model_on_runtime_error(self):
        async def fake_call_openrouter(messages, model, timeout=15.0):
            if model == main.MODEL_FALLBACK_LIST[0]:
                raise RuntimeError("Unexpected response shape")
            return "fallback answer"

        def fake_save_chat(*args, **kwargs):
            return None

        with patch.object(main, "call_openrouter", side_effect=fake_call_openrouter), patch.object(
            main, "save_chat", new=fake_save_chat
        ), patch.object(main, "load_recent_messages", return_value=[]):
            answer, model_used = await main.send_chat_with_fallback("hello", 1)

        self.assertEqual(answer, "fallback answer")
        self.assertEqual(model_used, main.MODEL_FALLBACK_LIST[1])


if __name__ == "__main__":
    unittest.main()

