import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion } from "motion/react";
import {
  Check,
  AlertCircle,
  Loader2,
  Search,
  ChevronDown,
  ArrowLeft,
  School,
  X,
  Info,
} from "lucide-react";
import type { ScholarshipRegistration } from "../types";

export const SURAT_CBSE_SCHOOLS = [
  "Agarwal Vidya Vihar (Vesu)",
  "AMNS International School (Hazira)",
  "Delhi Public School (Dumas Road)",
  "G.D. Goenka International School (Vesu)",
  "Gajera Global School (Katargam)",
  "Gajera International School (Katargam)",
  "Kendriya Vidyalaya (ONGC / New Magdalla)",
  "L.P. Savani Academy (Pal, Adajan)",
  "L.P. Savani International School (Pal)",
  "Narayana E-Techno School (Pal-Adajan)",
  "Podar International School (Simada / Vesu)",
  "Reliance Foundation School (Vesu)",
  "Ryan International School (Adajan)",
  "Ryan International School (Dumas Road)",
  "S D Jain Modern School (Citylight / Vesu)",
  "Sri Sri Ravi Shankar Vidya Mandir (Vesu-Abhwa)",
  "Tapti Valley International School (Narthan)",
  "White Lotus International School (Vesu)",
] as const;

const OTHER_SCHOOL_VALUE = "__OTHER_CBSE_SURAT__";
const STANDARDS = ["8th", "9th", "10th", "11th"] as const;
type ScholarshipStandard = (typeof STANDARDS)[number];

interface ScholarshipFormProps {
  onBackToLanding: () => void;
  onSuccess?: (data: ScholarshipRegistration) => void;
}

function validateMobileNumber(num: string): string | null {
  const cleaned = num.replace(/\D/g, "");
  if (cleaned.length === 0) return "Please enter a 10-digit mobile number.";
  if (cleaned.length !== 10) return "Mobile number must be exactly 10 digits.";
  if (cleaned[0] === "0") return "Mobile number cannot start with 0.";
  if (cleaned.split("").every((ch) => ch === cleaned[0])) {
    return "Please enter a valid 10-digit mobile number.";
  }
  return null;
}

export default function ScholarshipForm({
  onBackToLanding,
  onSuccess,
}: ScholarshipFormProps) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [standard, setStandard] = useState<ScholarshipStandard | "">("");
  const [selectedSchool, setSelectedSchool] = useState("");
  const [otherSchool, setOtherSchool] = useState("");
  const [boardConfirmed, setBoardConfirmed] = useState(false);

  // Searchable combobox state
  const [schoolQuery, setSchoolQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Form lifecycle state
  const [error, setError] = useState("");
  const [mobileTouched, setMobileTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] =
    useState<ScholarshipRegistration | null>(null);

  // Close school dropdown on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const filteredSchools = useMemo(() => {
    const q = schoolQuery.trim().toLowerCase();
    if (!q) return [...SURAT_CBSE_SCHOOLS];
    return SURAT_CBSE_SCHOOLS.filter((school) =>
      school.toLowerCase().includes(q)
    );
  }, [schoolQuery]);

  const isOtherSelected = selectedSchool === OTHER_SCHOOL_VALUE;
  const mobileValidationMsg =
    mobileTouched && mobile.length > 0 ? validateMobileNumber(mobile) : null;

  const handleSelectSchool = (value: string) => {
    setSelectedSchool(value);
    setSchoolQuery(value === OTHER_SCHOOL_VALUE ? "" : value);
    setIsDropdownOpen(false);
    setError("");
  };

  const handleClearSchool = () => {
    setSelectedSchool("");
    setOtherSchool("");
    setSchoolQuery("");
    setIsDropdownOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const handleReset = () => {
    setName("");
    setMobile("");
    setStandard("");
    setSelectedSchool("");
    setOtherSchool("");
    setSchoolQuery("");
    setBoardConfirmed(false);
    setMobileTouched(false);
    setError("");
    setSubmittedData(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMobileTouched(true);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter the student's full name.");
      return;
    }

    const mobileErr = validateMobileNumber(mobile);
    if (mobileErr) {
      setError(mobileErr);
      return;
    }

    if (!standard) {
      setError("Please select the student's standard (8th to 11th).");
      return;
    }

    const finalSchool = isOtherSelected ? otherSchool.trim() : selectedSchool;
    if (!finalSchool) {
      setError(
        isOtherSelected
          ? "Please type the name of the CBSE school in Surat."
          : "Please select a CBSE school in Surat."
      );
      return;
    }

    if (!boardConfirmed) {
      setError(
        "Please confirm that the student is currently studying in a CBSE school in Surat."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/scholarship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          mobile: mobile.replace(/\D/g, ""),
          standard,
          school: finalSchool,
          boardConfirmed: true,
        }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const fallbackMsg =
          response.status === 404
            ? "Registration endpoint (/api/scholarship) not found on this server (404). Make sure api/scholarship.ts is deployed."
            : `Could not submit your registration (HTTP ${response.status}). Please try again.`;
        throw new Error(payload?.error || fallbackMsg);
      }

      setSubmittedData(payload as ScholarshipRegistration);
      onSuccess?.(payload as ScholarshipRegistration);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please check your connection and retry.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedData) {
    return (
      <motion.div
        id="scholarship-success-card"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm"
      >
        <div className="w-12 h-12 rounded-full bg-green-50 border border-green-100 text-green-600 flex items-center justify-center mb-4">
          <Check className="w-6 h-6" strokeWidth={2.5} />
        </div>

        <h2 className="font-display text-2xl font-bold text-gray-900 tracking-tight">
          Registration Confirmed
        </h2>
        <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
          Your Scholarship Test entry has been saved. Our team will share the test schedule on your registered contact number.
        </p>

        <dl className="mt-6 divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-gray-500">Student Name</dt>
            <dd className="font-semibold text-gray-900 text-right">{submittedData.name}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-gray-500">Contact Number</dt>
            <dd className="font-medium text-gray-900 tabular-nums text-right">{submittedData.mobile}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-gray-500">Standard</dt>
            <dd className="font-medium text-gray-900 text-right">{submittedData.standard} (CBSE)</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-gray-500">School</dt>
            <dd className="font-medium text-gray-900 text-right">{submittedData.school}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-gray-500">Registered On</dt>
            <dd className="text-gray-700 tabular-nums text-right">
              {submittedData.date} · {submittedData.time}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            id="btn-scholarship-another"
            type="button"
            onClick={handleReset}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-[0.98] text-white text-sm font-semibold transition-all cursor-pointer"
          >
            Register Another Student
          </button>
          <button
            id="btn-scholarship-done-back"
            type="button"
            onClick={onBackToLanding}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
          >
            Back to Admissions
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      id="scholarship-form-wrapper"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-lg mx-auto"
    >
      <button
        id="btn-scholarship-back"
        type="button"
        onClick={onBackToLanding}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-purple-600 transition-colors mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Admissions</span>
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight text-balance">
            Scholarship Test Registration
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Register in under a minute for the Study Circle Scholarship Test.
          </p>
        </div>

        {/* CBSE-only eligibility notice (hairline border, no thick accent stripe) */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span className="font-medium leading-snug">
            Only for CBSE students currently studying in Surat, Gujarat (Classes 8th to 11th).
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Student Name */}
          <div>
            <label
              htmlFor="sch-name"
              className="block text-sm font-semibold text-gray-900 mb-1.5"
            >
              Student Full Name
            </label>
            <input
              id="sch-name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError("");
              }}
              placeholder="Enter student name"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-purple-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-purple-100 text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
            />
          </div>

          {/* 10-Digit Contact Number */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="sch-mobile"
                className="block text-sm font-semibold text-gray-900"
              >
                Contact Number
              </label>
              <span className="text-xs text-gray-400 tabular-nums">
                {mobile.length}/10 digits
              </span>
            </div>
            <input
              id="sch-mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              required
              value={mobile}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                setMobile(digitsOnly);
                if (error) setError("");
              }}
              onBlur={() => setMobileTouched(true)}
              placeholder="10-digit mobile number"
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 focus:bg-white border focus-visible:outline-none focus-visible:ring-3 text-sm tabular-nums text-gray-900 placeholder:text-gray-400 transition-colors ${
                mobileValidationMsg
                  ? "border-red-300 focus:border-red-500 focus-visible:ring-red-100"
                  : "border-slate-200 focus:border-purple-600 focus-visible:ring-purple-100"
              }`}
            />
            {mobileValidationMsg && (
              <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{mobileValidationMsg}</span>
              </p>
            )}
          </div>

          {/* Standard Selector: 8th, 9th, 10th, 11th */}
          <div>
            <span className="block text-sm font-semibold text-gray-900 mb-1.5">
              Standard
            </span>
            <div
              role="radiogroup"
              aria-label="Academic Standard"
              className="grid grid-cols-4 gap-2"
            >
              {STANDARDS.map((std) => {
                const active = standard === std;
                return (
                  <button
                    key={std}
                    id={`sch-std-${std}`}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setStandard(std);
                      if (error) setError("");
                    }}
                    className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-purple-100 ${
                      active
                        ? "bg-purple-50 border-purple-600 text-purple-700"
                        : "bg-white border-slate-200 text-slate-700 hover:border-purple-200"
                    }`}
                  >
                    {std}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Searchable Surat CBSE School Selector */}
          <div ref={dropdownRef} className="relative">
            <label
              htmlFor="sch-school-search"
              className="block text-sm font-semibold text-gray-900 mb-1.5"
            >
              School Name <span className="font-normal text-gray-500">(Surat · CBSE only)</span>
            </label>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                id="sch-school-search"
                type="text"
                role="combobox"
                aria-expanded={isDropdownOpen}
                aria-controls="sch-school-listbox"
                aria-autocomplete="list"
                autoComplete="off"
                value={
                  isOtherSelected
                    ? "Other CBSE School in Surat"
                    : schoolQuery
                }
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setSchoolQuery(val);
                  if (selectedSchool) setSelectedSchool("");
                  setIsDropdownOpen(true);
                  if (error) setError("");
                }}
                placeholder="Search CBSE schools in Surat..."
                className="w-full min-h-[44px] pl-10 pr-16 py-2.5 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-purple-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-purple-100 text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {(schoolQuery || selectedSchool) && (
                  <button
                    type="button"
                    aria-label="Clear selected school"
                    onClick={handleClearSchool}
                    className="p-1 text-gray-400 hover:text-gray-700 rounded-md cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Toggle school list"
                  onClick={() => setIsDropdownOpen((open) => !open)}
                  className="p-1 text-gray-400 hover:text-gray-700 rounded-md cursor-pointer"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${
                      isDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            {isDropdownOpen && (
              <ul
                id="sch-school-listbox"
                role="listbox"
                className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg py-1"
              >
                {filteredSchools.length > 0 ? (
                  filteredSchools.map((school) => {
                    const isActive = selectedSchool === school;
                    return (
                      <li key={school} role="option" aria-selected={isActive}>
                        <button
                          type="button"
                          onClick={() => handleSelectSchool(school)}
                          className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isActive
                              ? "bg-purple-50 text-purple-700 font-semibold"
                              : "text-gray-700 hover:bg-slate-50"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <School className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span className="truncate">{school}</span>
                          </span>
                          {isActive && (
                            <Check className="w-4 h-4 text-purple-600 shrink-0" />
                          )}
                        </button>
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3.5 py-2.5 text-xs text-gray-500">
                    No matching school found. You can enter it manually below.
                  </li>
                )}

                <li
                  className="border-t border-slate-100 mt-1 pt-1"
                  role="option"
                  aria-selected={isOtherSelected}
                >
                  <button
                    id="sch-school-other-option"
                    type="button"
                    onClick={() => handleSelectSchool(OTHER_SCHOOL_VALUE)}
                    className={`w-full px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      isOtherSelected
                        ? "bg-purple-50 text-purple-700"
                        : "text-purple-700 hover:bg-purple-50/60"
                    }`}
                  >
                    + Other CBSE School in Surat (Type name)
                  </button>
                </li>
              </ul>
            )}

            {/* Write-in school name field when Other is chosen */}
            {isOtherSelected && (
              <div className="mt-2.5">
                <label
                  htmlFor="sch-other-school"
                  className="sr-only"
                >
                  Enter your CBSE school name in Surat
                </label>
                <input
                  id="sch-other-school"
                  type="text"
                  autoFocus
                  required
                  value={otherSchool}
                  onChange={(e) => {
                    setOtherSchool(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Type your CBSE school name in Surat"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-purple-300 focus:border-purple-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-purple-100 text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
                />
              </div>
            )}
          </div>

          {/* CBSE Confirmation Checkbox */}
          <label
            htmlFor="sch-cbse-confirm"
            className="flex items-start gap-2.5 pt-1 cursor-pointer select-none"
          >
            <input
              id="sch-cbse-confirm"
              type="checkbox"
              checked={boardConfirmed}
              onChange={(e) => {
                setBoardConfirmed(e.target.checked);
                if (error) setError("");
              }}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-purple-600 cursor-pointer shrink-0"
            />
            <span className="text-xs sm:text-sm text-gray-700 leading-snug">
              I confirm that the student studies in a CBSE-affiliated school in Surat.
            </span>
          </label>

          {/* Inline Error Message */}
          {error && (
            <div
              id="scholarship-form-error"
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            id="btn-scholarship-submit"
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-[0.99] disabled:opacity-75 text-white text-sm sm:text-base font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-purple-200"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <span>Register for Scholarship Test</span>
            )}
          </button>
        </form>
      </div>
    </motion.div>
  );
}
