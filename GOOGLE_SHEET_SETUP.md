# Setup Real-Time Sync to Google Sheets (Admissions + Scholarship Test)

This app automatically saves **both** Admissions Inquiries and **CBSE Scholarship Test** registrations directly to your **same Google Sheet** in real time—no extra webhook URL or new secret needed!

- **Tab 1 (First sheet):** Admissions Inquiries *(unchanged)*
- **Tab 2 (`Scholarship Test`):** Auto-created with headers on the very first Scholarship Test submission

---

## 🛠️ Setup / Update Instructions (2 Minutes)

### Step 1: Verify Your Sheet Headers

**First Tab (Admissions Inquiries — A1 to J1):**
* **Col A:** `Inquiry ID`
* **Col B:** `Date (IST)`
* **Col C:** `Time (IST)`
* **Col D:** `Student Name`
* **Col E:** `Mobile Number`
* **Col F:** `Academic Standard`
* **Col G:** `Academic Board`
* **Col H:** `Academic Stream`
* **Col I:** `Preferred Centers`
* **Col J:** `Sync Status`

**Second Tab (`Scholarship Test` — auto-created if missing, A1 to I1):**
* **Col A:** `Registration ID`
* **Col B:** `Date (IST)`
* **Col C:** `Time (IST)`
* **Col D:** `Student Name`
* **Col E:** `Mobile Number`
* **Col F:** `Standard`
* **Col G:** `School Name (CBSE)`
* **Col H:** `Board Confirmation`
* **Col I:** `Sync Status`

---

### Step 2: Update the Apps Script Code
1. Open your existing Google Sheet and click **Extensions** > **Apps Script**.
2. Replace everything in the editor with this snippet:

```javascript
function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var data = JSON.parse(e.postData.contents);

    // Route Scholarship Test registrations to a dedicated "Scholarship Test" tab
    if (data.type === "scholarship") {
      var tabName = "Scholarship Test";
      var schSheet = ss.getSheetByName(tabName);

      if (!schSheet) {
        schSheet = ss.insertSheet(tabName);
      }

      if (schSheet.getLastRow() === 0) {
        schSheet.appendRow([
          "Registration ID",
          "Date (IST)",
          "Time (IST)",
          "Student Name",
          "Mobile Number",
          "Standard",
          "School Name (CBSE)",
          "Board Confirmation",
          "Sync Status"
        ]);
        schSheet.setFrozenRows(1);
      }

      schSheet.appendRow([
        data.id,
        data.date || "",
        data.time || "",
        data.name,
        data.mobile,
        data.standard,
        data.school,
        data.eligibility || data.board || "CBSE (Surat)",
        "Synced"
      ]);

      return ContentService.createTextOutput(JSON.stringify({ success: true, tab: tabName }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Default: Admissions Inquiries go to the first tab (unchanged)
    var sheet = ss.getSheets()[0];
    sheet.appendRow([
      data.id,
      data.date || "",
      data.time || "",
      data.name,
      data.mobile,
      data.standard,
      data.board,
      data.stream,
      data.centers,
      "Synced"
    ]);

    return ContentService.createTextOutput(JSON.stringify({ success: true, tab: sheet.getName() }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

---

### Step 3: Deploy a New Version (Keep the Same URL)
1. Click **Deploy** > **Manage deployments** (if already deployed) or **New deployment** (if setting up fresh).
2. Click the **Edit (pencil)** icon on your existing Web app deployment.
3. Under **Version**, select **New version** *(critical — otherwise Google Sheets keeps running the old code!)*.
4. Confirm **Execute as:** `Me` and **Who has access:** `Anyone`.
5. Click **Deploy**. Your existing `GOOGLE_SHEETS_WEBHOOK_URL` secret continues to work with zero changes.

---

### Direct Shareable Scholarship Test Link
You can send students directly to the Scholarship Test form by appending `?scholarship=true` to your live app URL.
