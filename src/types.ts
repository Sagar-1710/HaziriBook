export type AttendanceStatus = 'present' | 'absent' | 'half_day';

export type Worker = {
  id: number;
  name: string;
  phone: string | null;
  daily_rate: number;
  photo_uri: string | null;
  is_active: number;
  created_at: string;
};

export type Attendance = {
  id: number;
  worker_id: number;
  date: string;
  status: AttendanceStatus;
  site_id: number | null;
  note: string | null;
};

export type Advance = {
  id: number;
  worker_id: number;
  amount: number;
  date: string;
  note: string | null;
};

export type Payment = {
  id: number;
  worker_id: number;
  amount: number;
  date: string;
  period_from: string | null;
  period_to: string | null;
  note: string | null;
};

export type Site = {
  id: number;
  name: string;
  location: string | null;
};

/** Anything that can be written to SQLite as a bound parameter. */
export type Param = string | number | null;

export type WorkerSummary = {
  worker: Worker;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  /** (present days x rate) + (half days x rate / 2) */
  earned: number;
  advances: number;
  payments: number;
  /** earned - advances - payments */
  pending: number;
};
