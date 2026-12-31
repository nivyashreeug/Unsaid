import unittest
from backend.engine import *

class EngineTests(unittest.TestCase):
    def setUp(self):
        self.b=analyze(EXAMPLE)
    def field(self,brief,fid):
        return next(f for f in brief["fields"] if f["id"]==fid)
    def test_exact_quotes_and_vague_words(self):
        self.assertTrue(verify_quotes(self.b))
        self.assertEqual(self.field(self.b,"availability")["status"],"Confirmed")
        self.assertEqual(self.field(self.b,"content")["status"],"Confirmed")
        self.assertEqual(self.field(self.b,"style")["status"],"Unclear")
        self.assertEqual(self.field(self.b,"deadline")["status"],"Unclear")
        self.assertEqual(self.field(self.b,"pages")["status"],"Missing")
        self.assertEqual(self.field(self.b,"availability_source")["status"],"Missing")
        self.assertEqual([x["word"].lower() for x in self.b["vague"]],["simple","asap"])
    def test_unsupported_confirmation_rejected(self):
        with self.assertRaises(ValueError): edit_field(self.b,"pages","Home, Menu",status="Confirmed")
    def test_no_unapproved_deliverables(self):
        self.assertFalse(any(t["approved"] for t in linked_tasks(self.b)))
        b=edit_field(self.b,"availability",None,approve=True)
        self.assertTrue(next(t for t in linked_tasks(b) if t["fieldId"]=="availability")["approved"])
    def test_clear_linked_reply(self):
        b=apply_reply(self.b,"availability_source","The shift lead will mark it sold out on a phone.")
        f=self.field(b,"availability_source")
        self.assertEqual(f["status"],"Confirmed")
        self.assertFalse(f["approved"])
        self.assertEqual(self.field(b,"pages"),self.field(self.b,"pages"))
        self.assertTrue(acceptance_tests(b))
    def test_unsure_stays_open(self):
        b=apply_reply(self.b,"availability_source","Not sure")
        self.assertEqual(self.field(b,"availability_source")["status"],"Unclear")
        self.assertEqual(self.field(b,"availability_source")["value"],"To be confirmed")
        self.assertFalse(any(t["fieldId"]=="availability_source" for t in linked_tasks(b)))
    def test_conflict_preserves_both_and_reopens(self):
        b=apply_reply(self.b,"availability_source","Staff manually update availability on a phone")
        b=apply_reply(b,"availability_source","Automatically sync with the till / POS")
        f=self.field(b,"availability_source")
        self.assertTrue(f["conflict"])
        self.assertEqual(f["status"],"Unclear")
        self.assertEqual(len(f["evidence"]),2)
        b=apply_reply(b,"availability_source","Both staff updates and till sync",force=True)
        self.assertEqual(self.field(b,"availability_source")["status"],"Confirmed")
        self.assertFalse(self.field(b,"availability_source")["conflict"])
    def test_payment_exclusion(self):
        b=analyze("We need a restaurant website. We don’t need payments.")
        self.assertEqual(self.field(b,"payment")["status"],"Excluded")
        self.assertFalse(any(t["fieldId"]=="payment" for t in linked_tasks(b)))
    def test_related_workflows(self):
        b=analyze("Let guests book a table. Let people order online. Show today's specials.")
        for fid in ["booking","booking_source","ordering","payment","specials","specials_source"]:
            self.assertTrue(self.field(b,fid))
        b=apply_reply(b,"booking_source","Staff manually confirm booking requests")
        b=apply_reply(b,"payment","Pay at pickup / counter")
        b=apply_reply(b,"specials_source","Staff edit specials daily in a website control")
        self.assertEqual(len(acceptance_tests(b)),3)
    def test_quote_tampering(self):
        b=deepcopy(self.b);b["fields"][0]["evidence"][0]["quote"]="Made up"
        with self.assertRaises(ValueError): verify_quotes(b)
    def test_vague_reply_is_not_confirmed(self):
        b=apply_reply(self.b,"pages","Yes")
        self.assertEqual(self.field(b,"pages")["status"],"Unclear")

if __name__=="__main__": unittest.main()
