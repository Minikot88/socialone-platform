"""Negative cases for private 24term preview delivery."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.qa_game_media import media_path, source_for, variant_names


class GameMediaTests(unittest.TestCase):
    def test_exact_cdn(self):
        path = "https://cdn.24term.in.th/game-image/1bec252a-e05e-41e3-859d-607cd4d16b28.webp"
        normalized = path.replace(".th/", ".th/24term/")
        self.assertEqual(source_for(path), normalized)
        self.assertEqual(source_for(normalized), normalized)
        for bad in [path + "?key=1", path.replace(".th/", ".th.attacker/"), path.replace("game-image", ".."), None]:
            self.assertIsNone(source_for(bad))

    def test_local_paths(self):
        prefix = "a" * 64
        for size, expected in [(90, [90]), (320, [160,320]), (512, [160,320,512]), (960, [160,320,640,960])]:
            name = f"{prefix}-{size}.webp"
            self.assertEqual(variant_names(name), [f"{prefix}-{w}.webp" for w in expected])
            self.assertEqual(media_path(name).name, name)
        for bad in ["../a.webp", prefix + "-9999.webp", prefix + "-0.webp", prefix + "-960.jpg", "a-640.webp"]:
            self.assertIsNone(media_path(bad))
