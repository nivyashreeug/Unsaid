"""Deterministic, conservative requirements extraction and linked scenario checks.

No field is confirmed without a literal source quote or a concrete client reply.
The restaurant scenarios are explicit decision rules, not invented scope.
"""
from __future__ import annotations
import re
from copy import deepcopy
from datetime import datetime, timezone

EXAMPLE = ("We need a simple restaurant website ASAP. Show ‘Sold out’ on the menu when a dish runs out. "
           "I’ll send the photos.")

VAGUE = {
    "simple": "What does simple mean in terms of layout, functionality and design?",
    "modern": "Which visual examples or design preferences define modern?",
    "asap": "What exact launch date is required?",
    "quickly": "What exact launch date is required?",
    "soon": "What exact launch date is required?",
    "fast": "What performance or deadline target should be met?",
    "user-friendly": "Which user tasks must be easy to complete?",
    "professional": "What design references or brand guidelines should we use?",
    "beautiful": "Which style or reference websites should guide the design?",
    "affordable": "What budget range should the project fit?",
    "secure": "What specific security or compliance requirements apply?",
    "mobile-friendly": "Which devices and screen sizes should be supported?",
    "responsive": "Which devices and breakpoints must be tested?",
    "easy": "Which specific task should be easy, and for whom?",
    "nice": "Which concrete visual or functional choices define this?",
    "best": "What observable criteria should determine success?",
    "etc": "What additional items are included in scope?",
    "flexible": "What may change and what is fixed?",
    "quick": "What measurable deadline or response time is intended?",
}

FIELDS = [
    dict(id="project", label="Project & audience", group="Project fundamentals", priority="High", question="What is the website for, and who will use it?", patterns=[r"\b(?:restaurant|cafe|café|bakery|coffee shop|e[- ]?commerce|portfolio|agency|school|business|hotel|clinic|website|web app|landing page)\b"], options=["Restaurant website","Business website","E-commerce store","Portfolio"], reason="Defines the context and primary users."),
    dict(id="pages", label="Pages & navigation", group="Project fundamentals", priority="High", question="Which pages must be ready at launch?", patterns=[r"\b(?:home(?:page| page)?|about(?: us)?|contact(?: us)?|gallery|menu page|menu|blog|faq|pricing page|products page|reservation page)\b"], options=["Home, Menu, Contact","Home, Menu, About, Contact","Single-page website","Custom page list"], reason="Each additional page changes design and development effort."),
    dict(id="style", label="Visual direction", group="Project fundamentals", priority="Medium", question="Which visual direction or reference sites should guide the design?", patterns=[r"\b(?:design|style|look|theme|colour|color|brand|layout|font|modern|simple|minimal|professional|beautiful|clean|elegant|aesthetic)\b"], vagues=["simple","modern","professional","beautiful","clean","elegant","aesthetic","nice","minimal"], options=["Warm and rustic","Minimal and clean","Premium and elegant","I will share reference websites"], reason="Avoids subjective approval and unnecessary redesign."),
    dict(id="deadline", label="Launch date", group="Project fundamentals", priority="High", question="When exactly does the website need to go live?", patterns=[r"\b(?:asap|quickly|quick|soon|urgent|deadline|launch|by\s+\w+|within\s+\d+\s+(?:days?|weeks?|months?)|\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?)\b"], vagues=["asap","quickly","soon","urgent","quick"], options=["Within 1 week","Within 2 weeks","Within 1 month"], reason="The deadline directly affects schedule and quote."),
    dict(id="budget", label="Budget & scope limit", group="Project fundamentals", priority="High", question="What budget or price range is available?", patterns=[r"(?:₹|\$|£|€)\s*\d[\d,.]*|\b(?:budget|affordable|cheap|cost|price range|\d+\s*(?:rupees|usd|inr))\b"], vagues=["affordable","cheap"], options=["Fixed budget — specify amount","Flexible budget — agree after scope review"], reason="Prevents pricing the wrong scope."),
    dict(id="content", label="Content ownership", group="Project fundamentals", priority="High", question="Who provides photos, menu information, logo and website copy?", patterns=[r"\b(?:photos?|images?|pictures?|logo|copy|content|menu items|descriptions|text)\b"], options=["Client supplies all content","Client supplies photos and menu; builder writes copy","Builder creates content"], reason="Unplanned photography or copywriting adds work."),
    dict(id="acceptance", label="Definition of done", group="Project fundamentals", priority="High", question="How will you check and approve the finished website?", patterns=[r"\b(?:acceptance|approval|approve|done when|success criteria|test criteria|sign[- ]off|ready when|must work on)\b"], options=["Review against confirmed checklist","Test on mobile and desktop, then approve","Specify custom acceptance tests"], reason="Defines objective completion and handoff."),
    dict(id="hosting", label="Hosting & handoff", group="Project fundamentals", priority="Medium", question="Who owns the domain, hosting and maintenance after launch?", patterns=[r"\b(?:domain|host(?:ing)?|deploy|maintenance|maintain|handoff|admin access)\b"], options=["Client manages domain and hosting","Builder sets up hosting; client owns accounts","Builder maintains the website"], reason="Clarifies post-launch responsibility."),
    dict(id="availability", label="Sold-out display", group="Restaurant workflow", priority="High", question="Should customers see when menu items are unavailable?", patterns=[r"\b(?:sold[ -]?out|out of stock|unavailable dishes?|availability of dishes?)\b"], options=["Show Sold out beside unavailable dishes","Do not display availability"], reason="The guest-facing display is distinct from the way availability is updated.", optional=True),
    dict(id="availability_source", label="Availability update source", group="Restaurant workflow", priority="Critical", question="How will the website know a dish has sold out?", patterns=[r"\b(?:staff|shift lead|manager|owner|chef|cashier)\b.{0,70}\b(?:mark|update|toggle|edit|set|change)\b.{0,60}\b(?:sold[ -]?out|availability|menu item|dish)\b",r"\b(?:pos|till|point of sale)\b.{0,70}\b(?:update|sync|connect|integrat|automatic|track)",r"\bautomatic(?:ally)?\b.{0,50}\b(?:sold[ -]?out|availability)"], options=["Staff manually update availability on a phone","Automatically sync with the till / POS","Both staff updates and till sync"], reason="A staff control and a real-time POS integration are different jobs. This decision can change pricing significantly.", parent="availability"),
    dict(id="booking", label="Table booking", group="Restaurant workflow", priority="High", question="Should guests be able to book a table?", patterns=[r"\b(?:book(?:ing)? a table|table booking|reservations?|reserve a table)\b"], options=["Guests can request a table booking","No table booking"], reason="Booking is a separate guest workflow.", optional=True),
    dict(id="booking_source", label="Booking confirmation", group="Restaurant workflow", priority="Critical", question="Who confirms a table booking?", patterns=[r"\b(?:staff|owner|manager)\b.{0,70}\b(?:confirm|accept|approve)\b.{0,50}\b(?:bookings?|reservations?)\b",r"\b(?:instant|automatic|live)\b.{0,50}\b(?:bookings?|reservations?|availability)\b"], options=["Staff manually confirm booking requests","Instant confirmation using live table availability"], reason="Instant confirmation needs accurate live table inventory.", parent="booking"),
    dict(id="ordering", label="Online ordering", group="Restaurant workflow", priority="High", question="Should guests be able to order online?", patterns=[r"\b(?:order(?:ing)? online|online orders?|food order(?:ing)?|delivery orders?|pickup orders?)\b"], options=["Allow guests to order online","No online ordering"], reason="Ordering changes the guest journey and staff workload.", optional=True),
    dict(id="payment", label="Payment method", group="Restaurant workflow", priority="Critical", question="How should guests pay for online orders?", patterns=[r"\b(?:payments?|pay online|payment gateway|upi|card payment|cash on delivery|pay at pickup|pay at the counter|pay in store)\b"], options=["Pay at pickup / counter","Pay online with a payment gateway","Both payment methods"], reason="Online payments add gateway setup, failure handling and testing.", parent="ordering", optional=True),
    dict(id="specials", label="Daily specials", group="Restaurant workflow", priority="High", question="Should the website show today's specials?", patterns=[r"\b(?:daily specials?|today[’']?s specials?|specials of the day)\b"], options=["Display a daily specials section","Do not show daily specials"], reason="A daily changing section has a maintenance requirement.", optional=True),
    dict(id="specials_source", label="Specials update workflow", group="Restaurant workflow", priority="Critical", question="Who updates today's specials, and how often?", patterns=[r"\b(?:staff|owner|chef|manager)\b.{0,60}\b(?:update|edit|add|change)\b.{0,50}\b(?:specials?)\b",r"\b(?:automatically|sync)\b.{0,50}\b(?:specials?)\b"], options=["Staff edit specials daily in a website control","Builder updates specials on request","Sync specials from another system"], reason="Staff editing needs a separate admin control and update workflow.", parent="specials"),
    dict(id="contact", label="Contact & location", group="Restaurant workflow", priority="Medium", question="Which contact details and location information should be displayed?", patterns=[r"\b(?:contact form|phone number|address|google maps|map embed|opening hours|business hours|whatsapp|email address|contact page)\b"], options=["Phone, address and opening hours","Contact form and map","WhatsApp contact"], reason="Confirms how guests get in touch.", optional=True),
]
SPEC = {f["id"]: f for f in FIELDS}

def stamp():
    return datetime.now(timezone.utc).isoformat()

def clauses(text):
    # Keep original substrings, including curly quotes and punctuation.
    return [m.group(0).strip() for m in re.finditer(r"[^\n.!?]+(?:[.!?]+|$)", text) if m.group(0).strip()]

def match(field, value):
    return any(re.search(p, value, re.I) for p in field["patterns"])

def vague_words(text):
    result = []
    for word, explanation in VAGUE.items():
        for match_ in re.finditer(r"(?<!\w)" + re.escape(word) + r"(?!\w)", text, re.I):
            result.append({"word": match_.group(0), "index":match_.start(), "question":explanation})
    return sorted(result, key=lambda x:x["index"])

def is_excluded(quote, field_id):
    # Conservative explicit exclusions: don't infer from absence.
    terms = {
      "payment": r"(?:online\s+)?pay(?:ment|ments)?|payment gateway|upi",
      "booking": r"(?:table\s+)?bookings?|reservations?",
      "ordering": r"online orders?|online ordering|order online",
      "availability": r"sold[ -]?out|availability",
      "specials": r"(?:daily|today[’']?s)\s+specials?",
      "contact": r"contact form|map embed|whatsapp",
    }
    term = terms.get(field_id)
    if not term: return False
    return bool(re.search(r"\b(?:no|without|exclude|skip|do not need|don[’']t need|not required|not include|don[’']t include|do not include|don't want|do not want)\s+(?:any\s+|the\s+|a\s+)?(?:"+term+r")\b", quote, re.I)
                or re.search(r"(?:"+term+r")\s+(?:is|are)\s+not\s+(?:needed|required)", quote, re.I))

def uncertain(field, quote):
    low = quote.lower()
    if re.search(r"\b(?:maybe|might|possibly|not sure|not decided|could|perhaps|if possible|something like|optional|tbd|to be decided)\b", low): return True
    if any(re.search(r"(?<!\w)"+re.escape(w)+r"(?!\w)",low) for w in field.get("vagues",[])): return True
    if field["id"]=="budget" and not re.search(r"(?:₹|\$|£|€)\s*\d|\b\d[\d,.]*\s*(?:rupees|usd|inr|k|lakh)\b", low): return True
    if field["id"]=="deadline" and not re.search(r"\d|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|next month)\b",low): return True
    if field["id"]=="content" and not re.search(r"\b(?:send|provide|supply|create|write|take|give|already have|use our|will share|responsible)\b", low): return True
    if field["id"]=="style" and not re.search(r"\b(?:#[0-9a-f]{3,6}|black|white|navy|blue|green|red|orange|yellow|purple|pink|reference|our brand|brand guide|use .{1,20} font)\b",low): return True
    # "menu" in a feature sentence isn't an explicit pages list.
    if field["id"]=="pages" and not re.search(r"\b(?:pages?|home|about|contact us|gallery|blog|faq|navigation|sections?)\b",low): return True
    if field["id"]=="project" and re.search(r"\b(?:restaurant|cafe|café|bakery|coffee shop|e[- ]?commerce|portfolio|agency|school|business|hotel|clinic|landing page|web app)\b",low): return False
    if field["id"]=="project": return True
    return False

def brief_value(fid, quote):
    if fid=="project":
        m=re.search(r"\b(?:restaurant|cafe|café|bakery|coffee shop|e[- ]?commerce|portfolio|agency|school|business|hotel|clinic|landing page|web app)\b",quote,re.I)
        if m: return m.group(0).capitalize()+" website" if m.group(0).lower() not in ("landing page","web app") else m.group(0).capitalize()
    if fid=="availability" and re.search(r"sold[ -]?out|unavailable",quote,re.I): return "Show Sold out beside unavailable dishes on the guest menu."
    if fid=="booking": return "Allow guests to book a table."
    if fid=="ordering": return "Allow guests to place orders online."
    if fid=="specials": return "Show today's specials on the website."
    return quote

def new_field(spec, text, force=False):
    hits=[c for c in clauses(text) if match(spec, c)]
    # When the only mention of a menu is tied to sold-out functionality, the page list remains missing.
    if spec["id"]=="pages": hits=[c for c in hits if re.search(r"\b(?:pages?|home|about|contact us|gallery|blog|faq|navigation|sections?)\b",c,re.I)]
    # Pure "website" isn't a concrete audience; preserve as an open question.
    ex=[c for c in hits if is_excluded(c,spec["id"])]
    yes=[c for c in hits if c not in ex]
    if ex and yes:
        status="Unclear"; val="To be confirmed"; quote=""; evidence=[{"kind":"request","quote":c,"at":stamp()} for c in hits]
        note="Conflicting inclusion and exclusion in the original request."
    elif ex:
        status="Excluded"; val="Explicitly excluded"; quote=ex[0]; evidence=[{"kind":"request","quote":c,"at":stamp()} for c in ex]; note="Explicit exclusion. Kept off the deliverables checklist."
    elif yes:
        quote=yes[0]; status="Unclear" if all(uncertain(spec,c) for c in yes) else "Confirmed"
        if status=="Confirmed": quote=next(c for c in yes if not uncertain(spec,c))
        val=brief_value(spec["id"],quote) if status=="Confirmed" else "To be confirmed"
        evidence=[{"kind":"request","quote":c,"at":stamp()} for c in yes]; note=""
    else:
        status="Missing"; val="To be confirmed"; quote=""; evidence=[]; note=""
    return {"id":spec["id"],"label":spec["label"],"group":spec["group"],"priority":spec["priority"],"question":spec["question"],"reason":spec["reason"],"options":spec["options"],"parent":spec.get("parent"),"status":status,"value":val,"quote":quote,"evidence":evidence,"note":note,"approved":False,"reply":None,"conflict":False}

def analyze(text):
    text=text.strip()
    out=[]
    for f in FIELDS:
        if f.get("parent"):
            parent=next((v for v in out if v["id"]==f["parent"]),None)
            if (not parent or parent["status"] in ("Missing","Excluded")) and not match(f,text): continue
        if f.get("optional") and not f.get("parent") and not match(f,text): continue
        item=new_field(f,text)
        if item["id"]=="availability_source" and item["status"]=="Missing":
            item["note"]="The guest display is specified, but no source of availability information has been specified."
        out.append(item)
    # Add other explicit functional requirements conservatively, not just restaurant features.
    patterns=[("search","Search & filtering",r"\b(?:search bar|search function|filter by|filters?)\b"),
      ("auth","Accounts & sign-in",r"\b(?:log[ -]?in|sign[ -]?up|user accounts?|authentication|register users?)\b"),
      ("analytics","Analytics",r"\b(?:analytics|google analytics|visitor tracking)\b"),
      ("admin","Admin dashboard",r"\b(?:admin dashboard|admin panel|content management system|cms)\b"),
      ("performance","Performance",r"\b(?:fast loading|load within|page speed|performance|responsive|mobile-friendly)\b")]
    for fid,label,p in patterns:
        if re.search(p,text,re.I):
            f={"id":fid,"label":label,"group":"Additional requirements","priority":"Medium","question":f"What exactly is required for {label.lower()}?","reason":"Clarifies additional scope.","options":[],"patterns":[p],"vagues":["fast","mobile-friendly","responsive"]}
            out.append(new_field(f,text))
    return {"request":text,"fields":out,"vague":vague_words(text),"engine":"Verified rules","createdAt":stamp()}

def verify_quotes(brief):
    for f in brief["fields"]:
        request_evidence=[e for e in f.get("evidence",[]) if e["kind"]=="request"]
        for e in request_evidence:
            if not e["quote"] or e["quote"] not in brief["request"]:
                raise ValueError("Evidence not present in request: "+f["id"])
        if f["status"] in ("Confirmed","Unclear","Excluded") and not f["evidence"]:
            raise ValueError("Unsupported label: "+f["id"])
    return True

def is_unsure(s):
    return bool(re.search(r"\b(?:not sure|unsure|don[’']t know|do not know|tbd|maybe|not decided|cannot decide)\b",s,re.I))

def resolution_kind(fid,answer):
    s=answer.lower()
    if fid=="availability_source":
        manual=bool(re.search(r"\b(?:staff|shift lead|manager|owner|chef|manual|phone)\b",s))
        auto=bool(re.search(r"\b(?:till|pos|point of sale|sync|automatic)\b",s))
        if manual and auto: return "both"
        if manual: return "manual"
        if auto: return "automatic"
    if fid=="booking_source":
        if re.search(r"\b(?:instant|automatic|live)\b",s): return "automatic"
        if re.search(r"\b(?:staff|manual|manager|owner)\b",s): return "manual"
    if fid=="payment":
        p=bool(re.search(r"\b(?:online|gateway|upi|card)\b",s)); m=bool(re.search(r"\b(?:pickup|counter|cash|in store)\b",s))
        if p and m: return "both"
        if p: return "online"
        if m: return "offline"
    if fid=="specials_source":
        if re.search(r"\b(?:sync|automatic)\b",s): return "automatic"
        if re.search(r"\b(?:staff|owner|chef|manager)\b",s): return "manual"
        if "builder" in s: return "builder"
    return None

def apply_reply(brief, fid, answer, *, force=False, actor="client"):
    """Only the linked field is changed; new linked questions are generated when necessary."""
    b=deepcopy(brief)
    f=next((x for x in b["fields"] if x["id"]==fid),None)
    if not f: raise ValueError("Unknown decision")
    answer=answer.strip()
    if not answer: raise ValueError("Enter an answer or choose Not sure.")
    if len(answer)>1500: raise ValueError("Answer is too long")
    prior=f.get("reply")
    prev_concrete=next((ev["quote"] for ev in reversed(f.get("evidence",[])) if ev["kind"] in ["client reply","recorded client reply"] and not is_unsure(ev["quote"])),None)
    old_kind=resolution_kind(fid,prev_concrete or prior or f.get("quote",""))
    new_kind=resolution_kind(fid,answer)
    f["evidence"].append({"kind":"client reply" if actor=="client" else "recorded client reply","quote":answer,"at":stamp()})
    f["reply"]=answer; f["quote"]=answer; f["approved"]=False
    if is_unsure(answer):
        f.update(status="Unclear",value="To be confirmed",conflict=False,note="Client is not sure. This decision remains open.")
    elif not force and (f.get("conflict") or (old_kind and new_kind and old_kind!=new_kind) or (prev_concrete and not old_kind and not new_kind and prev_concrete.lower().strip()!=answer.lower().strip())):
        f.update(status="Unclear",value="To be confirmed",conflict=True,note="Conflicting answers are retained. Confirm whether the new answer replaces the previous one or both are needed.")
    elif re.match(r"^(?:no|do not|don't|don’t)\b",answer,re.I) and fid in ("availability","booking","ordering","specials","payment"):
        f.update(status="Excluded",value="Explicitly excluded",conflict=False,note="Client explicitly excluded this feature.")
    elif (fid in ("availability_source","booking_source","payment","specials_source") and not new_kind) or re.fullmatch(r"(?:yes|okay|ok|sure|fine|correct|yep|no)[.! ]*",answer,re.I):
        f.update(status="Unclear",value="To be confirmed",conflict=False,note="The reply does not yet specify the implementation decision.")
    else:
        f.update(status="Confirmed",value=answer,conflict=False,note="Client answer recorded. Builder review required.")
    # If a parent feature was confirmed in review, attach its missing dependency.
    child=next((item for item in FIELDS if item.get("parent")==fid),None)
    if child and f["status"]=="Confirmed" and not any(x["id"]==child["id"] for x in b["fields"]):
        b["fields"].append(new_field(child,""))
    return b

def edit_field(brief,fid,value, status=None, note=None, approve=None):
    b=deepcopy(brief); f=next((x for x in b["fields"] if x["id"]==fid),None)
    if not f: raise ValueError("Unknown decision")
    if status and status not in ["Confirmed","Unclear","Missing","Excluded"]: raise ValueError("Invalid status")
    # A builder cannot turn an unsupported guess into a confirmed fact; record client reply first.
    if status=="Confirmed" and (f["status"]!="Confirmed" or f.get("conflict")):
        raise ValueError("Record a concrete client answer before confirming an open decision.")
    if status in ("Unclear","Missing"): f["value"]="To be confirmed"
    elif status=="Excluded":
        if not f.get("evidence"): raise ValueError("An exclusion requires explicit evidence. Record the client reply first.")
        f["value"]="Explicitly excluded"
    elif value is not None and f["status"]=="Confirmed":
        if not value.strip(): raise ValueError("A confirmed value cannot be blank.")
        f["value"]=value.strip()[:2000]; f["approved"]=False
    if status: f["status"]=status
    if note is not None: f["note"]=note.strip()[:2000]
    if approve is not None:
        if approve and (f["status"]!="Confirmed" or not f["evidence"] or f.get("conflict")): raise ValueError("Only evidenced, non-conflicting confirmed items may be approved.")
        f["approved"]=bool(approve)
    if f["status"]!="Confirmed": f["approved"]=False
    return b

def summary(brief):
    counts={s:0 for s in ["Confirmed","Unclear","Missing","Excluded"]}
    for f in brief["fields"]: counts[f["status"]]+=1
    active=len(brief["fields"])-counts["Excluded"]
    score=round(100*counts["Confirmed"]/active) if active else 0
    return {**counts,"score":score,"approved":sum(f["approved"] for f in brief["fields"]),"open":counts["Unclear"]+counts["Missing"],"conflicts":sum(f["conflict"] for f in brief["fields"])}

def linked_tasks(brief):
    fields={f["id"]:f for f in brief["fields"]}
    tasks=[]
    labels={
        "availability":"Show Sold out beside unavailable dishes on the guest menu.",
        "booking":"Include a guest table-booking workflow.",
        "ordering":"Include guest online ordering.",
        "specials":"Display a daily specials section.",
    }
    for f in brief["fields"]:
        if f["status"]!="Confirmed" or f.get("conflict"): continue
        fid=f["id"]
        parent=fields.get(f.get("parent"))
        if parent and (parent["status"]!="Confirmed" or not parent["approved"]): continue
        if fid=="availability_source":
            kind=resolution_kind(fid,f["value"])
            value={"manual":"Add a staff control to mark menu dishes sold out.","automatic":"Integrate the menu with till / POS availability.","both":"Provide staff controls and till / POS availability sync."}.get(kind,f["value"])
        elif fid=="booking_source":
            value="Enable instant booking with live inventory." if resolution_kind(fid,f["value"])=="automatic" else "Provide staff confirmation of booking requests."
        elif fid=="payment":
            value={"online":"Integrate online payment processing.","offline":"Support payment at pickup / counter.","both":"Support both online and pickup payments."}.get(resolution_kind(fid,f["value"]),f["value"])
        elif fid=="specials_source": value="Implement specials update workflow: "+f["value"]
        else: value=labels.get(fid,f["value"])
        tasks.append({"fieldId":fid,"text":value,"approved":f["approved"],"group":"Client responsibility" if fid=="content" else "Project requirements" if fid in ["project","style","deadline","budget","acceptance","hosting"] else "Deliverables","quote":f["quote"]})
    return tasks

def acceptance_tests(brief):
    f={x["id"]:x for x in brief["fields"]}
    tests=[]
    scenarios=[
      ("availability","availability_source",{"manual":"Staff marks a dish sold out; a guest reloads the menu and sees Sold out beside it.","automatic":"A till inventory update makes a dish unavailable; the guest menu reflects Sold out.","both":"Test staff update and till sync; verify precedence and the guest menu."}),
      ("booking","booking_source",{"manual":"Guest requests a booking; staff confirms it; the guest receives the confirmed status.","automatic":"Guest selects an available slot; a successful booking reserves it; overlapping bookings are rejected."}),
      ("ordering","payment",{"offline":"Guest submits an order; payment is clearly marked due at pickup.","online":"Guest places an order; successful payment is recorded and failed payment does not confirm the order.","both":"Test both online and pickup payment paths."}),
      ("specials","specials_source",{"manual":"Staff updates today's special; the guest website displays the revised special.","automatic":"External specials update is reflected on the website.","builder":"Builder publishes a revised special on request."}),
    ]
    for p,c,options in scenarios:
        if p in f and c in f and f[p]["status"]=="Confirmed" and f[c]["status"]=="Confirmed":
            k=resolution_kind(c,f[c]["value"])
            if k in options: tests.append({"fieldId":c,"text":options[k],"approved":f[p]["approved"] and f[c]["approved"]})
    return tests

def questions(brief):
    order={"Critical":0,"High":1,"Medium":2,"Low":3}
    return sorted([f for f in brief["fields"] if f["status"] in ("Missing","Unclear") or f["conflict"]],key=lambda f:(order.get(f["priority"],4), f["id"]))
