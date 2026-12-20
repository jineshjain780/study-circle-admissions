// Vercel Serverless Function: /api/scholarship
// Handles Scholarship Test form submissions directly on Vercel and forwards
// them to the "Scholarship Test" tab of your existing Google Sheet webhook.

function isValidMobile(num: unknown): boolean {
  if (typeof num !== "string" && typeof num !== "number") return false;
  const cleaned = String(num).replace(/\D/g, "");
  if (cleaned.length !== 10) return false;
  if (cleaned[0] === "0") return false;
  if (cleaned.split("").every((ch) => ch === cleaned[0])) return false;
  return true;
}

const VALID_STANDARDS = new Set(["8th", "9th", "10th", "11th"]);

function formatISTDateAndTime(timestamp: string): { date: string; time: string } {
  const dateObj = new Date(timestamp);
  const istOffsetMs = 19800000; // UTC + 5:30
  const istDateObj = new Date(dateObj.getTime() + istOffsetMs);

  const day = String(istDateObj.getUTCDate()).padStart(2, "0");
  const month = String(istDateObj.getUTCMonth() + 1).padStart(2, "0");
  const year = istDateObj.getUTCFullYear();
  const date = `${day}/${month}/${year}`;

  let hours = istDateObj.getUTCHours();
  const minutes = String(istDateObj.getUTCMinutes()).padStart(2, "0");
  const seconds = String(istDateObj.getUTCSeconds()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const time = `${String(hours).padStart(2, "0")}:${minutes}:${seconds} ${ampm}`;

  return { date, time };
}

export default async function handler(req: any, res: any) {
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    return res.status(200).json([]);
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: "Invalid request body." });
    }
  }

  const { name, mobile, standard, school, boardConfirmed } = body ?? {};
  const trimmedName = typeof name === "string" ? name.trim() : "";
  const cleanedMobile =
    typeof mobile === "string" || typeof mobile === "number"
      ? String(mobile).replace(/\D/g, "")
      : "";
  const trimmedStandard = typeof standard === "string" ? standard.trim() : "";
  const trimmedSchool = typeof school === "string" ? school.trim() : "";

  if (!trimmedName) {
    return res.status(400).json({ error: "Please enter the student's full name." });
  }
  if (!isValidMobile(cleanedMobile)) {
    return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
  }
  if (!VALID_STANDARDS.has(trimmedStandard)) {
    return res.status(400).json({ error: "Please select a standard between 8th and 11th." });
  }
  if (!trimmedSchool) {
    return res.status(400).json({ error: "Please select or enter a CBSE school in Surat." });
  }
  if (boardConfirmed !== true) {
    return res.status(400).json({
      error: "Please confirm that the student studies in a CBSE school in Surat.",
    });
  }

  const nowIso = new Date().toISOString();
  const { date: istDate, time: istTime } = formatISTDateAndTime(nowIso);

  const registration = {
    id: `sch_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    timestamp: nowIso,
    date: istDate,
    time: istTime,
    name: trimmedName,
    mobile: cleanedMobile,
    standard: trimmedStandard,
    school: trimmedSchool,
    boardConfirmed: true,
    status: "pending",
  };

  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(500).json({
      error:
        "Google Sheet webhook is not configured. Please add GOOGLE_SHEETS_WEBHOOK_URL in Vercel Environment Variables.",
    });
  }

  try {
    const delimiter = webhookUrl.includes("?") ? "&" : "?";
    const targetUrl = `${webhookUrl}${delimiter}_cb=${Date.now()}`;

    const response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
      body: JSON.stringify({
        type: "scholarship",
        id: registration.id,
        date: istDate,
        time: istTime,
        timestamp: `${istDate}, ${istTime}`,
        name: registration.name,
        mobile: registration.mobile,
        standard: registration.standard,
        school: registration.school,
        board: "CBSE (Surat)",
        eligibility: "CBSE Student (Surat)",
      }),
    });

    const isSuccessStatus =
      response.ok || [200, 201, 301, 302, 303, 307, 308].includes(response.status);

    if (!isSuccessStatus) {
      return res.status(502).json({
        error: `Google Sheet webhook returned status ${response.status}. Please verify your Apps Script deployment.`,
      });
    }

    registration.status = "synced";
    return res.status(201).json(registration);
  } catch (err) {
    console.error("Scholarship webhook sync failed:", err);
    return res.status(502).json({
      error: "Could not reach Google Sheets right now. Please try again in a moment.",
    });
  }
}
