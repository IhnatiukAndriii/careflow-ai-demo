"use client";

import { useState } from "react";
import { SAMPLE_REFERRAL } from "@/lib/sample-referral";
import type { PrefillResponse } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Activity,
  AlertCircle,
  ClipboardPaste,
  FileText,
  Heart,
  Loader2,
  Pill,
  Shield,
  Sparkles,
  User,
  Users,
} from "lucide-react";

export default function Home() {
  const [rawInput, setRawInput] = useState("");
  const [result, setResult] = useState<PrefillResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePrefill() {
    if (!rawInput.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/prefill", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_referral: rawInput }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data: PrefillResponse = await res.json();
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error occurred");
    } finally {
      setLoading(false);
    }
  }

  function handleLoadSample() {
    setRawInput(SAMPLE_REFERRAL);
    setResult(null);
    setError(null);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Heart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">CareFlow AI</h1>
              <p className="text-xs text-muted-foreground">
                Intelligent Referral Processing
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            <Sparkles className="h-3 w-3 mr-1" />
            Powered by Claude
          </Badge>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <ClipboardPaste className="h-4 w-4" />
                      Raw Referral Input
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Paste unstructured referral data from any source
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLoadSample}
                    className="text-xs"
                  >
                    <FileText className="h-3.5 w-3.5 mr-1.5" />
                    Load Sample
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder='Paste raw referral JSON here... e.g., {"referral_notes": "Patient John Smith, DOB 03/15/1945..."}'
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  className="min-h-[320px] font-mono text-sm resize-none bg-muted/30"
                />
                <Button
                  onClick={handlePrefill}
                  disabled={loading || !rawInput.trim()}
                  className="w-full"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing with Claude AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Pre-fill Patient Form
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Processing Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>

          <div>
            {loading && <FormSkeleton />}
            {result && !loading && <PatientForm data={result} />}
            {!result && !loading && <EmptyState />}
          </div>
        </div>
      </main>
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
          <FileText className="h-6 w-6 text-muted-foreground" />
        </div>
        <h3 className="font-medium text-sm mb-1">No Patient Data Yet</h3>
        <p className="text-xs text-muted-foreground max-w-[260px]">
          Paste a raw referral and click &quot;Pre-fill&quot; to extract structured patient data using AI
        </p>
      </CardContent>
    </Card>
  );
}

function FormSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3 w-32 mt-2" />
      </CardHeader>
      <CardContent className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function FieldDisplay({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="text-sm font-medium bg-muted/40 rounded-md px-3 py-2 min-h-[36px] flex items-center">
        {value || <span className="text-muted-foreground italic">—</span>}
      </div>
    </div>
  );
}

function PatientForm({ data }: { data: PrefillResponse }) {
  const p = data.patient;

  return (
    <ScrollArea className="h-[calc(100vh-140px)]">
      <div className="space-y-4 pr-4">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Patient Information
              </CardTitle>
              <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border-0">
                AI Extracted
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FieldDisplay label="First Name" value={p.first_name} />
              <FieldDisplay label="Last Name" value={p.last_name} />
              <FieldDisplay label="Date of Birth" value={p.dob} />
              <FieldDisplay label="Phone" value={p.phone} />
              <div className="col-span-2">
                <FieldDisplay label="Address" value={p.address} />
              </div>
            </div>

            {p.emergency_contact && (
              <>
                <Separator className="my-4" />
                <div className="space-y-2">
                  <Label className="text-xs font-medium flex items-center gap-1.5 text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    Emergency Contact
                  </Label>
                  <div className="grid grid-cols-3 gap-4">
                    <FieldDisplay label="Name" value={p.emergency_contact.name} />
                    <FieldDisplay label="Phone" value={p.emergency_contact.phone} />
                    <FieldDisplay
                      label="Relationship"
                      value={p.emergency_contact.relationship}
                    />
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Insurance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FieldDisplay label="Medicare ID" value={p.medicare_id} />
              <FieldDisplay label="Medicaid ID" value={p.medicaid_id} />
              <div className="col-span-2">
                <FieldDisplay label="Payer" value={p.payer} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Medical History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FieldDisplay
              label="Primary Diagnosis"
              value={p.primary_diagnosis}
            />

            {p.secondary_diagnoses && p.secondary_diagnoses.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Secondary Diagnoses
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {p.secondary_diagnoses.map((d, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="text-xs font-normal"
                    >
                      {d}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {p.allergies && p.allergies.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">
                  Allergies
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {p.allergies.map((a, i) => (
                    <Badge
                      key={i}
                      variant="destructive"
                      className="text-xs font-normal"
                    >
                      {a}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {p.medications && p.medications.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Pill className="h-3.5 w-3.5" />
                  Current Medications
                </Label>
                <div className="space-y-2">
                  {p.medications.map((med, i) => (
                    <div
                      key={i}
                      className="bg-muted/40 rounded-md px-3 py-2 flex items-center justify-between"
                    >
                      <span className="text-sm font-medium">{med.name}</span>
                      <div className="flex gap-3 text-xs text-muted-foreground">
                        {med.dosage && <span>{med.dosage}</span>}
                        {med.frequency && (
                          <span className="text-primary/80">
                            {med.frequency}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              Care Team
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <FieldDisplay label="Referring Physician" value={p.physician} />
              <FieldDisplay
                label="Referral Source"
                value={data.referral_source}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}
