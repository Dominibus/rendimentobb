import copy
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('review', root/'scripts/review-tourism.py')
review = importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)
base = json.loads((root/'data/tourism/istat-capitals-2025.json').read_text())


class TestReview(unittest.TestCase):
    def test_exact_and_zero(self):
        new = copy.deepcopy(base)
        self.assertEqual(review.diff(base,new),[])
        new['records'][0]['months'][1]['arrivals'] = 0
        change, = review.diff(base,new)
        self.assertEqual((change['month'],change['after']),(2,0))

    def test_missing_and_duplicate(self):
        new = copy.deepcopy(base)
        new['records'].pop()
        with self.assertRaises(ValueError):
            review.diff(base,new)
        new['records'].append(new['records'][0])
        with self.assertRaises(ValueError):
            review.diff(base,new)

    def test_wrong_archive(self):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf,'w') as archive:
            archive.writestr('other.xlsx','wrong')
        with self.assertRaises(ValueError):
            review.workbook(buf.getvalue())

    def test_failure_retains_baseline(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(review,'fetch',side_effect=TimeoutError):
            out = Path(tmp)/'report'
            self.assertEqual(review.main(out),1)
            report = json.loads((out/'tourism-source.json').read_text())
            self.assertFalse(report['published'])
            self.assertTrue(report['requiresReview'])
            self.assertFalse((out/'candidate.json').exists())
            with self.assertRaises(FileExistsError):
                review.main(out)
        with self.assertRaises(ValueError):
            review.main(root/'data')

    def test_new_year(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(review,'workbook',return_value=b'new'), patch.object(review.etl,'rows',return_value={'annual':[{'values':[2026]}]}):
            report = {}
            with self.assertRaises(ValueError):
                review.review(b'changed',Path(tmp),report)
            self.assertEqual(report['newYearsRequiringMethodReview'],[2026])
            self.assertFalse((Path(tmp)/'candidate.json').exists())

    def test_review_only(self):
        candidate = copy.deepcopy(base)
        candidate['records'][0]['arrivals'] += 1
        with tempfile.TemporaryDirectory() as tmp, patch.object(review,'workbook',return_value=b'new'), patch.object(review.etl,'rows',return_value={}), patch.object(review.etl,'build',return_value=candidate):
            report = {'checkedAt':'2026-12-20'}
            review.review(b'changed',Path(tmp),report)
            self.assertEqual(report['changed'],1)
            self.assertFalse(json.loads((Path(tmp)/'candidate.json').read_text())['published'])

    def test_transient_failure_retried_once(self):
        with patch.object(review,'download',side_effect=[TimeoutError(),b'zip']) as get, patch.object(review.time,'sleep') as sleep:
            self.assertEqual(review.fetch(),b'zip')
            self.assertEqual(get.call_count,2)
            sleep.assert_called_once_with(10)

    def test_permanent_failure_not_retried(self):
        error = review.urllib.error.HTTPError(review.etl.SOURCE,403,'denied',{},None)
        with patch.object(review,'download',side_effect=error) as get:
            with self.assertRaises(review.urllib.error.HTTPError):
                review.fetch()
            self.assertEqual(get.call_count,1)
