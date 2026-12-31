# Judge demonstration (about 3 minutes)

## 1. Show the problem
Paste the fictional request:

> We need a simple restaurant website ASAP. Show ‘Sold out’ on the menu when a dish runs out. I’ll send the photos.

Unsaid identifies three confirmed items, two unclear and five missing. Note that “simple” and “ASAP” are highlighted; the full page list and update source are missing. The exact client quote is visible for every extracted confirmed/unclear item.

## 2. Demonstrate the innovation
Open **Honest Preview** and click **Simulate last plate sold**. The kitchen state changes to zero servings, but the guest menu remains available because no one has defined the availability update source.

Open the **Record client answer** dialog and paste:

> The shift lead will mark it sold out on a phone.

The source becomes Confirmed, but not automatically approved. The linked workflow can now simulate Sold out. A builder can add the staff control only after approving the relevant requirements.

## 3. Show the three reply paths
- Clear reply: concrete staff update creates a linked task and a proposed acceptance test.
- Unsure: record "Not sure"; the decision remains open and stays off the final checklist.
- Conflict: after the staff answer, use the shared client review link and select "Automatically sync with the till / POS". Unsaid keeps both replies, reopens the decision and removes approval. The builder can resolve it only after explicit clarification.

## 4. Prove the workflow
Click **Share for review**. Select fields, create a link and open the separate client page. Save a reply. Back in the builder workspace, refresh or wait for sync. No full raw message is persisted in the shared record. A link can be revoked.

Review the affected field; explicitly resolve a conflict if the client has clarified. Approve confirmed work and open **Deliverables**. Copy the final brief; open requirements are separately listed as To be confirmed.

## 5. Extension examples
- "Let guests book a table." → staff confirms or live inventory?
- "Let customers order online." → online payment or at pickup?
- "Show today's specials." → who maintains specials, and how often?
- "We don’t need payments." → explicit exclusion, no payment task.

## Closing line
A chatbot can draft questions. Unsaid's innovation is the evidence, approval, dependency and conflict workflow that helps ensure answers become a visible, traceable project scope.
