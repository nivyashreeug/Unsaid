import os, tempfile, unittest
from pathlib import Path
from fastapi.testclient import TestClient
from backend import main
from backend.engine import EXAMPLE

class APITests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        main.DB=Path(self.temp.name)/"db.sqlite3"
        self.client=TestClient(main.app)
        self.brief=self.client.post("/api/analyze",json={"request":EXAMPLE}).json()
    def tearDown(self): self.temp.cleanup()
    def test_analyze_health_and_assets(self):
        self.assertEqual(self.client.get("/api/health").status_code,200)
        self.assertEqual(self.client.get("/").status_code,200)
        self.assertEqual(self.client.get("/assets/app.js").status_code,200)
        self.assertEqual(self.brief["summary"]["Confirmed"],3)
    def test_shared_review_lifecycle(self):
        share=self.client.post("/api/share",json={"brief":self.brief,"selected":["availability","availability_source"],"title":"Restaurant project"}).json()
        url="/api/share/"+share["id"];client={"X-Brief-Token":share["clientToken"]};owner={"X-Brief-Token":share["ownerToken"]}
        self.assertEqual(self.client.get(url).status_code,401)
        self.assertEqual(self.client.get(url,headers={"X-Brief-Token":"invalid"}).status_code,403)
        shared=self.client.get(url,headers=client).json()
        self.assertEqual(shared["brief"]["request"],"")
        self.assertEqual(len(shared["brief"]["fields"]),2)
        self.assertEqual(self.client.delete(url,headers=client).status_code,403)
        first=self.client.post(url+"/reply",headers=client,json={"field_id":"availability_source","answer":"Staff manually update availability on a phone"}).json()
        self.assertEqual(first["revision"],1)
        second=self.client.post(url+"/reply",headers=client,json={"field_id":"availability_source","answer":"Automatically sync with the till / POS"}).json()
        self.assertEqual(second["brief"]["summary"]["conflicts"],1)
        self.assertEqual(self.client.get(url,headers=owner).json()["revision"],2)
        self.assertEqual(self.client.delete(url,headers=owner).status_code,200)
        self.assertEqual(self.client.get(url,headers=client).status_code,404)

if __name__=="__main__": unittest.main()
