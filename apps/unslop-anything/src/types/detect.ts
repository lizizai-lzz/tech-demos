export interface DetectFinding {
  rule: string;
  family: string;
  severity: "critical" | "noticeable" | "minor";
  file: string;
  line: number;
  snippet: string;
  message: string;
  fix: string;
}

export interface DetectReport {
  version: number;
  filesScanned: number;
  unreadable: string[];
  findings: DetectFinding[];
  sampleId?: string;
  ruleIds?: string[];
  counts?: {
    critical: number;
    noticeable: number;
    minor: number;
    total: number;
  };
}