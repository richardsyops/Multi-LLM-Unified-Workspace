import io
import os
import sys
import unittest
from unittest.mock import patch
from types import SimpleNamespace
from fastapi import HTTPException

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

    def test_uploaded_text_is_decoded_and_sanitized(self):
        upload = SimpleNamespace(file=io.BytesIO(b"First line\nSecond line"))
        self.assertEqual(main.extract_file_content(upload), "First line Second line")

    def test_oversized_upload_is_rejected_before_full_read(self):
        upload = SimpleNamespace(file=io.BytesIO(b"x" * (main.MAX_UPLOAD_BYTES + 1)))
        with self.assertRaises(HTTPException) as context:
            main.extract_file_content(upload)
        self.assertEqual(context.exception.status_code, 413)

    def test_binary_upload_is_rejected(self):
        upload = SimpleNamespace(file=io.BytesIO(b"plain text\x00binary payload"))
        with self.assertRaises(HTTPException) as context:
            main.extract_file_content(upload)
        self.assertEqual(context.exception.status_code, 400)

    def test_unsupported_utf8_sequence_is_rejected(self):
        upload = SimpleNamespace(file=io.BytesIO(b"\xff\xfe\xfd"))
        with self.assertRaises(HTTPException) as context:
            main.extract_file_content(upload)
        self.assertEqual(context.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()

