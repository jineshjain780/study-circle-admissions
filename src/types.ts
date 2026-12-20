export interface Inquiry {
  id: string;
  timestamp: string;
  name: string;
  mobile: string;
  standard: '9th' | '10th' | '11th' | '12th';
  board?: 'CBSE' | 'GSEB' | null;
  stream: 'Science' | 'Commerce' | null;
  centers: string[];
  status: 'pending' | 'synced';
}

export interface ScholarshipRegistration {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  name: string;
  mobile: string;
  standard: '8th' | '9th' | '10th' | '11th';
  school: string;
  boardConfirmed: boolean;
  status: 'pending' | 'synced';
}

export interface SheetConfig {
  spreadsheetId: string | null;
  spreadsheetUrl: string | null;
}
