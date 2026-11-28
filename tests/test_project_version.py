import json
import unittest
from pathlib import Path


class ProjectVersionTests(unittest.TestCase):
  def test_npm_metadata_matches_release(self):
    root = Path(__file__).resolve().parents[1]
    version = (root / 'VERSION').read_text().strip()
    package = json.loads((root / 'package.json').read_text())
    lock = json.loads((root / 'package-lock.json').read_text())
    self.assertEqual([package['version'], lock['version'], lock['packages']['']['version']], [version] * 3)
